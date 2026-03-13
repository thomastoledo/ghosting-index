import { HttpErrorResponse } from '@angular/common/http';
import { humanizeToken } from '@ghosting-index/shared/util';

export interface UiOption {
  value: string;
  label: string;
}

export const legalDocumentLinks = [
  { path: '/legal/legal-notice', label: 'Legal Notice' },
  { path: '/legal/terms', label: 'Terms of Use' },
  { path: '/legal/privacy-policy', label: 'Privacy Policy' },
  { path: '/legal/moderation-policy', label: 'Moderation Policy' },
  { path: '/methodology', label: 'Methodology' },
] as const;

export function toOptions(values: readonly string[]): UiOption[] {
  return values.map((value) => ({
    value,
    label: humanizeToken(value),
  }));
}

export function enumLabel(value: string | null | undefined): string {
  if (!value) {
    return 'Not available';
  }

  return humanizeToken(value);
}

export function extractErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const payload = error.error as
      | { message?: string | string[] }
      | string
      | undefined;

    if (typeof payload === 'string') {
      return payload;
    }

    if (Array.isArray(payload?.message)) {
      return payload.message.join(', ');
    }

    if (typeof payload?.message === 'string') {
      return payload.message;
    }

    return error.message || 'Request failed';
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Request failed';
}

export function normalizeOptionalDate(value: string): string | undefined {
  return value.trim() ? value : undefined;
}

export function prettyDate(value: string | null | undefined): string {
  if (!value) {
    return 'Not available';
  }

  return new Date(value).toLocaleDateString();
}
