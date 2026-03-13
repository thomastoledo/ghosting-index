import { randomBytes } from 'node:crypto';
import { UserRole } from '@prisma/client';

export function buildRecoveryCodes(count = 8): string[] {
  return Array.from({ length: count }, () =>
    randomBytes(5).toString('hex').toUpperCase(),
  );
}

export function isPrivilegedRole(role: UserRole): boolean {
  return role === UserRole.ADMIN || role === UserRole.MODERATOR;
}
