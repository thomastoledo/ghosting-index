import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CompanySnapshot,
  CompanyRepresentativeVerificationStatus,
  CompanyResponseStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { AUDIT_ACTIONS, ENTITY_TYPES, PUBLIC_DISCLAIMER } from '@ghosting-index/shared/constants';
import {
  AppConfigService,
  PrismaService,
} from '@ghosting-index/server/core';
import { AuditService } from '@ghosting-index/server/audit';
import { snapshotToPlainValues, ScoringService } from '@ghosting-index/server/scoring';
import {
  CompanyResponseDto,
  CompanySummaryDto,
  PublicCompanyProfileDto,
} from '@ghosting-index/shared/types';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import { paginate, PaginatedResult, PaginationParams } from '@ghosting-index/shared/util';
import {
  ClaimCompanyDto,
  CompanySearchQueryDto,
  CreateCompanyDisputeDto,
  CreateCompanyResponseDto,
  UpdateDisputeDto,
} from './companies.dtos';

export function sanitizeCompanyResponseBody(input: string): string {
  return input.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly scoringService: ScoringService,
    private readonly appConfig: AppConfigService,
  ) {}

  private mapCompanySummary(
    company: {
      id: string;
      name: string;
      slug: string;
      website: string | null;
      countryCode: string | null;
      isClaimed: boolean;
      snapshots: Array<{
        methodologyVersion: string;
        computedAt: Date;
        sampleSize: number;
        verifiedSampleSize: number;
        confidenceLevel: CompanySnapshot['confidenceLevel'];
        responseRate: Prisma.Decimal;
        ghostingRate: Prisma.Decimal;
        medianResponseDays: Prisma.Decimal;
        feedbackRate: Prisma.Decimal;
        transparencyRate: Prisma.Decimal;
        burdenScore: Prisma.Decimal;
        finalIndex: Prisma.Decimal;
        label: CompanySnapshot['label'];
        isPublic: boolean;
      }>;
    },
  ): CompanySummaryDto {
    return {
      id: company.id,
      name: company.name,
      slug: company.slug,
      website: company.website,
      countryCode: company.countryCode,
      isClaimed: company.isClaimed,
      latestSnapshot: company.snapshots[0]
        ? snapshotToPlainValues(company.snapshots[0])
        : null,
    };
  }

  private async assertCompanyRepresentative(
    user: AuthenticatedRequestUser,
    companyId: string,
  ): Promise<void> {
    if (user.role === UserRole.ADMIN) {
      return;
    }

    const representation = await this.prisma.companyRepresentative.findFirst({
      where: {
        companyId,
        userId: user.id,
        verificationStatus: CompanyRepresentativeVerificationStatus.VERIFIED,
      },
    });

    if (!representation) {
      throw new ForbiddenException('Verified company representation is required');
    }
  }

  async search(query: CompanySearchQueryDto): Promise<PaginatedResult<CompanySummaryDto>> {
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, query.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const where: Prisma.CompanyWhereInput = {
      deletedAt: null,
      ...(query.q
        ? {
            name: {
              contains: query.q,
              mode: 'insensitive',
            },
          }
        : {}),
      ...(query.countryCode
        ? {
            countryCode: query.countryCode.toUpperCase(),
          }
        : {}),
    };
    const [companies, total] = await this.prisma.$transaction([
      this.prisma.company.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          name: 'asc',
        },
        include: {
          snapshots: {
            where: {
              isPublic: true,
            },
            orderBy: {
              computedAt: 'desc',
            },
            take: 1,
          },
        },
      }),
      this.prisma.company.count({ where }),
    ]);

    return paginate(
      companies.map((company) => this.mapCompanySummary(company)),
      total,
      { page, pageSize },
    );
  }

  async getPublicProfile(slug: string): Promise<PublicCompanyProfileDto> {
    const company = await this.prisma.company.findFirst({
      where: {
        slug,
        deletedAt: null,
      },
      include: {
        snapshots: {
          where: {
            isPublic: true,
          },
          orderBy: {
            computedAt: 'desc',
          },
          take: 1,
        },
        responses: {
          where: {
            status: CompanyResponseStatus.PUBLISHED,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const responses: CompanyResponseDto[] = this.appConfig.hideCompanyResponses
      ? []
      : company.responses.map((response) => ({
          id: response.id,
          status: response.status,
          body: response.body,
          createdAt: response.createdAt.toISOString(),
          updatedAt: response.updatedAt.toISOString(),
        }));

    return {
      company: this.mapCompanySummary(company),
      insufficientData: company.snapshots.length === 0,
      snapshot: company.snapshots[0]
        ? snapshotToPlainValues(company.snapshots[0])
        : null,
      responses,
      disclaimer: PUBLIC_DISCLAIMER,
    };
  }

  async claimCompany(
    user: AuthenticatedRequestUser,
    companyId: string,
    body: ClaimCompanyDto,
  ): Promise<{ status: 'queued' }> {
    await this.prisma.company.findUniqueOrThrow({
      where: {
        id: companyId,
      },
    });

    await this.prisma.companyRepresentative.upsert({
      where: {
        companyId_userId: {
          companyId,
          userId: user.id,
        },
      },
      update: {
        verificationMethod: body.verificationMethod,
        verificationStatus: CompanyRepresentativeVerificationStatus.PENDING,
      },
      create: {
        companyId,
        userId: user.id,
        verificationMethod: body.verificationMethod,
      },
    });
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.companyClaimRequested,
      entityType: ENTITY_TYPES.company,
      entityId: companyId,
      metadata: {
        verificationMethod: body.verificationMethod,
      },
    });

    return {
      status: 'queued',
    };
  }

  async listClaimRequests(params: PaginationParams) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.companyRepresentative.findMany({
        where: {
          verificationStatus: CompanyRepresentativeVerificationStatus.PENDING,
        },
        include: {
          company: true,
          user: {
            select: {
              id: true,
              email: true,
              mfaEnabled: true,
              role: true,
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
        skip,
        take: pageSize,
      }),
      this.prisma.companyRepresentative.count({
        where: {
          verificationStatus: CompanyRepresentativeVerificationStatus.PENDING,
        },
      }),
    ]);

    return paginate(items, total, { page, pageSize });
  }

  async approveClaim(
    actor: AuthenticatedRequestUser,
    representativeId: string,
  ): Promise<{ status: 'approved' }> {
    const representation = await this.prisma.companyRepresentative.findUnique({
      where: {
        id: representativeId,
      },
      include: {
        company: true,
        user: true,
      },
    });

    if (!representation) {
      throw new NotFoundException('Claim request not found');
    }

    await this.prisma.$transaction([
      this.prisma.companyRepresentative.update({
        where: {
          id: representativeId,
        },
        data: {
          verificationStatus: CompanyRepresentativeVerificationStatus.VERIFIED,
          verifiedAt: new Date(),
        },
      }),
      this.prisma.company.update({
        where: {
          id: representation.companyId,
        },
        data: {
          isClaimed: true,
        },
      }),
      this.prisma.user.update({
        where: {
          id: representation.userId,
        },
        data: {
          role: UserRole.COMPANY_REPRESENTATIVE,
        },
      }),
    ]);
    await this.auditService.record({
      actorUserId: actor.id,
      actorRole: actor.role,
      actionType: AUDIT_ACTIONS.companyClaimApproved,
      entityType: ENTITY_TYPES.company,
      entityId: representation.companyId,
      metadata: {
        representativeId,
        approvedUserId: representation.userId,
      },
    });

    return {
      status: 'approved',
    };
  }

  async createResponse(
    user: AuthenticatedRequestUser,
    companyId: string,
    body: CreateCompanyResponseDto,
  ): Promise<{ status: 'ok' }> {
    await this.assertCompanyRepresentative(user, companyId);
    const sanitizedBody = sanitizeCompanyResponseBody(body.body);

    if (!sanitizedBody) {
      throw new BadRequestException('Response body cannot be empty');
    }

    await this.prisma.companyResponse.create({
      data: {
        companyId,
        authorUserId: user.id,
        status: body.status ?? CompanyResponseStatus.PUBLISHED,
        body: sanitizedBody,
      },
    });
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.companyResponseCreated,
      entityType: ENTITY_TYPES.company,
      entityId: companyId,
    });

    return {
      status: 'ok',
    };
  }

  async createDispute(
    user: AuthenticatedRequestUser,
    companyId: string,
    body: CreateCompanyDisputeDto,
  ): Promise<{ status: 'ok' }> {
    await this.assertCompanyRepresentative(user, companyId);

    await this.prisma.companyDispute.create({
      data: {
        companyId,
        submissionId: body.submissionId ?? null,
        snapshotId: body.snapshotId ?? null,
        raisedByUserId: user.id,
        category: body.category,
        description: body.description,
      },
    });
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.companyDisputeCreated,
      entityType: ENTITY_TYPES.company,
      entityId: companyId,
    });

    return {
      status: 'ok',
    };
  }

  async listDisputes(
    user: AuthenticatedRequestUser,
    params: PaginationParams,
  ): Promise<PaginatedResult<Record<string, unknown>>> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const where: Prisma.CompanyDisputeWhereInput =
      user.role === UserRole.COMPANY_REPRESENTATIVE
        ? {
            raisedByUserId: user.id,
          }
        : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.companyDispute.findMany({
        where,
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
      this.prisma.companyDispute.count({ where }),
    ]);

    return paginate(items, total, { page, pageSize });
  }

  async updateDispute(
    actor: AuthenticatedRequestUser,
    disputeId: string,
    body: UpdateDisputeDto,
  ): Promise<{ status: 'ok' }> {
    await this.prisma.companyDispute.update({
      where: {
        id: disputeId,
      },
      data: {
        status: body.status,
        resolution: body.resolution ?? null,
      },
    });
    await this.auditService.record({
      actorUserId: actor.id,
      actorRole: actor.role,
      actionType: AUDIT_ACTIONS.companyDisputeCreated,
      entityType: ENTITY_TYPES.companyDispute,
      entityId: disputeId,
      metadata: {
        updatedStatus: body.status,
      },
    });

    return {
      status: 'ok',
    };
  }

  async listManagement(params: PaginationParams) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.company.findMany({
        where: {
          deletedAt: null,
        },
        include: {
          representatives: true,
          snapshots: {
            orderBy: {
              computedAt: 'desc',
            },
            take: 1,
          },
        },
        orderBy: {
          updatedAt: 'desc',
        },
        skip,
        take: pageSize,
      }),
      this.prisma.company.count({
        where: {
          deletedAt: null,
        },
      }),
    ]);

    return paginate(items, total, { page, pageSize });
  }

  async recomputeSnapshot(
    actor: AuthenticatedRequestUser,
    companyId: string,
  ): Promise<{ status: 'ok'; snapshotId: string }> {
    const result = await this.scoringService.recomputeCompanySnapshot(companyId);

    await this.auditService.record({
      actorUserId: actor.id,
      actorRole: actor.role,
      actionType: AUDIT_ACTIONS.snapshotRecomputed,
      entityType: ENTITY_TYPES.companySnapshot,
      entityId: result.snapshotId,
      metadata: {
        companyId,
      },
    });

    return {
      status: 'ok',
      snapshotId: result.snapshotId,
    };
  }
}
