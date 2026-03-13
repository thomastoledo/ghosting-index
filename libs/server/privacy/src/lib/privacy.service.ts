import { Injectable, NotFoundException } from '@nestjs/common';
import {
  PrivacyRequestStatus,
  PrivacyRequestType,
  UserStatus,
} from '@prisma/client';
import { AUDIT_ACTIONS, ENTITY_TYPES } from '@ghosting-index/shared/constants';
import { paginate, PaginationParams } from '@ghosting-index/shared/util';
import { AuditService } from '@ghosting-index/server/audit';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import { PrismaService } from '@ghosting-index/server/core';
import {
  CreatePrivacyRequestDto,
  UpdatePrivacyRequestDto,
} from './privacy.dtos';

export function canResolveDeletion(status: PrivacyRequestStatus): boolean {
  return status === PrivacyRequestStatus.COMPLETED;
}

@Injectable()
export class PrivacyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async exportUserData(user: AuthenticatedRequestUser) {
    const [account, submissions, privacyRequests] = await this.prisma.$transaction([
      this.prisma.user.findUnique({
        where: {
          id: user.id,
        },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          emailVerifiedAt: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      this.prisma.submission.findMany({
        where: {
          userId: user.id,
        },
        include: {
          company: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.privacyRequest.findMany({
        where: {
          userId: user.id,
        },
        orderBy: {
          requestedAt: 'desc',
        },
      }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      account,
      submissions,
      privacyRequests,
    };
  }

  async createRequest(
    user: AuthenticatedRequestUser,
    body: CreatePrivacyRequestDto,
  ): Promise<{ status: 'ok' }> {
    const request = await this.prisma.privacyRequest.create({
      data: {
        userId: user.id,
        type: body.type,
      },
    });

    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.privacyRequestCreated,
      entityType: ENTITY_TYPES.privacyRequest,
      entityId: request.id,
      metadata: {
        type: body.type,
      },
    });

    return {
      status: 'ok',
    };
  }

  async listMine(user: AuthenticatedRequestUser, params: PaginationParams) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.privacyRequest.findMany({
        where: {
          userId: user.id,
        },
        orderBy: {
          requestedAt: 'desc',
        },
        skip,
        take: pageSize,
      }),
      this.prisma.privacyRequest.count({
        where: {
          userId: user.id,
        },
      }),
    ]);

    return paginate(items, total, { page, pageSize });
  }

  async listAll(params: PaginationParams) {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.privacyRequest.findMany({
        include: {
          user: {
            select: {
              id: true,
              email: true,
              role: true,
            },
          },
        },
        orderBy: {
          requestedAt: 'desc',
        },
        skip,
        take: pageSize,
      }),
      this.prisma.privacyRequest.count(),
    ]);

    return paginate(items, total, { page, pageSize });
  }

  async updateRequest(
    actor: AuthenticatedRequestUser,
    requestId: string,
    body: UpdatePrivacyRequestDto,
  ): Promise<{ status: 'ok' }> {
    const request = await this.prisma.privacyRequest.findUnique({
      where: {
        id: requestId,
      },
    });

    if (!request) {
      throw new NotFoundException('Privacy request not found');
    }

    await this.prisma.privacyRequest.update({
      where: {
        id: requestId,
      },
      data: {
        status: body.status,
        resolvedAt:
          body.status === PrivacyRequestStatus.COMPLETED ? new Date() : null,
        resolutionNote: body.resolutionNote ?? null,
      },
    });

    if (
      request.type === PrivacyRequestType.DELETE_ACCOUNT &&
      canResolveDeletion(body.status)
    ) {
      await this.prisma.$transaction([
        this.prisma.user.update({
          where: {
            id: request.userId,
          },
          data: {
            status: UserStatus.DISABLED,
            deletedAt: new Date(),
          },
        }),
        this.prisma.submission.updateMany({
          where: {
            userId: request.userId,
            deletedAt: null,
          },
          data: {
            deletedAt: new Date(),
          },
        }),
        this.prisma.refreshToken.updateMany({
          where: {
            userId: request.userId,
            revokedAt: null,
          },
          data: {
            revokedAt: new Date(),
          },
        }),
      ]);
    }

    await this.auditService.record({
      actorUserId: actor.id,
      actorRole: actor.role,
      actionType: AUDIT_ACTIONS.privacyRequestUpdated,
      entityType: ENTITY_TYPES.privacyRequest,
      entityId: requestId,
      metadata: {
        status: body.status,
      },
    });

    return {
      status: 'ok',
    };
  }
}
