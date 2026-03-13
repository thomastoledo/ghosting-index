import { Module } from '@nestjs/common';
import { AuditModule } from '@ghosting-index/server/audit';
import { AuthModule } from '@ghosting-index/server/auth';
import { CoreModule } from '@ghosting-index/server/core';
import { PrivacyController } from './privacy.controller';
import { PrivacyService } from './privacy.service';

@Module({
  imports: [CoreModule, AuditModule, AuthModule],
  controllers: [PrivacyController],
  providers: [PrivacyService],
  exports: [PrivacyService],
})
export class PrivacyModule {}
