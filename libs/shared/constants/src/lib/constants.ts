export const API_PREFIX = 'api/v1';

export const AUTH_COOKIE_NAMES = {
  accessToken: 'gi_at',
  refreshToken: 'gi_rt',
  csrfToken: 'gi_csrf',
} as const;

export const PAGINATION_DEFAULTS = {
  page: 1,
  pageSize: 20,
  maxPageSize: 100,
} as const;

export const PUBLIC_DISCLAIMER =
  'Ghosting Index publishes only moderated, aggregated, privacy-minimised statistics. It does not publish accusations, recruiter identities, screenshots, or free-text candidate reviews.';

export const SUBMISSION_PRIVACY_WARNING =
  'Do not include recruiter names, personal emails, phone numbers, or any other personal data. Evidence is optional, private, and never public.';

export const METHODOLOGY_DISCLAIMER =
  'Statistics are declarative, rolling-window, sample-size constrained, and recomputed from moderated submissions only.';

export const PASSWORD_POLICY = {
  minLength: 12,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSymbol: true,
} as const;

export const AUTH_LIMITS = {
  maxFailedLoginAttempts: 5,
  lockoutMinutes: 15,
  accessTokenTtlSeconds: 900,
  refreshTokenTtlDays: 30,
  emailVerificationTtlHours: 24,
  passwordResetTtlMinutes: 30,
} as const;

export const EVIDENCE_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  retentionDays: 180,
  allowedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg'] as const,
} as const;

export const LOCAL_STORAGE_PATHS = {
  evidenceRoot: 'var/evidence',
} as const;

export const AUDIT_ACTIONS = {
  authRegister: 'auth.register',
  authVerifyEmail: 'auth.verify_email',
  authLoginSuccess: 'auth.login_success',
  authLoginFailure: 'auth.login_failure',
  authLogout: 'auth.logout',
  authPasswordResetRequested: 'auth.password_reset_requested',
  authPasswordResetCompleted: 'auth.password_reset_completed',
  authMfaSetupStarted: 'auth.mfa_setup_started',
  authMfaEnabled: 'auth.mfa_enabled',
  authRoleAssigned: 'auth.role_assigned',
  submissionCreated: 'submission.created',
  submissionEvidenceUploaded: 'submission.evidence_uploaded',
  evidenceAccessed: 'submission.evidence_accessed',
  moderationReviewed: 'moderation.reviewed',
  snapshotRecomputed: 'snapshot.recomputed',
  companyClaimRequested: 'company.claim_requested',
  companyClaimApproved: 'company.claim_approved',
  companyResponseCreated: 'company.response_created',
  companyDisputeCreated: 'company.dispute_created',
  privacyRequestCreated: 'privacy.request_created',
  privacyRequestUpdated: 'privacy.request_updated',
} as const;

export const ENTITY_TYPES = {
  user: 'user',
  company: 'company',
  submission: 'submission',
  evidence: 'submission_evidence',
  moderationReview: 'moderation_review',
  companySnapshot: 'company_snapshot',
  companyDispute: 'company_dispute',
  privacyRequest: 'privacy_request',
  refreshToken: 'refresh_token',
} as const;
