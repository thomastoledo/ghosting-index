import { Module } from '@nestjs/common';
import { AuditModule } from '@ghosting-index/server/audit';
import { AuthModule } from '@ghosting-index/server/auth';
import { CoreModule } from '@ghosting-index/server/core';
import { ScoringModule } from '@ghosting-index/server/scoring';
import { CompaniesController } from './companies.controller';
import { CompaniesService } from './companies.service';

@Module({
  imports: [CoreModule, AuditModule, ScoringModule, AuthModule],
  controllers: [CompaniesController],
  providers: [CompaniesService],
  exports: [CompaniesService],
})
export class CompaniesModule {}
