import 'dotenv/config';

process.env.NODE_ENV ??= 'test';
process.env.PORT ??= '3000';
process.env.DATABASE_URL ??=
  'postgresql://ghosting_index:ghosting_index@localhost:5432/ghosting_index?schema=public';
process.env.APP_BASE_URL ??= 'http://localhost:3000';
process.env.WEB_BASE_URL ??= 'http://localhost:4200';
process.env.JWT_ACCESS_SECRET ??=
  'test-access-secret-test-access-secret-123456';
process.env.JWT_REFRESH_SECRET ??=
  'test-refresh-secret-test-refresh-secret-1234';
process.env.ENCRYPTION_KEY ??=
  'test-encryption-key-test-encryption-key-1234';
process.env.COOKIE_SECURE ??= 'false';
process.env.MIN_PUBLIC_SAMPLE_SIZE ??= '5';
process.env.SCORING_ROLLING_WINDOW_DAYS ??= '365';
process.env.EVIDENCE_UPLOADS_ENABLED ??= 'true';
process.env.HIDE_COMPANY_RESPONSES ??= 'false';
process.env.KYC_PLACEHOLDER_ENABLED ??= 'false';
process.env.EVIDENCE_MAX_BYTES ??= '5242880';
process.env.EVIDENCE_ALLOWED_MIME_TYPES ??=
  'application/pdf,image/png,image/jpeg';
process.env.MAIL_FROM ??= 'noreply@ghosting-index.local';
process.env.MAIL_DEV_INBOX_URL ??= 'http://localhost:8025';
process.env.MFA_ISSUER ??= 'Ghosting Index';
process.env.UPLOADS_DIR ??= 'var/evidence-test';
