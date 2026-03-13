import { PAGINATION_DEFAULTS } from '@ghosting-index/shared/constants';

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  meta: PaginationMeta;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;

  return Math.round(value * factor) / factor;
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function humanizeToken(token: string): string {
  return token
    .toLowerCase()
    .split(/[_-]/g)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function daysBetween(start: Date | string, end: Date | string): number {
  const startDate = new Date(start);
  const endDate = new Date(end);

  return (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
}

export function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }

  return sorted[middle];
}

export function paginate<T>(
  items: T[],
  total: number,
  params: PaginationParams,
): PaginatedResult<T> {
  const page = Math.max(1, params.page ?? PAGINATION_DEFAULTS.page);
  const pageSize = clamp(
    params.pageSize ?? PAGINATION_DEFAULTS.pageSize,
    1,
    PAGINATION_DEFAULTS.maxPageSize,
  );

  return {
    items,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export function containsLikelyPersonalData(input: string): boolean {
  const patterns = [
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    /\b(?:\+?\d[\d\s().-]{7,}\d)\b/,
    /\bhttps?:\/\/\S+\b/i,
    /\b(?:linkedin\.com|facebook\.com|instagram\.com)\b/i,
  ];

  return patterns.some((pattern) => pattern.test(input));
}

export function truncate(input: string, limit: number): string {
  return input.length > limit ? `${input.slice(0, limit - 1)}…` : input;
}
