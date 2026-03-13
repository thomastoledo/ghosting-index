import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PrivacyRequestStatus, PrivacyRequestType } from '@prisma/client';
import { PaginationQueryDto } from '@ghosting-index/server/core';

export class CreatePrivacyRequestDto {
  @IsEnum(PrivacyRequestType)
  type!: PrivacyRequestType;
}

export class UpdatePrivacyRequestDto {
  @IsEnum(PrivacyRequestStatus)
  status!: PrivacyRequestStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resolutionNote?: string;
}

export class PrivacyRequestQueryDto extends PaginationQueryDto {}
