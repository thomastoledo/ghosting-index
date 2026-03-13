import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import {
  CsrfGuard,
  CurrentUser,
  Roles,
  RolesGuard,
  SessionGuard,
} from '@ghosting-index/server/auth';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import { ModerationQueueQueryDto, ReviewSubmissionDto } from './moderation.dtos';
import { ModerationService } from './moderation.service';

@Controller('moderation')
@UseGuards(SessionGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MODERATOR)
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Get('queue')
  queue(@Query() query: ModerationQueueQueryDto) {
    return this.moderationService.listQueue(query);
  }

  @Get('submissions/:submissionId')
  getSubmission(@Param('submissionId') submissionId: string) {
    return this.moderationService.getSubmission(submissionId);
  }

  @UseGuards(SessionGuard, RolesGuard, CsrfGuard)
  @Post('submissions/:submissionId/reviews')
  reviewSubmission(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('submissionId') submissionId: string,
    @Body() body: ReviewSubmissionDto,
  ) {
    return this.moderationService.reviewSubmission(user, submissionId, body);
  }
}
