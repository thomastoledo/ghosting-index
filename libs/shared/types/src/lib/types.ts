export interface SelectOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

export const USER_ROLES = [
  'USER',
  'MODERATOR',
  'ADMIN',
  'COMPANY_REPRESENTATIVE',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = [
  'ACTIVE',
  'LOCKED',
  'PENDING_VERIFICATION',
  'DISABLED',
] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const CONTRACT_TYPES = [
  'PERMANENT',
  'TEMPORARY',
  'INTERNSHIP',
  'FREELANCE',
  'APPRENTICESHIP',
  'OTHER',
] as const;
export type ContractType = (typeof CONTRACT_TYPES)[number];

export const APPLICATION_SOURCES = [
  'COMPANY_SITE',
  'JOB_BOARD',
  'REFERRAL',
  'RECRUITER',
  'CAMPUS',
  'OTHER',
] as const;
export type ApplicationSource = (typeof APPLICATION_SOURCES)[number];

export const APPLICATION_KINDS = [
  'DIRECT_APPLICATION',
  'OUTREACH',
  'INTERNAL_REFERRAL',
  'TALENT_POOL',
  'OTHER',
] as const;
export type ApplicationKind = (typeof APPLICATION_KINDS)[number];

export const SUBMISSION_FINAL_STATUSES = [
  'NO_RESPONSE',
  'REJECTED',
  'OFFER',
  'ACCEPTED',
  'WITHDRAWN',
  'PROCESS_PAUSED',
  'OTHER',
] as const;
export type SubmissionFinalStatus = (typeof SUBMISSION_FINAL_STATUSES)[number];

export const SALARY_VISIBILITY_OPTIONS = [
  'YES',
  'NO',
  'PARTIAL',
  'UNKNOWN',
] as const;
export type SalaryVisible = (typeof SALARY_VISIBILITY_OPTIONS)[number];

export const TEST_TYPES = [
  'NONE',
  'TAKE_HOME',
  'LIVE_CODING',
  'PSYCHOMETRIC',
  'PANEL',
  'ASSIGNMENT',
  'OTHER',
] as const;
export type TestType = (typeof TEST_TYPES)[number];

export const TEST_DURATION_BUCKETS = [
  'NONE',
  'UNDER_1_HOUR',
  'ONE_TO_THREE_HOURS',
  'FOUR_TO_EIGHT_HOURS',
  'OVER_8_HOURS',
  'UNKNOWN',
] as const;
export type TestDurationBucket = (typeof TEST_DURATION_BUCKETS)[number];

export const TRI_STATE_OPTIONS = ['YES', 'NO', 'UNKNOWN'] as const;
export type TriState = (typeof TRI_STATE_OPTIONS)[number];

export const FEEDBACK_LEVELS = [
  'NONE',
  'GENERIC',
  'LIMITED',
  'DETAILED',
] as const;
export type FeedbackLevel = (typeof FEEDBACK_LEVELS)[number];

export const RESCHEDULE_BUCKETS = [
  'NONE',
  'ONCE',
  'TWICE',
  'THREE_OR_MORE',
  'UNKNOWN',
] as const;
export type MeetingsRescheduledBucket = (typeof RESCHEDULE_BUCKETS)[number];

export const EVIDENCE_STATUSES = [
  'NONE',
  'ATTACHED',
  'REQUESTED',
  'UNDER_REVIEW',
  'ACCEPTED',
  'REJECTED',
] as const;
export type EvidenceStatus = (typeof EVIDENCE_STATUSES)[number];

export const MODERATION_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'REJECTED',
  'ESCALATED',
  'NEEDS_MORE_INFO',
] as const;
export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const MODERATION_DECISIONS = [
  'ACCEPT',
  'REJECT',
  'ESCALATE',
  'REQUEST_MORE_INFO',
] as const;
export type ModerationDecision = (typeof MODERATION_DECISIONS)[number];

export const MODERATION_REASON_CODES = [
  'STRUCTURED_EVIDENCE_ACCEPTED',
  'INSUFFICIENT_EVIDENCE',
  'PERSONAL_DATA_RISK',
  'DUPLICATE_SUBMISSION',
  'ABUSIVE_PATTERN',
  'LEGAL_ESCALATION',
  'COMPANY_DISPUTE',
  'OTHER',
] as const;
export type ModerationReasonCode = (typeof MODERATION_REASON_CODES)[number];

export const LEGAL_ESCALATION_STATES = [
  'NONE',
  'REVIEW',
  'LEGAL_HOLD',
  'EXTERNAL_COUNSEL',
] as const;
export type LegalEscalationState = (typeof LEGAL_ESCALATION_STATES)[number];

export const REDACTION_STATUSES = [
  'NOT_REQUIRED',
  'PENDING',
  'REDACTED',
  'FAILED',
] as const;
export type RedactionStatus = (typeof REDACTION_STATUSES)[number];

export const SCAN_STATUSES = ['PENDING', 'CLEAN', 'FLAGGED', 'FAILED'] as const;
export type ScanStatus = (typeof SCAN_STATUSES)[number];

export const COMPANY_REP_VERIFICATION_METHODS = [
  'ADMIN_APPROVED',
  'DOMAIN_EMAIL',
  'DNS_TXT',
  'KYC_PLACEHOLDER',
] as const;
export type CompanyRepresentativeVerificationMethod =
  (typeof COMPANY_REP_VERIFICATION_METHODS)[number];

export const COMPANY_REP_VERIFICATION_STATUSES = [
  'PENDING',
  'VERIFIED',
  'REJECTED',
  'REVOKED',
] as const;
export type CompanyRepresentativeVerificationStatus =
  (typeof COMPANY_REP_VERIFICATION_STATUSES)[number];

export const COMPANY_RESPONSE_STATUSES = ['DRAFT', 'PUBLISHED', 'HIDDEN'] as const;
export type CompanyResponseStatus = (typeof COMPANY_RESPONSE_STATUSES)[number];

export const COMPANY_DISPUTE_CATEGORIES = [
  'ACCURACY',
  'METHODOLOGY',
  'DUPLICATE',
  'LEGAL',
  'PRIVACY',
  'OTHER',
] as const;
export type CompanyDisputeCategory = (typeof COMPANY_DISPUTE_CATEGORIES)[number];

export const COMPANY_DISPUTE_STATUSES = [
  'OPEN',
  'IN_REVIEW',
  'RESOLVED',
  'REJECTED',
  'ESCALATED',
] as const;
export type CompanyDisputeStatus = (typeof COMPANY_DISPUTE_STATUSES)[number];

export const CONFIDENCE_LEVELS = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

export const SNAPSHOT_LABELS = [
  'RESPECTFUL',
  'CORRECT',
  'OPAQUE',
  'PROBLEMATIC',
] as const;
export type SnapshotLabel = (typeof SNAPSHOT_LABELS)[number];

export const PRIVACY_REQUEST_TYPES = [
  'EXPORT',
  'DELETE_ACCOUNT',
  'RECTIFICATION',
  'LIMIT_PROCESSING',
] as const;
export type PrivacyRequestType = (typeof PRIVACY_REQUEST_TYPES)[number];

export const PRIVACY_REQUEST_STATUSES = [
  'OPEN',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
] as const;
export type PrivacyRequestStatus = (typeof PRIVACY_REQUEST_STATUSES)[number];

export const ABUSE_SIGNAL_TYPES = [
  'DUPLICATE_PATTERN',
  'RATE_LIMIT_TRIGGER',
  'SUSPICIOUS_IP',
  'SUSPICIOUS_ACCOUNT',
  'MANUAL_FLAG',
] as const;
export type AbuseSignalType = (typeof ABUSE_SIGNAL_TYPES)[number];

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface AuthenticatedUserDto {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  emailVerifiedAt: string | null;
  mfaEnabled: boolean;
}

export interface AuthSessionDto {
  user: AuthenticatedUserDto;
  csrfToken: string;
}

export interface CompanySnapshotDto {
  methodologyVersion: string;
  computedAt: string;
  sampleSize: number;
  verifiedSampleSize: number;
  confidenceLevel: ConfidenceLevel;
  responseRate: number;
  ghostingRate: number;
  medianResponseDays: number;
  feedbackRate: number;
  transparencyRate: number;
  burdenScore: number;
  finalIndex: number;
  label: SnapshotLabel;
  isPublic: boolean;
}

export interface CompanySummaryDto {
  id: string;
  name: string;
  slug: string;
  website: string | null;
  countryCode: string | null;
  isClaimed: boolean;
  latestSnapshot: CompanySnapshotDto | null;
}

export interface CompanyResponseDto {
  id: string;
  status: CompanyResponseStatus;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicCompanyProfileDto {
  company: CompanySummaryDto;
  insufficientData: boolean;
  snapshot: CompanySnapshotDto | null;
  responses: CompanyResponseDto[];
  disclaimer: string;
}

export interface MethodologyWeightSet {
  responseRate: number;
  ghostingRate: number;
  responseTime: number;
  feedbackRate: number;
  transparencyRate: number;
  burdenScore: number;
}

export interface MethodologyConfigDto {
  version: string;
  rollingWindowDays: number;
  minimumPublicSampleSize: number;
  confidenceThresholds: Record<ConfidenceLevel, number>;
  weights: MethodologyWeightSet;
  disclaimers: string[];
}

export interface LegalDocumentDto {
  key:
    | 'legal-notice'
    | 'terms'
    | 'privacy-policy'
    | 'moderation-policy'
    | 'methodology';
  title: string;
  version: string;
  content: string;
}

export interface SubmissionSummaryDto {
  id: string;
  companyId: string;
  companyName: string;
  createdAt: string;
  moderationStatus: ModerationStatus;
  evidenceStatus: EvidenceStatus;
  finalStatus: SubmissionFinalStatus;
  stageCount: number;
}

export interface ModerationQueueItemDto {
  id: string;
  companyId: string;
  companyName: string;
  userId: string;
  createdAt: string;
  moderationStatus: ModerationStatus;
  evidenceStatus: EvidenceStatus;
  riskScore: number;
  legalEscalationState: LegalEscalationState;
}

export interface AuditLogDto {
  id: string;
  actorUserId: string | null;
  actorRole: UserRole | null;
  actionType: string;
  entityType: string;
  entityId: string | null;
  metadataJson: Record<string, unknown>;
  createdAt: string;
}

export interface PrivacyRequestDto {
  id: string;
  type: PrivacyRequestType;
  status: PrivacyRequestStatus;
  requestedAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
}
