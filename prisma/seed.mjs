import 'dotenv/config';

import argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  CompanyDisputeCategory,
  CompanyDisputeStatus,
  CompanyRepresentativeVerificationMethod,
  CompanyRepresentativeVerificationStatus,
  CompanyResponseStatus,
  ConfidenceLevel,
  ContractType,
  ApplicationKind,
  ApplicationSource,
  EvidenceStatus,
  FeedbackLevel,
  LegalEscalationState,
  MeetingsRescheduledBucket,
  ModerationReasonCode,
  ModerationStatus,
  PrismaClient,
  PrivacyRequestStatus,
  PrivacyRequestType,
  SalaryVisible,
  SnapshotLabel,
  SubmissionFinalStatus,
  TestDurationBucket,
  TestType,
  TriState,
  UserRole,
  UserStatus,
} from '@prisma/client';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';

const databaseUrl = process.env.DATABASE_URL;
const encryptionKey = process.env.ENCRYPTION_KEY;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required for seeding');
}

if (!encryptionKey) {
  throw new Error('ENCRYPTION_KEY is required for seeding');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

function encryptionMaterial(secret) {
  return createHash('sha256').update(secret, 'utf8').digest();
}

function encrypt(value) {
  const key = encryptionMaterial(encryptionKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

function submissionSeedDates(dayOffset) {
  const appliedAt = new Date(Date.UTC(2026, 0, 1 + dayOffset));
  const firstResponseAt = new Date(Date.UTC(2026, 0, 3 + dayOffset));
  const lastInteractionAt = new Date(Date.UTC(2026, 0, 6 + dayOffset));

  return {
    appliedAt,
    firstResponseAt,
    lastInteractionAt,
  };
}

async function upsertUser({ email, role, mfaEnabled = false }) {
  const passwordHash = await argon2.hash('ChangeMe123!A', {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role,
      status: UserStatus.ACTIVE,
      mfaEnabled,
      emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
      deletedAt: null,
    },
    create: {
      email,
      passwordHash,
      role,
      status: UserStatus.ACTIVE,
      mfaEnabled,
      emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
    },
  });

  if (mfaEnabled) {
    const secret = 'JBSWY3DPEHPK3PXP';
    await prisma.userMfa.upsert({
      where: { userId: user.id },
      update: {
        secretEncrypted: encrypt(secret),
        recoveryCodesEncrypted: encrypt(
          JSON.stringify([
            'dev-admin-1',
            'dev-admin-2',
            'dev-admin-3',
            'dev-admin-4',
          ]),
        ),
      },
      create: {
        userId: user.id,
        secretEncrypted: encrypt(secret),
        recoveryCodesEncrypted: encrypt(
          JSON.stringify([
            'dev-admin-1',
            'dev-admin-2',
            'dev-admin-3',
            'dev-admin-4',
          ]),
        ),
      },
    });
  }

  return user;
}

async function main() {
  const [user, moderator, admin, representative] = await Promise.all([
    upsertUser({ email: 'user@example.com', role: UserRole.USER }),
    upsertUser({
      email: 'moderator@example.com',
      role: UserRole.MODERATOR,
      mfaEnabled: true,
    }),
    upsertUser({
      email: 'admin@example.com',
      role: UserRole.ADMIN,
      mfaEnabled: true,
    }),
    upsertUser({
      email: 'company@example.com',
      role: UserRole.COMPANY_REPRESENTATIVE,
    }),
  ]);

  const acme = await prisma.company.upsert({
    where: { slug: 'acme-labs' },
    update: {
      name: 'Acme Labs',
      website: 'https://acme.example',
      domain: 'acme.example',
      countryCode: 'FR',
      isClaimed: true,
      deletedAt: null,
    },
    create: {
      name: 'Acme Labs',
      slug: 'acme-labs',
      website: 'https://acme.example',
      domain: 'acme.example',
      countryCode: 'FR',
      isClaimed: true,
    },
  });

  const northstar = await prisma.company.upsert({
    where: { slug: 'northstar-systems' },
    update: {
      name: 'Northstar Systems',
      website: 'https://northstar.example',
      domain: 'northstar.example',
      countryCode: 'DE',
      deletedAt: null,
    },
    create: {
      name: 'Northstar Systems',
      slug: 'northstar-systems',
      website: 'https://northstar.example',
      domain: 'northstar.example',
      countryCode: 'DE',
    },
  });

  await prisma.companyRepresentative.upsert({
    where: {
      companyId_userId: {
        companyId: acme.id,
        userId: representative.id,
      },
    },
    update: {
      verificationMethod: CompanyRepresentativeVerificationMethod.ADMIN_APPROVED,
      verificationStatus: CompanyRepresentativeVerificationStatus.VERIFIED,
      verifiedAt: new Date('2026-01-02T00:00:00.000Z'),
    },
    create: {
      companyId: acme.id,
      userId: representative.id,
      verificationMethod: CompanyRepresentativeVerificationMethod.ADMIN_APPROVED,
      verificationStatus: CompanyRepresentativeVerificationStatus.VERIFIED,
      verifiedAt: new Date('2026-01-02T00:00:00.000Z'),
    },
  });

  await prisma.companyResponse.upsert({
    where: {
      id: '1c8221aa-b8d4-4471-97c1-97f6cb6cd001',
    },
    update: {
      companyId: acme.id,
      authorUserId: representative.id,
      status: CompanyResponseStatus.PUBLISHED,
      body: 'We monitor response times internally and invite structured dispute handling if any aggregate looks inaccurate.',
    },
    create: {
      id: '1c8221aa-b8d4-4471-97c1-97f6cb6cd001',
      companyId: acme.id,
      authorUserId: representative.id,
      status: CompanyResponseStatus.PUBLISHED,
      body: 'We monitor response times internally and invite structured dispute handling if any aggregate looks inaccurate.',
    },
  });

  await prisma.submission.deleteMany({
    where: {
      companyId: {
        in: [acme.id, northstar.id],
      },
    },
  });
  await prisma.companyDispute.deleteMany({
    where: {
      companyId: {
        in: [acme.id, northstar.id],
      },
    },
  });
  await prisma.privacyRequest.deleteMany({
    where: {
      userId: user.id,
    },
  });
  await prisma.auditLog.deleteMany({
    where: {
      actionType: {
        in: ['seed.user_ready', 'seed.snapshot_ready'],
      },
    },
  });

  const acceptedSubmissionIds = [];

  for (const offset of [0, 8, 15, 22, 30]) {
    const dates = submissionSeedDates(offset);
    const submission = await prisma.submission.create({
      data: {
        userId: user.id,
        companyId: acme.id,
        countryCode: 'FR',
        city: 'Paris',
        jobTitle: 'Software Engineer',
        contractType: ContractType.PERMANENT,
        applicationSource: ApplicationSource.COMPANY_SITE,
        applicationKind: ApplicationKind.DIRECT_APPLICATION,
        appliedAt: dates.appliedAt,
        firstResponseAt: dates.firstResponseAt,
        lastInteractionAt: dates.lastInteractionAt,
        finalStatus: offset === 30 ? SubmissionFinalStatus.OFFER : SubmissionFinalStatus.REJECTED,
        salaryVisible: SalaryVisible.YES,
        stageCount: 3,
        testType: TestType.NONE,
        testDurationBucket: TestDurationBucket.NONE,
        testCompensated: TriState.UNKNOWN,
        feedbackLevel: FeedbackLevel.LIMITED,
        announcedDelayRespected: TriState.YES,
        meetingsRescheduledBucket: MeetingsRescheduledBucket.NONE,
        internalNote: 'Seeded moderated sample',
        evidenceStatus: EvidenceStatus.NONE,
        moderationStatus: ModerationStatus.ACCEPTED,
        legalEscalationState: LegalEscalationState.NONE,
        verificationWeight: 1,
        riskScore: 10,
        publishedEligible: true,
      },
    });

    acceptedSubmissionIds.push(submission.id);

    await prisma.moderationReview.create({
      data: {
        submissionId: submission.id,
        moderatorId: moderator.id,
        decision: 'ACCEPT',
        reasonCode: ModerationReasonCode.STRUCTURED_EVIDENCE_ACCEPTED,
        internalComment: 'Seeded acceptance for local snapshot demonstration.',
      },
    });
  }

  await prisma.submission.create({
    data: {
      userId: user.id,
      companyId: northstar.id,
      countryCode: 'DE',
      city: 'Berlin',
      jobTitle: 'Product Analyst',
      contractType: ContractType.PERMANENT,
      applicationSource: ApplicationSource.JOB_BOARD,
      applicationKind: ApplicationKind.DIRECT_APPLICATION,
      appliedAt: new Date('2026-02-01T00:00:00.000Z'),
      finalStatus: SubmissionFinalStatus.NO_RESPONSE,
      salaryVisible: SalaryVisible.NO,
      stageCount: 4,
      testType: TestType.TAKE_HOME,
      testDurationBucket: TestDurationBucket.FOUR_TO_EIGHT_HOURS,
      testCompensated: TriState.NO,
      feedbackLevel: FeedbackLevel.NONE,
      announcedDelayRespected: TriState.NO,
      meetingsRescheduledBucket: MeetingsRescheduledBucket.ONCE,
      internalNote: 'Seeded pending moderation example',
      evidenceStatus: EvidenceStatus.REQUESTED,
      moderationStatus: ModerationStatus.PENDING,
      legalEscalationState: LegalEscalationState.NONE,
      verificationWeight: 0,
      riskScore: 25,
      publishedEligible: false,
    },
  });

  await prisma.companySnapshot.deleteMany({
    where: {
      companyId: {
        in: [acme.id, northstar.id],
      },
    },
  });

  const acmeSnapshot = await prisma.companySnapshot.create({
    data: {
      companyId: acme.id,
      methodologyVersion: '2026.03.v1',
      rollingWindowDays: 365,
      sampleSize: 5,
      verifiedSampleSize: 5,
      confidenceLevel: ConfidenceLevel.LOW,
      responseRate: 100,
      ghostingRate: 0,
      medianResponseDays: 2,
      feedbackRate: 100,
      transparencyRate: 100,
      burdenScore: 16,
      finalIndex: 90,
      label: SnapshotLabel.RESPECTFUL,
      isPublic: true,
    },
  });

  await prisma.companyDispute.create({
    data: {
      companyId: acme.id,
      snapshotId: acmeSnapshot.id,
      raisedByUserId: representative.id,
      category: CompanyDisputeCategory.METHODOLOGY,
      description: 'Seeded internal dispute for workflow demonstration.',
      status: CompanyDisputeStatus.OPEN,
    },
  });

  await prisma.privacyRequest.create({
    data: {
      userId: user.id,
      type: PrivacyRequestType.EXPORT,
      status: PrivacyRequestStatus.OPEN,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        actorUserId: user.id,
        actorRole: UserRole.USER,
        actionType: 'seed.user_ready',
        entityType: 'user',
        entityId: user.id,
        metadataJson: { email: user.email },
      },
      {
        actorUserId: admin.id,
        actorRole: UserRole.ADMIN,
        actionType: 'seed.snapshot_ready',
        entityType: 'company_snapshot',
        entityId: acmeSnapshot.id,
        metadataJson: { companyId: acme.id, acceptedSubmissionIds },
      },
    ],
  });

  console.log('Seed complete');
  console.log('User: user@example.com / ChangeMe123!A');
  console.log('Moderator: moderator@example.com / ChangeMe123!A / TOTP secret JBSWY3DPEHPK3PXP');
  console.log('Admin: admin@example.com / ChangeMe123!A / TOTP secret JBSWY3DPEHPK3PXP');
  console.log(`Representative: company@example.com / ChangeMe123!A`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
