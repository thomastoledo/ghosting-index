import { Module } from '@nestjs/common';
import { AuditModule } from '@ghosting-index/server/audit';
import { AuthModule } from '@ghosting-index/server/auth';
import { CompaniesModule } from '@ghosting-index/server/companies';
import { CoreModule } from '@ghosting-index/server/core';
import { LegalModule } from '@ghosting-index/server/legal';
import { ModerationModule } from '@ghosting-index/server/moderation';
import { PrivacyModule } from '@ghosting-index/server/privacy';
import { ScoringModule } from '@ghosting-index/server/scoring';
import { SubmissionsModule } from '@ghosting-index/server/submissions';
import { AdminAuditController } from './admin-audit.controller';

@Module({
  imports: [
    CoreModule,
    AuditModule,
    AuthModule,
    CompaniesModule,
    SubmissionsModule,
    ModerationModule,
    ScoringModule,
    LegalModule,
    PrivacyModule,
  ],
  controllers: [AdminAuditController],
})
export class AppModule {}
