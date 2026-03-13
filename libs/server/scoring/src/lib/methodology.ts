import { CompanySnapshot, SubmissionFinalStatus, TestDurationBucket } from '@prisma/client';
import { METHODOLOGY_DISCLAIMER } from '@ghosting-index/shared/constants';
import type {
  CompanySnapshotDto,
  ConfidenceLevel,
  MethodologyConfigDto,
  SnapshotLabel,
} from '@ghosting-index/shared/types';
import { clamp, daysBetween, median, roundTo } from '@ghosting-index/shared/util';

export const DEFAULT_METHODOLOGY: MethodologyConfigDto = {
  version: '2026.03.v1',
  rollingWindowDays: 365,
  minimumPublicSampleSize: 5,
  confidenceThresholds: {
    LOW: 0,
    MEDIUM: 10,
    HIGH: 25,
  },
  weights: {
    responseRate: 0.22,
    ghostingRate: 0.24,
    responseTime: 0.14,
    feedbackRate: 0.14,
    transparencyRate: 0.14,
    burdenScore: 0.12,
  },
  disclaimers: [
    METHODOLOGY_DISCLAIMER,
    'Only moderated, not-deleted submissions inside the rolling window are eligible.',
    'Snapshots are hidden when the minimum validated sample threshold is not met.',
  ],
};

export interface ScorableSubmission {
  appliedAt: Date;
  firstResponseAt: Date | null;
  finalStatus: SubmissionFinalStatus;
  salaryVisible: 'YES' | 'NO' | 'PARTIAL' | 'UNKNOWN';
  feedbackLevel: 'NONE' | 'GENERIC' | 'LIMITED' | 'DETAILED';
  stageCount: number;
  testDurationBucket: TestDurationBucket;
  meetingsRescheduledBucket:
    | 'NONE'
    | 'ONCE'
    | 'TWICE'
    | 'THREE_OR_MORE'
    | 'UNKNOWN';
  verificationWeight: number;
}

export interface ComputedSnapshot {
  sampleSize: number;
  verifiedSampleSize: number;
  confidenceLevel: ConfidenceLevel;
  responseRate: number;
  ghostingRate: number;
  medianResponseDays: number;
  feedbackRate: number;
  transparencyRate: number;
  burdenScore: number;
  finalIndex: number;
  label: SnapshotLabel;
  isPublic: boolean;
}

type CompanySnapshotLike = Pick<
  CompanySnapshot,
  | 'methodologyVersion'
  | 'computedAt'
  | 'sampleSize'
  | 'verifiedSampleSize'
  | 'confidenceLevel'
  | 'responseRate'
  | 'ghostingRate'
  | 'medianResponseDays'
  | 'feedbackRate'
  | 'transparencyRate'
  | 'burdenScore'
  | 'finalIndex'
  | 'label'
  | 'isPublic'
>;

function scoreResponseTime(medianResponseDays: number): number {
  return roundTo(100 - clamp((medianResponseDays / 30) * 100, 0, 100));
}

function burdenFromTestDuration(bucket: TestDurationBucket): number {
  switch (bucket) {
    case 'NONE':
      return 0;
    case 'UNDER_1_HOUR':
      return 15;
    case 'ONE_TO_THREE_HOURS':
      return 35;
    case 'FOUR_TO_EIGHT_HOURS':
      return 60;
    case 'OVER_8_HOURS':
      return 85;
    case 'UNKNOWN':
    default:
      return 25;
  }
}

function burdenFromReschedules(
  bucket: ScorableSubmission['meetingsRescheduledBucket'],
): number {
  switch (bucket) {
    case 'NONE':
      return 0;
    case 'ONCE':
      return 20;
    case 'TWICE':
      return 45;
    case 'THREE_OR_MORE':
      return 75;
    case 'UNKNOWN':
    default:
      return 15;
  }
}

function classifyLabel(finalIndex: number): SnapshotLabel {
  if (finalIndex >= 80) {
    return 'RESPECTFUL';
  }

  if (finalIndex >= 65) {
    return 'CORRECT';
  }

  if (finalIndex >= 45) {
    return 'OPAQUE';
  }

  return 'PROBLEMATIC';
}

function classifyConfidence(verifiedSampleSize: number): ConfidenceLevel {
  if (verifiedSampleSize >= DEFAULT_METHODOLOGY.confidenceThresholds.HIGH) {
    return 'HIGH';
  }

  if (verifiedSampleSize >= DEFAULT_METHODOLOGY.confidenceThresholds.MEDIUM) {
    return 'MEDIUM';
  }

  return 'LOW';
}

export function scoreSubmissions(
  submissions: ScorableSubmission[],
  minimumPublicSampleSize: number,
): ComputedSnapshot {
  const sampleSize = submissions.length;
  const verifiedSampleSize = Math.round(
    submissions.reduce(
      (sum, submission) => sum + (submission.verificationWeight || 0),
      0,
    ),
  );
  const responded = submissions.filter((submission) => submission.firstResponseAt);
  const responseDurations = responded.map((submission) =>
    daysBetween(submission.appliedAt, submission.firstResponseAt as Date),
  );
  const ghosted = submissions.filter(
    (submission) => submission.finalStatus === 'NO_RESPONSE',
  );
  const feedbackProvided = submissions.filter(
    (submission) => submission.feedbackLevel !== 'NONE',
  );
  const transparencyUnits: number[] = submissions.map((submission) => {
    if (submission.salaryVisible === 'YES') {
      return 1;
    }

    if (submission.salaryVisible === 'PARTIAL') {
      return 0.5;
    }

    return 0;
  });
  const burdenValues = submissions.map((submission) => {
    const stageBurden = clamp(((submission.stageCount - 2) / 6) * 100, 0, 100);
    const testBurden = burdenFromTestDuration(submission.testDurationBucket);
    const rescheduleBurden = burdenFromReschedules(
      submission.meetingsRescheduledBucket,
    );

    return roundTo((stageBurden + testBurden + rescheduleBurden) / 3);
  });

  const responseRate = sampleSize === 0 ? 0 : roundTo((responded.length / sampleSize) * 100);
  const ghostingRate = sampleSize === 0 ? 0 : roundTo((ghosted.length / sampleSize) * 100);
  const medianResponseDays = roundTo(median(responseDurations));
  const feedbackRate =
    sampleSize === 0 ? 0 : roundTo((feedbackProvided.length / sampleSize) * 100);
  const transparencyRate =
    sampleSize === 0
      ? 0
      : roundTo(
          (transparencyUnits.reduce((sum, unit) => sum + unit, 0) / sampleSize) *
            100,
        );
  const burdenScore = roundTo(median(burdenValues));

  const weightedScore =
    responseRate * DEFAULT_METHODOLOGY.weights.responseRate +
    (100 - ghostingRate) * DEFAULT_METHODOLOGY.weights.ghostingRate +
    scoreResponseTime(medianResponseDays) *
      DEFAULT_METHODOLOGY.weights.responseTime +
    feedbackRate * DEFAULT_METHODOLOGY.weights.feedbackRate +
    transparencyRate * DEFAULT_METHODOLOGY.weights.transparencyRate +
    (100 - burdenScore) * DEFAULT_METHODOLOGY.weights.burdenScore;
  const finalIndex = roundTo(clamp(weightedScore, 0, 100));

  return {
    sampleSize,
    verifiedSampleSize,
    confidenceLevel: classifyConfidence(verifiedSampleSize),
    responseRate,
    ghostingRate,
    medianResponseDays,
    feedbackRate,
    transparencyRate,
    burdenScore,
    finalIndex,
    label: classifyLabel(finalIndex),
    isPublic: sampleSize >= minimumPublicSampleSize,
  };
}

export function snapshotToPlainValues(snapshot: CompanySnapshotLike): CompanySnapshotDto {
  return {
    methodologyVersion: snapshot.methodologyVersion,
    computedAt: snapshot.computedAt.toISOString(),
    sampleSize: snapshot.sampleSize,
    verifiedSampleSize: snapshot.verifiedSampleSize,
    confidenceLevel: snapshot.confidenceLevel,
    responseRate: Number(snapshot.responseRate),
    ghostingRate: Number(snapshot.ghostingRate),
    medianResponseDays: Number(snapshot.medianResponseDays),
    feedbackRate: Number(snapshot.feedbackRate),
    transparencyRate: Number(snapshot.transparencyRate),
    burdenScore: Number(snapshot.burdenScore),
    finalIndex: Number(snapshot.finalIndex),
    label: snapshot.label,
    isPublic: snapshot.isPublic,
  };
}
