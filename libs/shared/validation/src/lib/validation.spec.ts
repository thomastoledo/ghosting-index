import { isStrongPassword, validateInternalNote } from './validation';

describe('shared validation', () => {
  it('accepts strong passwords', () => {
    expect(isStrongPassword('Example123!Strong')).toBe(true);
    expect(isStrongPassword('weak')).toBe(false);
  });

  it('rejects notes with likely personal data', () => {
    expect(validateInternalNote('No direct contact details here')).toBe(true);
    expect(validateInternalNote('Call me on +33 6 12 34 56 78')).toBe(false);
  });
});
