import { computeRiskScore } from './submissions.service';

describe('submission heuristics', () => {
  it('raises risk when probable duplicates exist', () => {
    expect(computeRiskScore(0)).toBe(10);
    expect(computeRiskScore(2)).toBe(80);
  });
});
