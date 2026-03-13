import {
  MODERATION_STATUSES,
  SNAPSHOT_LABELS,
  USER_ROLES,
} from './types';

describe('shared types', () => {
  it('exposes user roles for RBAC', () => {
    expect(USER_ROLES).toContain('ADMIN');
    expect(USER_ROLES).toContain('MODERATOR');
  });

  it('keeps moderation statuses explicit', () => {
    expect(MODERATION_STATUSES).toEqual([
      'PENDING',
      'ACCEPTED',
      'REJECTED',
      'ESCALATED',
      'NEEDS_MORE_INFO',
    ]);
  });

  it('defines public snapshot labels', () => {
    expect(SNAPSHOT_LABELS).toContain('PROBLEMATIC');
    expect(SNAPSHOT_LABELS).toContain('RESPECTFUL');
  });
});
