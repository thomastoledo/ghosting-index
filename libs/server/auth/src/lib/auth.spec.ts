import { buildRecoveryCodes, isPrivilegedRole } from './auth.utils';

describe('auth utilities', () => {
  it('builds deterministic-length recovery codes', () => {
    const codes = buildRecoveryCodes(6);

    expect(codes).toHaveLength(6);
    expect(codes.every((code) => code.length >= 8)).toBe(true);
  });

  it('marks moderators and admins as privileged', () => {
    expect(isPrivilegedRole('MODERATOR')).toBe(true);
    expect(isPrivilegedRole('ADMIN')).toBe(true);
    expect(isPrivilegedRole('USER')).toBe(false);
  });
});
