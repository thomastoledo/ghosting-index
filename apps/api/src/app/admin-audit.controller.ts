import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  CurrentUser,
  Roles,
  RolesGuard,
  SessionGuard,
} from '@ghosting-index/server/auth';
import { AuditService } from '@ghosting-index/server/audit';
import { PaginationQueryDto } from '@ghosting-index/server/core';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';

@Controller('audit')
@UseGuards(SessionGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class AdminAuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  listAuditLogs(
    @CurrentUser() _user: AuthenticatedRequestUser,
    @Query() query: PaginationQueryDto,
  ) {
    return this.auditService.list(query);
  }
}
