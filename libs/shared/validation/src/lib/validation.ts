import { PASSWORD_POLICY } from '@ghosting-index/shared/constants';
import { containsLikelyPersonalData } from '@ghosting-index/shared/util';
import { z } from 'zod';

const passwordPattern =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{12,}$/;

export function isStrongPassword(password: string): boolean {
  return passwordPattern.test(password);
}

export function validateInternalNote(input: string | null | undefined): boolean {
  if (!input) {
    return true;
  }

  return input.length <= 500 && !containsLikelyPersonalData(input);
}

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  APP_BASE_URL: z.string().url(),
  WEB_BASE_URL: z.string().url(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ENCRYPTION_KEY: z.string().min(32),
  COOKIE_SECURE: z.coerce.boolean().default(false),
  MIN_PUBLIC_SAMPLE_SIZE: z.coerce.number().int().min(1).default(5),
  SCORING_ROLLING_WINDOW_DAYS: z.coerce.number().int().min(30).default(365),
  EVIDENCE_UPLOADS_ENABLED: z.coerce.boolean().default(true),
  HIDE_COMPANY_RESPONSES: z.coerce.boolean().default(false),
  KYC_PLACEHOLDER_ENABLED: z.coerce.boolean().default(false),
  EVIDENCE_MAX_BYTES: z.coerce.number().int().positive().default(5 * 1024 * 1024),
  EVIDENCE_ALLOWED_MIME_TYPES: z
    .string()
    .default('application/pdf,image/png,image/jpeg'),
  MAIL_FROM: z.string().email().default('noreply@ghosting-index.local'),
  MAIL_DEV_INBOX_URL: z.string().url().default('http://localhost:8025'),
  MFA_ISSUER: z.string().default('Ghosting Index'),
  UPLOADS_DIR: z.string().default('var/evidence'),
});

export type EnvironmentConfig = z.infer<typeof envSchema>;

export const passwordPolicyDescription = `At least ${PASSWORD_POLICY.minLength} characters, with upper-case, lower-case, number, and symbol.`;
