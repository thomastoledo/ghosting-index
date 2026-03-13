import { Injectable } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { PrismaService } from '@ghosting-index/server/core';
import { paginate, PaginationParams, PaginatedResult } from '@ghosting-index/shared/util';

export function buildAuditMetadata(
  metadata: Record<string, unknown>,
): Prisma.InputJsonObject {
  return Object.fromEntries(
    Object.entries(metadata).filter(([, value]) => value !== undefined),
  ) as Prisma.InputJsonObject;
}

export interface AuditRecordInput {
  actorUserId?: string | null;
  actorRole?: UserRole | null;
  actionType: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: AuditRecordInput): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        actorRole: input.actorRole ?? null,
        actionType: input.actionType,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        metadataJson: buildAuditMetadata(input.metadata ?? {}),
      },
    });
  }

  async list(
    params: PaginationParams,
  ): Promise<PaginatedResult<Awaited<ReturnType<typeof this.prisma.auditLog.findMany>>[number]>> {
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.max(1, Math.min(100, params.pageSize ?? 20));
    const skip = (page - 1) * pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: pageSize,
      }),
      this.prisma.auditLog.count(),
    ]);

    return paginate(items, total, { page, pageSize });
  }
}
