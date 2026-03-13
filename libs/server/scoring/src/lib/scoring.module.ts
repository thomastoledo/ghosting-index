import { Module } from '@nestjs/common';
import { CoreModule } from '@ghosting-index/server/core';
import { ScoringService } from './scoring.service';

@Module({
  imports: [CoreModule],
  providers: [ScoringService],
  exports: [ScoringService],
})
export class ScoringModule {}
