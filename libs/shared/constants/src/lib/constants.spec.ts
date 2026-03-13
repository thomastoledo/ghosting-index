import { AUTH_COOKIE_NAMES, EVIDENCE_LIMITS, PASSWORD_POLICY } from './constants';

describe('shared constants', () => {
  it('uses distinct cookie names', () => {
    const names = Object.values(AUTH_COOKIE_NAMES);

    expect(new Set(names).size).toBe(names.length);
  });

  it('keeps evidence uploads small by default', () => {
    expect(EVIDENCE_LIMITS.maxBytes).toBeLessThanOrEqual(5 * 1024 * 1024);
  });

  it('requires strong passwords', () => {
    expect(PASSWORD_POLICY.minLength).toBeGreaterThanOrEqual(12);
    expect(PASSWORD_POLICY.requireNumber).toBe(true);
    expect(PASSWORD_POLICY.requireSymbol).toBe(true);
  });
});
