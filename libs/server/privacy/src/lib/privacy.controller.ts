import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  CsrfGuard,
  CurrentUser,
  Roles,
  RolesGuard,
  SessionGuard,
} from '@ghosting-index/server/auth';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import {
  CreatePrivacyRequestDto,
  PrivacyRequestQueryDto,
  UpdatePrivacyRequestDto,
} from './privacy.dtos';
import { PrivacyService } from './privacy.service';

@Controller('privacy')
@UseGuards(SessionGuard)
export class PrivacyController {
  constructor(private readonly privacyService: PrivacyService) {}

  @Get('export')
  exportData(@CurrentUser() user: AuthenticatedRequestUser) {
    return this.privacyService.exportUserData(user);
  }

  @UseGuards(CsrfGuard)
  @Post('requests')
  createRequest(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() body: CreatePrivacyRequestDto,
  ) {
    return this.privacyService.createRequest(user, body);
  }

  @Get('requests/me')
  listMine(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Query() query: PrivacyRequestQueryDto,
  ) {
    return this.privacyService.listMine(user, query);
  }

  @UseGuards(SessionGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @Get('admin/requests')
  listAll(@Query() query: PrivacyRequestQueryDto) {
    return this.privacyService.listAll(query);
  }

  @UseGuards(SessionGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @Patch('admin/requests/:requestId')
  updateRequest(
    @CurrentUser() actor: AuthenticatedRequestUser,
    @Param('requestId') requestId: string,
    @Body() body: UpdatePrivacyRequestDto,
  ) {
    return this.privacyService.updateRequest(actor, requestId, body);
  }
}
