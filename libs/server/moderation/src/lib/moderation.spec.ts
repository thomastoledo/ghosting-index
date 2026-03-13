import { deriveVerificationWeight } from './moderation.service';

describe('moderation helpers', () => {
  it('prefers higher verification weights when evidence exists', () => {
    expect(deriveVerificationWeight(true)).toBe(1);
    expect(deriveVerificationWeight(false)).toBe(0.7);
  });
});
