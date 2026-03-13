import { scoreSubmissions } from './methodology';

describe('scoring methodology', () => {
  it('returns a public respectful score for good structured outcomes', () => {
    const result = scoreSubmissions(
      [
        {
          appliedAt: new Date('2026-01-01T00:00:00.000Z'),
          firstResponseAt: new Date('2026-01-03T00:00:00.000Z'),
          finalStatus: 'OFFER',
          salaryVisible: 'YES',
          feedbackLevel: 'DETAILED',
          stageCount: 3,
          testDurationBucket: 'UNDER_1_HOUR',
          meetingsRescheduledBucket: 'NONE',
          verificationWeight: 1,
        },
        {
          appliedAt: new Date('2026-01-05T00:00:00.000Z'),
          firstResponseAt: new Date('2026-01-08T00:00:00.000Z'),
          finalStatus: 'REJECTED',
          salaryVisible: 'PARTIAL',
          feedbackLevel: 'LIMITED',
          stageCount: 4,
          testDurationBucket: 'ONE_TO_THREE_HOURS',
          meetingsRescheduledBucket: 'ONCE',
          verificationWeight: 1,
        },
        {
          appliedAt: new Date('2026-01-10T00:00:00.000Z'),
          firstResponseAt: new Date('2026-01-11T00:00:00.000Z'),
          finalStatus: 'ACCEPTED',
          salaryVisible: 'YES',
          feedbackLevel: 'DETAILED',
          stageCount: 2,
          testDurationBucket: 'NONE',
          meetingsRescheduledBucket: 'NONE',
          verificationWeight: 1,
        },
        {
          appliedAt: new Date('2026-01-12T00:00:00.000Z'),
          firstResponseAt: new Date('2026-01-13T00:00:00.000Z'),
          finalStatus: 'REJECTED',
          salaryVisible: 'YES',
          feedbackLevel: 'GENERIC',
          stageCount: 3,
          testDurationBucket: 'NONE',
          meetingsRescheduledBucket: 'NONE',
          verificationWeight: 1,
        },
        {
          appliedAt: new Date('2026-01-18T00:00:00.000Z'),
          firstResponseAt: new Date('2026-01-20T00:00:00.000Z'),
          finalStatus: 'REJECTED',
          salaryVisible: 'YES',
          feedbackLevel: 'LIMITED',
          stageCount: 3,
          testDurationBucket: 'NONE',
          meetingsRescheduledBucket: 'NONE',
          verificationWeight: 1,
        },
      ],
      5,
    );

    expect(result.isPublic).toBe(true);
    expect(result.label).toBe('RESPECTFUL');
    expect(result.finalIndex).toBeGreaterThan(70);
  });

  it('stays private below the publication threshold', () => {
    const result = scoreSubmissions(
      [
        {
          appliedAt: new Date('2026-01-01T00:00:00.000Z'),
          firstResponseAt: null,
          finalStatus: 'NO_RESPONSE',
          salaryVisible: 'NO',
          feedbackLevel: 'NONE',
          stageCount: 5,
          testDurationBucket: 'OVER_8_HOURS',
          meetingsRescheduledBucket: 'THREE_OR_MORE',
          verificationWeight: 0.7,
        },
      ],
      5,
    );

    expect(result.isPublic).toBe(false);
    expect(result.sampleSize).toBe(1);
    expect(result.label).toBe('PROBLEMATIC');
  });
});
