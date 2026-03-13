import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { ModerationDecision, ModerationReasonCode, ModerationStatus } from '@prisma/client';
import { PaginationQueryDto } from '@ghosting-index/server/core';

export class ModerationQueueQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ModerationStatus)
  status?: ModerationStatus;

  @IsOptional()
  @IsUUID()
  companyId?: string;

  @IsOptional()
  @IsDateString()
  from?: string;

  @IsOptional()
  @IsDateString()
  to?: string;

  @IsOptional()
  @Type(() => Number)
  @Min(0)
  riskMin?: number;
}

export class ReviewSubmissionDto {
  @IsEnum(ModerationDecision)
  decision!: ModerationDecision;

  @IsEnum(ModerationReasonCode)
  reasonCode!: ModerationReasonCode;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  internalComment?: string;
}
