import { Module } from '@nestjs/common';
import { AuditModule } from '@ghosting-index/server/audit';
import { AuthModule } from '@ghosting-index/server/auth';
import { CoreModule } from '@ghosting-index/server/core';
import { ScoringModule } from '@ghosting-index/server/scoring';
import { LegalController } from './legal.controller';
import { LegalService } from './legal.service';

@Module({
  imports: [CoreModule, AuditModule, AuthModule, ScoringModule],
  controllers: [LegalController],
  providers: [LegalService],
  exports: [LegalService],
})
export class LegalModule {}
