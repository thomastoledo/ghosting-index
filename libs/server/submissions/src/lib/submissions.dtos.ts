import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  ApplicationKind,
  ApplicationSource,
  ContractType,
  FeedbackLevel,
  MeetingsRescheduledBucket,
  SalaryVisible,
  SubmissionFinalStatus,
  TestDurationBucket,
  TestType,
  TriState,
} from '@prisma/client';
import { PaginationQueryDto } from '@ghosting-index/server/core';

export class CreateSubmissionDto {
  @IsUUID()
  companyId!: string;

  @IsString()
  @Length(2, 2)
  countryCode!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string;

  @IsString()
  @MaxLength(120)
  jobTitle!: string;

  @IsEnum(ContractType)
  contractType!: ContractType;

  @IsEnum(ApplicationSource)
  applicationSource!: ApplicationSource;

  @IsEnum(ApplicationKind)
  applicationKind!: ApplicationKind;

  @IsDateString()
  appliedAt!: string;

  @IsOptional()
  @IsDateString()
  firstResponseAt?: string;

  @IsOptional()
  @IsDateString()
  lastInteractionAt?: string;

  @IsEnum(SubmissionFinalStatus)
  finalStatus!: SubmissionFinalStatus;

  @IsEnum(SalaryVisible)
  salaryVisible!: SalaryVisible;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  stageCount!: number;

  @IsEnum(TestType)
  testType!: TestType;

  @IsEnum(TestDurationBucket)
  testDurationBucket!: TestDurationBucket;

  @IsEnum(TriState)
  testCompensated!: TriState;

  @IsEnum(FeedbackLevel)
  feedbackLevel!: FeedbackLevel;

  @IsEnum(TriState)
  announcedDelayRespected!: TriState;

  @IsEnum(MeetingsRescheduledBucket)
  meetingsRescheduledBucket!: MeetingsRescheduledBucket;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  internalNote?: string;
}

export class SubmissionListQueryDto extends PaginationQueryDto {}
