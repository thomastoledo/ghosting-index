import { Module } from '@nestjs/common';
import { AuditModule } from '@ghosting-index/server/audit';
import { AuthModule } from '@ghosting-index/server/auth';
import { CoreModule } from '@ghosting-index/server/core';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsService } from './submissions.service';

@Module({
  imports: [CoreModule, AuditModule, AuthModule],
  controllers: [SubmissionsController],
  providers: [SubmissionsService],
  exports: [SubmissionsService],
})
export class SubmissionsModule {}
