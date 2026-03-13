import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';
import {
  CompanyDisputeCategory,
  CompanyDisputeStatus,
  CompanyRepresentativeVerificationMethod,
  CompanyResponseStatus,
} from '@prisma/client';
import { PaginationQueryDto } from '@ghosting-index/server/core';

export class CompanySearchQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsString()
  @Length(2, 2)
  countryCode?: string;
}

export class ClaimCompanyDto {
  @IsEnum(CompanyRepresentativeVerificationMethod)
  verificationMethod!: CompanyRepresentativeVerificationMethod;
}

export class CreateCompanyResponseDto {
  @IsOptional()
  @IsEnum(CompanyResponseStatus)
  status?: CompanyResponseStatus;

  @IsString()
  @MaxLength(1000)
  body!: string;
}

export class CreateCompanyDisputeDto {
  @IsOptional()
  @IsUUID()
  submissionId?: string;

  @IsOptional()
  @IsUUID()
  snapshotId?: string;

  @IsEnum(CompanyDisputeCategory)
  category!: CompanyDisputeCategory;

  @IsString()
  @MaxLength(2000)
  description!: string;
}

export class UpdateDisputeDto {
  @IsEnum(CompanyDisputeStatus)
  status!: CompanyDisputeStatus;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resolution?: string;
}
