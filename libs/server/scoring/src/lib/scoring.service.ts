import { Injectable } from '@nestjs/common';
import { ModerationStatus, Prisma, Submission } from '@prisma/client';
import { AppConfigService, PrismaService } from '@ghosting-index/server/core';
import { MethodologyConfigDto } from '@ghosting-index/shared/types';
import {
  DEFAULT_METHODOLOGY,
  ComputedSnapshot,
  scoreSubmissions,
  ScorableSubmission,
} from './methodology';

@Injectable()
export class ScoringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly appConfig: AppConfigService,
  ) {}

  getMethodology(): MethodologyConfigDto {
    return {
      ...DEFAULT_METHODOLOGY,
      rollingWindowDays: this.appConfig.scoringRollingWindowDays,
      minimumPublicSampleSize: this.appConfig.minPublicSampleSize,
    };
  }

  private toScorableSubmission(submission: Submission): ScorableSubmission {
    return {
      appliedAt: submission.appliedAt,
      firstResponseAt: submission.firstResponseAt,
      finalStatus: submission.finalStatus,
      salaryVisible: submission.salaryVisible,
      feedbackLevel: submission.feedbackLevel,
      stageCount: submission.stageCount,
      testDurationBucket: submission.testDurationBucket,
      meetingsRescheduledBucket: submission.meetingsRescheduledBucket,
      verificationWeight: Number(submission.verificationWeight),
    };
  }

  async recomputeCompanySnapshot(
    companyId: string,
  ): Promise<ComputedSnapshot & { snapshotId: string }> {
    const cutoff = new Date();
    cutoff.setUTCDate(
      cutoff.getUTCDate() - this.appConfig.scoringRollingWindowDays,
    );

    const submissions = await this.prisma.submission.findMany({
      where: {
        companyId,
        deletedAt: null,
        moderationStatus: ModerationStatus.ACCEPTED,
        publishedEligible: true,
        appliedAt: {
          gte: cutoff,
        },
      },
      orderBy: {
        appliedAt: 'desc',
      },
    });

    const computed = scoreSubmissions(
      submissions.map((submission) => this.toScorableSubmission(submission)),
      this.appConfig.minPublicSampleSize,
    );
    const snapshot = await this.prisma.companySnapshot.create({
      data: {
        companyId,
        methodologyVersion: DEFAULT_METHODOLOGY.version,
        rollingWindowDays: this.appConfig.scoringRollingWindowDays,
        sampleSize: computed.sampleSize,
        verifiedSampleSize: computed.verifiedSampleSize,
        confidenceLevel: computed.confidenceLevel,
        responseRate: new Prisma.Decimal(computed.responseRate),
        ghostingRate: new Prisma.Decimal(computed.ghostingRate),
        medianResponseDays: new Prisma.Decimal(computed.medianResponseDays),
        feedbackRate: new Prisma.Decimal(computed.feedbackRate),
        transparencyRate: new Prisma.Decimal(computed.transparencyRate),
        burdenScore: new Prisma.Decimal(computed.burdenScore),
        finalIndex: new Prisma.Decimal(computed.finalIndex),
        label: computed.label,
        isPublic: computed.isPublic,
      },
    });

    return {
      ...computed,
      snapshotId: snapshot.id,
    };
  }
}
