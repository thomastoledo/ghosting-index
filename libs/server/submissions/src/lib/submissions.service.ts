import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AbuseSignalType,
  EvidenceStatus,
  ModerationStatus,
  UserRole,
  UserStatus,
} from '@prisma/client';
import {
  AUDIT_ACTIONS,
  ENTITY_TYPES,
  EVIDENCE_LIMITS,
} from '@ghosting-index/shared/constants';
import {
  AppConfigService,
  CryptoService,
  EvidenceStorageService,
  PrismaService,
  RedactionService,
  VirusScanService,
} from '@ghosting-index/server/core';
import { AuditService } from '@ghosting-index/server/audit';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import { validateInternalNote } from '@ghosting-index/shared/validation';
import { paginate, PaginationParams } from '@ghosting-index/shared/util';
import { CreateSubmissionDto } from './submissions.dtos';

export function computeRiskScore(duplicateCount: number): number {
  return duplicateCount > 0 ? 80 : 10;
}

@Injectable()
export class SubmissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly appConfig: AppConfigService,
    private readonly storageService: EvidenceStorageService,
    private readonly crypto: CryptoService,
    private readonly virusScanService: VirusScanService,
    private readonly redactionService: RedactionService,
  ) {}

  private async assertVerifiedUser(user: AuthenticatedRequestUser): Promise<void> {
    if (!user.emailVerifiedAt || user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(
        'Email verification is required before submitting experiences',
      );
    }
  }

  private canModerate(user: AuthenticatedRequestUser): boolean {
    return user.role === UserRole.ADMIN || user.role === UserRole.MODERATOR;
  }

  async create(
    user: AuthenticatedRequestUser,
    body: CreateSubmissionDto,
  ): Promise<{ id: string; status: ModerationStatus }> {
    await this.assertVerifiedUser(user);
    await this.prisma.company.findUniqueOrThrow({
      where: {
        id: body.companyId,
      },
    });

    if (!validateInternalNote(body.internalNote)) {
      throw new BadRequestException(
        'Internal note contains likely personal data or exceeds the allowed length',
      );
    }

    const probableDuplicates = await this.prisma.submission.count({
      where: {
        userId: user.id,
        companyId: body.companyId,
        appliedAt: new Date(body.appliedAt),
        deletedAt: null,
      },
    });
    const submission = await this.prisma.submission.create({
      data: {
        userId: user.id,
        companyId: body.companyId,
        countryCode: body.countryCode.toUpperCase(),
        city: body.city ?? null,
        jobTitle: body.jobTitle,
        contractType: body.contractType,
        applicationSource: body.applicationSource,
        applicationKind: body.applicationKind,
        appliedAt: new Date(body.appliedAt),
        firstResponseAt: body.firstResponseAt ? new Date(body.firstResponseAt) : null,
        lastInteractionAt: body.lastInteractionAt
          ? new Date(body.lastInteractionAt)
          : null,
        finalStatus: body.finalStatus,
        salaryVisible: body.salaryVisible,
        stageCount: body.stageCount,
        testType: body.testType,
        testDurationBucket: body.testDurationBucket,
        testCompensated: body.testCompensated,
        feedbackLevel: body.feedbackLevel,
        announcedDelayRespected: body.announcedDelayRespected,
        meetingsRescheduledBucket: body.meetingsRescheduledBucket,
        internalNote: body.internalNote ?? null,
        evidenceStatus: EvidenceStatus.NONE,
        moderationStatus: ModerationStatus.PENDING,
        publishedEligible: false,
        riskScore: computeRiskScore(probableDuplicates),
      },
    });

    if (probableDuplicates > 0) {
      await this.prisma.abuseSignal.create({
        data: {
          userId: user.id,
          submissionId: submission.id,
          signalType: AbuseSignalType.DUPLICATE_PATTERN,
          score: computeRiskScore(probableDuplicates),
          metadataJson: {
            probableDuplicates,
          },
        },
      });
    }

    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.submissionCreated,
      entityType: ENTITY_TYPES.submission,
      entityId: submission.id,
      metadata: {
        companyId: body.companyId,
      },
    });

    return {
      id: submission.id,
      status: submission.moderationStatus,
    };
  }

  async listMine(user: AuthenticatedRequestUser, params: PaginationParams) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.submission.findMany({
        where: {
          userId: user.id,
          deletedAt: null,
        },
        include: {
          company: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: pageSize,
      }),
      this.prisma.submission.count({
        where: {
          userId: user.id,
          deletedAt: null,
        },
      }),
    ]);

    return paginate(
      items.map((item) => ({
        id: item.id,
        companyId: item.companyId,
        companyName: item.company.name,
        createdAt: item.createdAt.toISOString(),
        moderationStatus: item.moderationStatus,
        evidenceStatus: item.evidenceStatus,
        finalStatus: item.finalStatus,
        stageCount: item.stageCount,
      })),
      total,
      { page, pageSize },
    );
  }

  async getById(user: AuthenticatedRequestUser, submissionId: string) {
    const submission = await this.prisma.submission.findUnique({
      where: {
        id: submissionId,
      },
      include: {
        company: {
          select: {
            id: true,
            name: true,
          },
        },
        evidences: {
          where: {
            deletedAt: null,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!submission || submission.deletedAt) {
      throw new NotFoundException('Submission not found');
    }

    if (submission.userId !== user.id && !this.canModerate(user)) {
      throw new ForbiddenException('This submission is not accessible');
    }

    return {
      ...submission,
      evidences: submission.evidences.map((evidence) => ({
        id: evidence.id,
        mimeType: evidence.mimeType,
        fileSize: evidence.fileSize,
        redactionStatus: evidence.redactionStatus,
        scanStatus: evidence.scanStatus,
        createdAt: evidence.createdAt,
      })),
    };
  }

  async uploadEvidence(
    user: AuthenticatedRequestUser,
    submissionId: string,
    file: {
      originalname: string;
      mimetype: string;
      size: number;
      buffer: Buffer;
    },
  ): Promise<{ id: string }> {
    if (!this.appConfig.evidenceUploadsEnabled) {
      throw new ForbiddenException('Evidence uploads are disabled');
    }

    const submission = await this.prisma.submission.findUnique({
      where: {
        id: submissionId,
      },
    });

    if (!submission || submission.deletedAt) {
      throw new NotFoundException('Submission not found');
    }

    if (submission.userId !== user.id) {
      throw new ForbiddenException('Only the submitting user can upload evidence');
    }

    if (file.size > this.appConfig.evidenceMaxBytes) {
      throw new BadRequestException('Evidence file exceeds the maximum size');
    }

    if (!this.appConfig.evidenceAllowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported evidence file type');
    }

    const stored = await this.storageService.save(
      file.originalname,
      file.mimetype,
      file.buffer,
    );
    const scanStatus = await this.virusScanService.scan();
    const redactionStatus = await this.redactionService.assess();
    const evidence = await this.prisma.submissionEvidence.create({
      data: {
        submissionId,
        storageKey: stored.storageKey,
        originalFilename: this.crypto.encrypt(file.originalname),
        mimeType: file.mimetype,
        fileSize: file.size,
        checksum: stored.checksum,
        scanStatus,
        redactionStatus,
        retentionUntil: new Date(
          Date.now() + EVIDENCE_LIMITS.retentionDays * 24 * 60 * 60 * 1000,
        ),
      },
    });

    await this.prisma.submission.update({
      where: {
        id: submissionId,
      },
      data: {
        evidenceStatus: EvidenceStatus.UNDER_REVIEW,
      },
    });
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.submissionEvidenceUploaded,
      entityType: ENTITY_TYPES.evidence,
      entityId: evidence.id,
      metadata: {
        submissionId,
      },
    });

    return {
      id: evidence.id,
    };
  }

  async readEvidence(
    user: AuthenticatedRequestUser,
    submissionId: string,
    evidenceId: string,
  ): Promise<{ buffer: Buffer; mimeType: string; filename: string }> {
    if (!this.canModerate(user)) {
      throw new ForbiddenException('Evidence is restricted to moderators and admins');
    }

    const evidence = await this.prisma.submissionEvidence.findFirst({
      where: {
        id: evidenceId,
        submissionId,
        deletedAt: null,
      },
    });

    if (!evidence) {
      throw new NotFoundException('Evidence file not found');
    }

    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.evidenceAccessed,
      entityType: ENTITY_TYPES.evidence,
      entityId: evidence.id,
      metadata: {
        submissionId,
      },
    });

    return {
      buffer: await this.storageService.read(evidence.storageKey),
      mimeType: evidence.mimeType,
      filename: this.crypto.decrypt(evidence.originalFilename),
    };
  }
}
