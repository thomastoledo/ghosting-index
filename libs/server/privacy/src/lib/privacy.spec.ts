import { canResolveDeletion } from './privacy.service';

describe('privacy service helpers', () => {
  it('requires completion status before deletion resolution', () => {
    expect(canResolveDeletion('COMPLETED')).toBe(true);
    expect(canResolveDeletion('OPEN')).toBe(false);
  });
});
