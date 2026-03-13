import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EvidenceStatus,
  LegalEscalationState,
  ModerationDecision,
  ModerationStatus,
  Prisma,
} from '@prisma/client';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '@ghosting-index/shared/constants';
import { paginate, roundTo } from '@ghosting-index/shared/util';
import { AuditService } from '@ghosting-index/server/audit';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import { CryptoService, PrismaService } from '@ghosting-index/server/core';
import { ScoringService } from '@ghosting-index/server/scoring';
import {
  ModerationQueueQueryDto,
  ReviewSubmissionDto,
} from './moderation.dtos';

export function deriveVerificationWeight(hasEvidence: boolean): number {
  return hasEvidence ? 1 : 0.7;
}

@Injectable()
export class ModerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly scoringService: ScoringService,
    private readonly crypto: CryptoService,
  ) {}

  async listQueue(query: ModerationQueueQueryDto) {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, query.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const where: Prisma.SubmissionWhereInput = {
      deletedAt: null,
      ...(query.status ? { moderationStatus: query.status } : {}),
      ...(query.companyId ? { companyId: query.companyId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
      ...(query.riskMin !== undefined
        ? {
            riskScore: {
              gte: query.riskMin,
            },
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.submission.findMany({
        where,
        include: {
          company: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: [{ riskScore: 'desc' }, { createdAt: 'asc' }],
        skip,
        take: pageSize,
      }),
      this.prisma.submission.count({ where }),
    ]);

    return paginate(
      items.map((submission) => ({
        id: submission.id,
        companyId: submission.companyId,
        companyName: submission.company.name,
        userId: submission.userId,
        createdAt: submission.createdAt.toISOString(),
        moderationStatus: submission.moderationStatus,
        evidenceStatus: submission.evidenceStatus,
        riskScore: Number(submission.riskScore),
        legalEscalationState: submission.legalEscalationState,
      })),
      total,
      { page, pageSize },
    );
  }

  async getSubmission(submissionId: string) {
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
        user: {
          select: {
            id: true,
            email: true,
            emailVerifiedAt: true,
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
        moderationReviews: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!submission || submission.deletedAt) {
      throw new NotFoundException('Submission not found');
    }

    return {
      ...submission,
      evidences: submission.evidences.map((evidence) => ({
        id: evidence.id,
        originalFilename: this.crypto.decrypt(evidence.originalFilename),
        mimeType: evidence.mimeType,
        fileSize: evidence.fileSize,
        redactionStatus: evidence.redactionStatus,
        scanStatus: evidence.scanStatus,
        retentionUntil: evidence.retentionUntil,
        createdAt: evidence.createdAt,
      })),
    };
  }

  async reviewSubmission(
    actor: AuthenticatedRequestUser,
    submissionId: string,
    body: ReviewSubmissionDto,
  ): Promise<{ status: ModerationStatus }> {
    const submission = await this.prisma.submission.findUnique({
      where: {
        id: submissionId,
      },
      include: {
        evidences: {
          where: {
            deletedAt: null,
          },
        },
      },
    });

    if (!submission || submission.deletedAt) {
      throw new NotFoundException('Submission not found');
    }

    const hasEvidence = submission.evidences.length > 0;
    const nextStatus =
      body.decision === ModerationDecision.ACCEPT
        ? ModerationStatus.ACCEPTED
        : body.decision === ModerationDecision.REJECT
          ? ModerationStatus.REJECTED
          : body.decision === ModerationDecision.ESCALATE
            ? ModerationStatus.ESCALATED
            : ModerationStatus.NEEDS_MORE_INFO;
    const legalEscalationState =
      body.decision === ModerationDecision.ESCALATE
        ? LegalEscalationState.REVIEW
        : LegalEscalationState.NONE;
    const publishedEligible = body.decision === ModerationDecision.ACCEPT;

    await this.prisma.$transaction([
      this.prisma.moderationReview.create({
        data: {
          submissionId,
          moderatorId: actor.id,
          decision: body.decision,
          reasonCode: body.reasonCode,
          internalComment: body.internalComment ?? null,
        },
      }),
      this.prisma.submission.update({
        where: {
          id: submissionId,
        },
        data: {
          moderationStatus: nextStatus,
          legalEscalationState,
          publishedEligible,
          verificationWeight:
            body.decision === ModerationDecision.ACCEPT
              ? roundTo(deriveVerificationWeight(hasEvidence))
              : 0,
          evidenceStatus:
            hasEvidence && body.decision === ModerationDecision.ACCEPT
              ? EvidenceStatus.ACCEPTED
              : hasEvidence && body.decision === ModerationDecision.REJECT
                ? EvidenceStatus.REJECTED
                : submission.evidenceStatus,
        },
      }),
    ]);

    if (
      body.decision === ModerationDecision.ACCEPT ||
      body.decision === ModerationDecision.REJECT
    ) {
      await this.scoringService.recomputeCompanySnapshot(submission.companyId);
    }

    await this.auditService.record({
      actorUserId: actor.id,
      actorRole: actor.role,
      actionType: AUDIT_ACTIONS.moderationReviewed,
      entityType: ENTITY_TYPES.submission,
      entityId: submissionId,
      metadata: {
        decision: body.decision,
        reasonCode: body.reasonCode,
      },
    });

    return {
      status: nextStatus,
    };
  }
}
