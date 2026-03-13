import { Module } from '@nestjs/common';
import { CoreModule } from '@ghosting-index/server/core';
import { AuditService } from './audit.service';

@Module({
  imports: [CoreModule],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
