-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'MODERATOR', 'ADMIN', 'COMPANY_REPRESENTATIVE');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'LOCKED', 'PENDING_VERIFICATION', 'DISABLED');

-- CreateEnum
CREATE TYPE "TokenPurpose" AS ENUM ('EMAIL_VERIFICATION', 'PASSWORD_RESET');

-- CreateEnum
CREATE TYPE "CompanyRepresentativeVerificationMethod" AS ENUM ('ADMIN_APPROVED', 'DOMAIN_EMAIL', 'DNS_TXT', 'KYC_PLACEHOLDER');

-- CreateEnum
CREATE TYPE "CompanyRepresentativeVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'REVOKED');

-- CreateEnum
CREATE TYPE "ContractType" AS ENUM ('PERMANENT', 'TEMPORARY', 'INTERNSHIP', 'FREELANCE', 'APPRENTICESHIP', 'OTHER');

-- CreateEnum
CREATE TYPE "ApplicationSource" AS ENUM ('COMPANY_SITE', 'JOB_BOARD', 'REFERRAL', 'RECRUITER', 'CAMPUS', 'OTHER');

-- CreateEnum
CREATE TYPE "ApplicationKind" AS ENUM ('DIRECT_APPLICATION', 'OUTREACH', 'INTERNAL_REFERRAL', 'TALENT_POOL', 'OTHER');

-- CreateEnum
CREATE TYPE "SubmissionFinalStatus" AS ENUM ('NO_RESPONSE', 'REJECTED', 'OFFER', 'ACCEPTED', 'WITHDRAWN', 'PROCESS_PAUSED', 'OTHER');

-- CreateEnum
CREATE TYPE "SalaryVisible" AS ENUM ('YES', 'NO', 'PARTIAL', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "TestType" AS ENUM ('NONE', 'TAKE_HOME', 'LIVE_CODING', 'PSYCHOMETRIC', 'PANEL', 'ASSIGNMENT', 'OTHER');

-- CreateEnum
CREATE TYPE "TestDurationBucket" AS ENUM ('NONE', 'UNDER_1_HOUR', 'ONE_TO_THREE_HOURS', 'FOUR_TO_EIGHT_HOURS', 'OVER_8_HOURS', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "TriState" AS ENUM ('YES', 'NO', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "FeedbackLevel" AS ENUM ('NONE', 'GENERIC', 'LIMITED', 'DETAILED');

-- CreateEnum
CREATE TYPE "MeetingsRescheduledBucket" AS ENUM ('NONE', 'ONCE', 'TWICE', 'THREE_OR_MORE', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "EvidenceStatus" AS ENUM ('NONE', 'ATTACHED', 'REQUESTED', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'ESCALATED', 'NEEDS_MORE_INFO');

-- CreateEnum
CREATE TYPE "ModerationDecision" AS ENUM ('ACCEPT', 'REJECT', 'ESCALATE', 'REQUEST_MORE_INFO');

-- CreateEnum
CREATE TYPE "ModerationReasonCode" AS ENUM ('STRUCTURED_EVIDENCE_ACCEPTED', 'INSUFFICIENT_EVIDENCE', 'PERSONAL_DATA_RISK', 'DUPLICATE_SUBMISSION', 'ABUSIVE_PATTERN', 'LEGAL_ESCALATION', 'COMPANY_DISPUTE', 'OTHER');

-- CreateEnum
CREATE TYPE "LegalEscalationState" AS ENUM ('NONE', 'REVIEW', 'LEGAL_HOLD', 'EXTERNAL_COUNSEL');

-- CreateEnum
CREATE TYPE "RedactionStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'REDACTED', 'FAILED');

-- CreateEnum
CREATE TYPE "ScanStatus" AS ENUM ('PENDING', 'CLEAN', 'FLAGGED', 'FAILED');

-- CreateEnum
CREATE TYPE "CompanyResponseStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "CompanyDisputeCategory" AS ENUM ('ACCURACY', 'METHODOLOGY', 'DUPLICATE', 'LEGAL', 'PRIVACY', 'OTHER');

-- CreateEnum
CREATE TYPE "CompanyDisputeStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'REJECTED', 'ESCALATED');

-- CreateEnum
CREATE TYPE "ConfidenceLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- CreateEnum
CREATE TYPE "SnapshotLabel" AS ENUM ('RESPECTFUL', 'CORRECT', 'OPAQUE', 'PROBLEMATIC');

-- CreateEnum
CREATE TYPE "PrivacyRequestType" AS ENUM ('EXPORT', 'DELETE_ACCOUNT', 'RECTIFICATION', 'LIMIT_PROCESSING');

-- CreateEnum
CREATE TYPE "PrivacyRequestStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'COMPLETED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AbuseSignalType" AS ENUM ('DUPLICATE_PATTERN', 'RATE_LIMIT_TRIGGER', 'SUSPICIOUS_IP', 'SUSPICIOUS_ACCOUNT', 'MANUAL_FLAG');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "emailVerifiedAt" TIMESTAMP(3),
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "mfaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserMfa" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "secretEncrypted" TEXT NOT NULL,
    "recoveryCodesEncrypted" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserMfa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RefreshToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RefreshToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserToken" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "purpose" "TokenPurpose" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "consumedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Company" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "website" TEXT,
    "domain" TEXT,
    "countryCode" TEXT,
    "isClaimed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyRepresentative" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "verificationMethod" "CompanyRepresentativeVerificationMethod" NOT NULL,
    "verificationStatus" "CompanyRepresentativeVerificationStatus" NOT NULL DEFAULT 'PENDING',
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CompanyRepresentative_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Submission" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "countryCode" TEXT NOT NULL,
    "city" TEXT,
    "jobTitle" TEXT NOT NULL,
    "contractType" "ContractType" NOT NULL,
    "applicationSource" "ApplicationSource" NOT NULL,
    "applicationKind" "ApplicationKind" NOT NULL,
    "appliedAt" TIMESTAMP(3) NOT NULL,
    "firstResponseAt" TIMESTAMP(3),
    "lastInteractionAt" TIMESTAMP(3),
    "finalStatus" "SubmissionFinalStatus" NOT NULL,
    "salaryVisible" "SalaryVisible" NOT NULL,
    "stageCount" INTEGER NOT NULL,
    "testType" "TestType" NOT NULL,
    "testDurationBucket" "TestDurationBucket" NOT NULL,
    "testCompensated" "TriState" NOT NULL,
    "feedbackLevel" "FeedbackLevel" NOT NULL,
    "announcedDelayRespected" "TriState" NOT NULL,
    "meetingsRescheduledBucket" "MeetingsRescheduledBucket" NOT NULL,
    "internalNote" TEXT,
    "evidenceStatus" "EvidenceStatus" NOT NULL DEFAULT 'NONE',
    "moderationStatus" "ModerationStatus" NOT NULL DEFAULT 'PENDING',
    "legalEscalationState" "LegalEscalationState" NOT NULL DEFAULT 'NONE',
    "verificationWeight" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "riskScore" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "publishedEligible" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubmissionEvidence" (
    "id" UUID NOT NULL,
    "submissionId" UUID NOT NULL,
    "storageKey" TEXT NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "checksum" TEXT NOT NULL,
    "redactionStatus" "RedactionStatus" NOT NULL DEFAULT 'PENDING',
    "scanStatus" "ScanStatus" NOT NULL DEFAULT 'PENDING',
    "retentionUntil" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "SubmissionEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ModerationReview" (
    "id" UUID NOT NULL,
    "submissionId" UUID NOT NULL,
    "moderatorId" UUID NOT NULL,
    "decision" "ModerationDecision" NOT NULL,
    "reasonCode" "ModerationReasonCode" NOT NULL,
    "internalComment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ModerationReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyResponse" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "authorUserId" UUID NOT NULL,
    "status" "CompanyResponseStatus" NOT NULL DEFAULT 'DRAFT',
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanySnapshot" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "methodologyVersion" TEXT NOT NULL,
    "rollingWindowDays" INTEGER NOT NULL,
    "sampleSize" INTEGER NOT NULL,
    "verifiedSampleSize" INTEGER NOT NULL,
    "confidenceLevel" "ConfidenceLevel" NOT NULL,
    "responseRate" DECIMAL(5,2) NOT NULL,
    "ghostingRate" DECIMAL(5,2) NOT NULL,
    "medianResponseDays" DECIMAL(6,2) NOT NULL,
    "feedbackRate" DECIMAL(5,2) NOT NULL,
    "transparencyRate" DECIMAL(5,2) NOT NULL,
    "burdenScore" DECIMAL(5,2) NOT NULL,
    "finalIndex" DECIMAL(5,2) NOT NULL,
    "label" "SnapshotLabel" NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CompanySnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyDispute" (
    "id" UUID NOT NULL,
    "companyId" UUID NOT NULL,
    "submissionId" UUID,
    "snapshotId" UUID,
    "raisedByUserId" UUID NOT NULL,
    "category" "CompanyDisputeCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "status" "CompanyDisputeStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyDispute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" UUID NOT NULL,
    "actorUserId" UUID,
    "actorRole" "UserRole",
    "actionType" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadataJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivacyRequest" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "PrivacyRequestType" NOT NULL,
    "status" "PrivacyRequestStatus" NOT NULL DEFAULT 'OPEN',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "resolutionNote" TEXT,

    CONSTRAINT "PrivacyRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AbuseSignal" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "submissionId" UUID,
    "signalType" "AbuseSignalType" NOT NULL,
    "score" DECIMAL(5,2) NOT NULL,
    "metadataJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AbuseSignal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_status_deletedAt_idx" ON "User"("status", "deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "UserMfa_userId_key" ON "UserMfa"("userId");

-- CreateIndex
CREATE INDEX "RefreshToken_userId_expiresAt_idx" ON "RefreshToken"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "UserToken_userId_purpose_idx" ON "UserToken"("userId", "purpose");

-- CreateIndex
CREATE INDEX "UserToken_purpose_tokenHash_idx" ON "UserToken"("purpose", "tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "Company_slug_key" ON "Company"("slug");

-- CreateIndex
CREATE INDEX "Company_name_idx" ON "Company"("name");

-- CreateIndex
CREATE INDEX "Company_domain_idx" ON "Company"("domain");

-- CreateIndex
CREATE INDEX "Company_countryCode_idx" ON "Company"("countryCode");

-- CreateIndex
CREATE INDEX "CompanyRepresentative_verificationStatus_createdAt_idx" ON "CompanyRepresentative"("verificationStatus", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyRepresentative_companyId_userId_key" ON "CompanyRepresentative"("companyId", "userId");

-- CreateIndex
CREATE INDEX "Submission_userId_createdAt_idx" ON "Submission"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Submission_companyId_moderationStatus_deletedAt_idx" ON "Submission"("companyId", "moderationStatus", "deletedAt");

-- CreateIndex
CREATE INDEX "Submission_companyId_appliedAt_idx" ON "Submission"("companyId", "appliedAt");

-- CreateIndex
CREATE INDEX "SubmissionEvidence_submissionId_deletedAt_idx" ON "SubmissionEvidence"("submissionId", "deletedAt");

-- CreateIndex
CREATE INDEX "ModerationReview_submissionId_createdAt_idx" ON "ModerationReview"("submissionId", "createdAt");

-- CreateIndex
CREATE INDEX "ModerationReview_moderatorId_createdAt_idx" ON "ModerationReview"("moderatorId", "createdAt");

-- CreateIndex
CREATE INDEX "CompanyResponse_companyId_status_idx" ON "CompanyResponse"("companyId", "status");

-- CreateIndex
CREATE INDEX "CompanySnapshot_companyId_computedAt_idx" ON "CompanySnapshot"("companyId", "computedAt");

-- CreateIndex
CREATE INDEX "CompanySnapshot_companyId_isPublic_computedAt_idx" ON "CompanySnapshot"("companyId", "isPublic", "computedAt");

-- CreateIndex
CREATE INDEX "CompanyDispute_companyId_status_createdAt_idx" ON "CompanyDispute"("companyId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorUserId_createdAt_idx" ON "AuditLog"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "PrivacyRequest_status_requestedAt_idx" ON "PrivacyRequest"("status", "requestedAt");

-- CreateIndex
CREATE INDEX "PrivacyRequest_userId_requestedAt_idx" ON "PrivacyRequest"("userId", "requestedAt");

-- CreateIndex
CREATE INDEX "AbuseSignal_userId_createdAt_idx" ON "AbuseSignal"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "AbuseSignal_submissionId_createdAt_idx" ON "AbuseSignal"("submissionId", "createdAt");

-- AddForeignKey
ALTER TABLE "UserMfa" ADD CONSTRAINT "UserMfa_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RefreshToken" ADD CONSTRAINT "RefreshToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserToken" ADD CONSTRAINT "UserToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyRepresentative" ADD CONSTRAINT "CompanyRepresentative_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyRepresentative" ADD CONSTRAINT "CompanyRepresentative_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Submission" ADD CONSTRAINT "Submission_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubmissionEvidence" ADD CONSTRAINT "SubmissionEvidence_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationReview" ADD CONSTRAINT "ModerationReview_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ModerationReview" ADD CONSTRAINT "ModerationReview_moderatorId_fkey" FOREIGN KEY ("moderatorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyResponse" ADD CONSTRAINT "CompanyResponse_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyResponse" ADD CONSTRAINT "CompanyResponse_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanySnapshot" ADD CONSTRAINT "CompanySnapshot_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDispute" ADD CONSTRAINT "CompanyDispute_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDispute" ADD CONSTRAINT "CompanyDispute_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDispute" ADD CONSTRAINT "CompanyDispute_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "CompanySnapshot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyDispute" ADD CONSTRAINT "CompanyDispute_raisedByUserId_fkey" FOREIGN KEY ("raisedByUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivacyRequest" ADD CONSTRAINT "PrivacyRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AbuseSignal" ADD CONSTRAINT "AbuseSignal_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AbuseSignal" ADD CONSTRAINT "AbuseSignal_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

