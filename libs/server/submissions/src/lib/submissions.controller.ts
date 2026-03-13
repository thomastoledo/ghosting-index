import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Response } from 'express';
import { UserRole } from '@prisma/client';
import { EVIDENCE_LIMITS } from '@ghosting-index/shared/constants';
import {
  CsrfGuard,
  CurrentUser,
  Roles,
  RolesGuard,
  SessionGuard,
} from '@ghosting-index/server/auth';
import { AuthenticatedRequestUser } from '@ghosting-index/server/auth';
import { SubmissionListQueryDto, CreateSubmissionDto } from './submissions.dtos';
import { SubmissionsService } from './submissions.service';

@Controller('submissions')
@UseGuards(SessionGuard)
export class SubmissionsController {
  constructor(private readonly submissionsService: SubmissionsService) {}

  @UseGuards(CsrfGuard)
  @Post()
  create(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() body: CreateSubmissionDto,
  ) {
    return this.submissionsService.create(user, body);
  }

  @Get('me')
  listMine(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Query() query: SubmissionListQueryDto,
  ) {
    return this.submissionsService.listMine(user, query);
  }

  @Get(':submissionId')
  getById(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('submissionId') submissionId: string,
  ) {
    return this.submissionsService.getById(user, submissionId);
  }

  @UseGuards(CsrfGuard)
  @Post(':submissionId/evidence')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: {
        fileSize: EVIDENCE_LIMITS.maxBytes,
      },
    }),
  )
  uploadEvidence(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('submissionId') submissionId: string,
    @UploadedFile()
    file: {
      originalname: string;
      mimetype: string;
      size: number;
      buffer: Buffer;
    },
  ) {
    return this.submissionsService.uploadEvidence(user, submissionId, file);
  }

  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MODERATOR)
  @Get(':submissionId/evidence/:evidenceId')
  async downloadEvidence(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Param('submissionId') submissionId: string,
    @Param('evidenceId') evidenceId: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const evidence = await this.submissionsService.readEvidence(
      user,
      submissionId,
      evidenceId,
    );

    response.setHeader('Content-Type', evidence.mimeType);
    response.setHeader(
      'Content-Disposition',
      `attachment; filename="${evidence.filename.replace(/"/g, '')}"`,
    );

    return new StreamableFile(evidence.buffer);
  }
}
