import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AUTH_LIMITS, EVIDENCE_LIMITS } from '@ghosting-index/shared/constants';
import { EnvironmentConfig } from '@ghosting-index/shared/validation';

export function parseMimeList(value: string): string[] {
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

@Injectable()
export class AppConfigService {
  constructor(
    private readonly configService: ConfigService<EnvironmentConfig, true>,
  ) {}

  get nodeEnv(): EnvironmentConfig['NODE_ENV'] {
    return this.configService.get('NODE_ENV', { infer: true });
  }

  get port(): number {
    return this.configService.get('PORT', { infer: true });
  }

  get databaseUrl(): string {
    return this.configService.get('DATABASE_URL', { infer: true });
  }

  get appBaseUrl(): string {
    return this.configService.get('APP_BASE_URL', { infer: true });
  }

  get webBaseUrl(): string {
    return this.configService.get('WEB_BASE_URL', { infer: true });
  }

  get jwtAccessSecret(): string {
    return this.configService.get('JWT_ACCESS_SECRET', { infer: true });
  }

  get jwtRefreshSecret(): string {
    return this.configService.get('JWT_REFRESH_SECRET', { infer: true });
  }

  get encryptionKey(): string {
    return this.configService.get('ENCRYPTION_KEY', { infer: true });
  }

  get cookieSecure(): boolean {
    return this.configService.get('COOKIE_SECURE', { infer: true });
  }

  get minPublicSampleSize(): number {
    return this.configService.get('MIN_PUBLIC_SAMPLE_SIZE', { infer: true });
  }

  get scoringRollingWindowDays(): number {
    return this.configService.get('SCORING_ROLLING_WINDOW_DAYS', {
      infer: true,
    });
  }

  get evidenceUploadsEnabled(): boolean {
    return this.configService.get('EVIDENCE_UPLOADS_ENABLED', { infer: true });
  }

  get hideCompanyResponses(): boolean {
    return this.configService.get('HIDE_COMPANY_RESPONSES', { infer: true });
  }

  get kycPlaceholderEnabled(): boolean {
    return this.configService.get('KYC_PLACEHOLDER_ENABLED', { infer: true });
  }

  get evidenceMaxBytes(): number {
    return (
      this.configService.get('EVIDENCE_MAX_BYTES', { infer: true }) ??
      EVIDENCE_LIMITS.maxBytes
    );
  }

  get evidenceAllowedMimeTypes(): string[] {
    return parseMimeList(
      this.configService.get('EVIDENCE_ALLOWED_MIME_TYPES', { infer: true }),
    );
  }

  get mailFrom(): string {
    return this.configService.get('MAIL_FROM', { infer: true });
  }

  get mailDevInboxUrl(): string {
    return this.configService.get('MAIL_DEV_INBOX_URL', { infer: true });
  }

  get mfaIssuer(): string {
    return this.configService.get('MFA_ISSUER', { infer: true });
  }

  get uploadsDir(): string {
    return this.configService.get('UPLOADS_DIR', { infer: true });
  }

  get accessTokenTtlSeconds(): number {
    return AUTH_LIMITS.accessTokenTtlSeconds;
  }

  get refreshTokenTtlDays(): number {
    return AUTH_LIMITS.refreshTokenTtlDays;
  }

  get emailVerificationTtlHours(): number {
    return AUTH_LIMITS.emailVerificationTtlHours;
  }

  get passwordResetTtlMinutes(): number {
    return AUTH_LIMITS.passwordResetTtlMinutes;
  }

  get maxFailedLoginAttempts(): number {
    return AUTH_LIMITS.maxFailedLoginAttempts;
  }

  get lockoutMinutes(): number {
    return AUTH_LIMITS.lockoutMinutes;
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get isTest(): boolean {
    return this.nodeEnv === 'test';
  }
}
