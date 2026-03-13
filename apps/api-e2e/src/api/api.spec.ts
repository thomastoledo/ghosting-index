import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import * as otp from 'otplib';
import * as argon2 from 'argon2';
import { UserRole, UserStatus } from '@prisma/client';
import { API_PREFIX } from '@ghosting-index/shared/constants';
import { AppModule } from '@ghosting-index/api-app';
import {
  AppConfigService,
  GlobalExceptionFilter,
  MailMessage,
  MailService,
  PrismaService,
} from '@ghosting-index/server/core';

class FakeMailService {
  readonly messages: MailMessage[] = [];

  reset(): void {
    this.messages.length = 0;
  }

  async send(message: MailMessage): Promise<void> {
    this.messages.push(message);
  }

  async sendVerificationEmail(email: string, token: string): Promise<void> {
    await this.send({
      to: email,
      subject: 'verify',
      text: `Open http://localhost:4200/auth/verify-email?token=${token}`,
    });
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    await this.send({
      to: email,
      subject: 'reset',
      text: `Open http://localhost:4200/auth/reset-password?token=${token}`,
    });
  }
}

const privilegedMfaSecret = 'JBSWY3DPEHPK3PXP';

function extractToken(messages: MailMessage[], segment: 'verify-email' | 'reset-password'): string {
  const message = [...messages]
    .reverse()
    .find((entry) => entry.text.includes(`/auth/${segment}?token=`));

  if (!message) {
    throw new Error(`No mail message found for ${segment}`);
  }

  const match = message.text.match(/token=([A-Za-z0-9_-]+)/);

  if (!match?.[1]) {
    throw new Error(`No token found in ${segment} message`);
  }

  return match[1];
}

function encrypt(value: string, secret: string): string {
  const { createCipheriv, createHash, randomBytes } = require('node:crypto') as typeof import('node:crypto');
  const key = createHash('sha256').update(secret, 'utf8').digest();
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

async function clearDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.abuseSignal.deleteMany(),
    prisma.privacyRequest.deleteMany(),
    prisma.companyDispute.deleteMany(),
    prisma.companyResponse.deleteMany(),
    prisma.moderationReview.deleteMany(),
    prisma.submissionEvidence.deleteMany(),
    prisma.companySnapshot.deleteMany(),
    prisma.submission.deleteMany(),
    prisma.companyRepresentative.deleteMany(),
    prisma.userMfa.deleteMany(),
    prisma.userToken.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.company.deleteMany(),
    prisma.user.deleteMany(),
  ]);
}

describe('Ghosting Index API', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let fakeMailService: FakeMailService;
  let appConfig: AppConfigService;
  let companyId: string;

  beforeAll(async () => {
    fakeMailService = new FakeMailService();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(MailService)
      .useValue(fakeMailService)
      .compile();

    app = moduleRef.createNestApplication();
    prisma = app.get(PrismaService);
    appConfig = app.get(AppConfigService);

    app.use(cookieParser());
    app.use(helmet());
    app.setGlobalPrefix(API_PREFIX);
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        validationError: { target: false },
      }),
    );
    app.useGlobalFilters(app.get(GlobalExceptionFilter));

    await app.init();
  });

  beforeEach(async () => {
    fakeMailService.reset();
    await clearDatabase(prisma);

    const company = await prisma.company.create({
      data: {
        name: 'Acme Labs',
        slug: 'acme-labs',
        website: 'https://acme.example',
        domain: 'acme.example',
        countryCode: 'FR',
      },
    });
    companyId = company.id;

    await seedPrivilegedUser(prisma, appConfig.encryptionKey, {
      email: 'moderator@example.com',
      role: UserRole.MODERATOR,
    });
    await seedPrivilegedUser(prisma, appConfig.encryptionKey, {
      email: 'admin@example.com',
      role: UserRole.ADMIN,
    });
  });

  afterAll(async () => {
    await clearDatabase(prisma);
    await app.close();
  });

  it('handles registration, verification, submission, moderation, auditing, and public privacy constraints', async () => {
    const email = 'user@example.com';
    const password = 'ChangeMe123!A';

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password })
      .expect(201);

    const verifyToken = extractToken(fakeMailService.messages, 'verify-email');

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token: verifyToken })
      .expect(201);

    const userLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password })
      .expect(201);

    const userCookies = userLogin.headers['set-cookie'];
    const userCsrf = userLogin.body.csrfToken as string;

    expect(userLogin.body.user.emailVerifiedAt).toBeTruthy();

    const submissionResponse = await request(app.getHttpServer())
      .post('/api/v1/submissions')
      .set('Cookie', userCookies)
      .set('x-csrf-token', userCsrf)
      .send({
        companyId,
        countryCode: 'FR',
        city: 'Paris',
        jobTitle: 'Software Engineer',
        contractType: 'PERMANENT',
        applicationSource: 'COMPANY_SITE',
        applicationKind: 'DIRECT_APPLICATION',
        appliedAt: '2026-01-10',
        firstResponseAt: '2026-01-12',
        lastInteractionAt: '2026-01-15',
        finalStatus: 'REJECTED',
        salaryVisible: 'YES',
        stageCount: 3,
        testType: 'NONE',
        testDurationBucket: 'NONE',
        testCompensated: 'UNKNOWN',
        feedbackLevel: 'LIMITED',
        announcedDelayRespected: 'YES',
        meetingsRescheduledBucket: 'NONE',
        internalNote: 'Structured data only.',
      })
      .expect(201);

    expect(submissionResponse.body.status).toBe('PENDING');

    await request(app.getHttpServer())
      .get('/api/v1/audit')
      .set('Cookie', userCookies)
      .expect(403);

    const moderatorLogin = await loginPrivilegedUser(app, 'moderator@example.com');

    const queueResponse = await request(app.getHttpServer())
      .get('/api/v1/moderation/queue')
      .set('Cookie', moderatorLogin.cookies)
      .expect(200);

    expect(queueResponse.body.items).toHaveLength(1);

    await request(app.getHttpServer())
      .post(`/api/v1/moderation/submissions/${submissionResponse.body.id}/reviews`)
      .set('Cookie', moderatorLogin.cookies)
      .set('x-csrf-token', moderatorLogin.csrfToken)
      .send({
        decision: 'ACCEPT',
        reasonCode: 'STRUCTURED_EVIDENCE_ACCEPTED',
        internalComment: 'Evidence not required for this structured seed.',
      })
      .expect(201);

    await request(app.getHttpServer())
      .get(`/api/v1/submissions/${submissionResponse.body.id}/evidence/fake-evidence-id`)
      .set('Cookie', userCookies)
      .expect(403);

    const publicProfile = await request(app.getHttpServer())
      .get('/api/v1/companies/acme-labs')
      .expect(200);

    expect(publicProfile.body.insufficientData).toBe(true);
    expect(publicProfile.body.snapshot).toBeNull();
    expect(JSON.stringify(publicProfile.body)).not.toContain(email);
    expect(JSON.stringify(publicProfile.body)).not.toContain('internalNote');

    const adminLogin = await loginPrivilegedUser(app, 'admin@example.com');

    const auditResponse = await request(app.getHttpServer())
      .get('/api/v1/audit')
      .set('Cookie', adminLogin.cookies)
      .expect(200);

    const actions = auditResponse.body.items.map((item: { actionType: string }) => item.actionType);

    expect(actions).toContain('submission.created');
    expect(actions).toContain('moderation.reviewed');
  });

  it('supports password reset without exposing raw reset state publicly', async () => {
    const email = 'reset-user@example.com';
    const initialPassword = 'ChangeMe123!A';
    const nextPassword = 'EvenSafer123!B';

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ email, password: initialPassword })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/auth/verify-email')
      .send({ token: extractToken(fakeMailService.messages, 'verify-email') })
      .expect(201);

    fakeMailService.reset();

    await request(app.getHttpServer())
      .post('/api/v1/auth/request-password-reset')
      .send({ email })
      .expect(201);

    const resetToken = extractToken(fakeMailService.messages, 'reset-password');

    await request(app.getHttpServer())
      .post('/api/v1/auth/reset-password')
      .send({ token: resetToken, newPassword: nextPassword })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: initialPassword })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: nextPassword })
      .expect(201);
  });

  it('publishes a snapshot only after the validated sample threshold is met', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'snapshot-user@example.com',
        passwordHash: 'not-used-in-this-test',
        role: UserRole.USER,
        status: UserStatus.ACTIVE,
        emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
      },
    });

    await prisma.submission.createMany({
      data: Array.from({ length: 5 }).map((_, index) => ({
        userId: user.id,
        companyId,
        countryCode: 'FR',
        city: 'Paris',
        jobTitle: 'Engineer',
        contractType: 'PERMANENT',
        applicationSource: 'COMPANY_SITE',
        applicationKind: 'DIRECT_APPLICATION',
        appliedAt: new Date(Date.UTC(2026, 0, 1 + index * 7)),
        firstResponseAt: new Date(Date.UTC(2026, 0, 3 + index * 7)),
        lastInteractionAt: new Date(Date.UTC(2026, 0, 7 + index * 7)),
        finalStatus: 'REJECTED',
        salaryVisible: 'YES',
        stageCount: 3,
        testType: 'NONE',
        testDurationBucket: 'NONE',
        testCompensated: 'UNKNOWN',
        feedbackLevel: 'LIMITED',
        announcedDelayRespected: 'YES',
        meetingsRescheduledBucket: 'NONE',
        internalNote: null,
        evidenceStatus: 'NONE',
        moderationStatus: 'ACCEPTED',
        legalEscalationState: 'NONE',
        verificationWeight: 1,
        riskScore: 10,
        publishedEligible: true,
      })),
    });

    const adminLogin = await loginPrivilegedUser(app, 'admin@example.com');

    await request(app.getHttpServer())
      .post(`/api/v1/companies/${companyId}/recompute-snapshot`)
      .set('Cookie', adminLogin.cookies)
      .set('x-csrf-token', adminLogin.csrfToken)
      .expect(201);

    const publicProfile = await request(app.getHttpServer())
      .get('/api/v1/companies/acme-labs')
      .expect(200);

    expect(publicProfile.body.insufficientData).toBe(false);
    expect(publicProfile.body.snapshot).not.toBeNull();
    expect(publicProfile.body.snapshot.sampleSize).toBe(5);
    expect(publicProfile.body.company.latestSnapshot.finalIndex).toBeGreaterThan(0);
    expect(publicProfile.body.submissions).toBeUndefined();
  });
});

async function seedPrivilegedUser(
  prisma: PrismaService,
  encryptionKey: string,
  input: { email: string; role: 'ADMIN' | 'MODERATOR' },
): Promise<void> {
  const passwordHash = await argon2.hash('ChangeMe123!A', {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      role: input.role,
      status: UserStatus.ACTIVE,
      emailVerifiedAt: new Date('2026-01-01T00:00:00.000Z'),
      mfaEnabled: true,
    },
  });

  await prisma.userMfa.create({
    data: {
      userId: user.id,
      secretEncrypted: encrypt(privilegedMfaSecret, encryptionKey),
      recoveryCodesEncrypted: encrypt(
        JSON.stringify(['alpha', 'beta', 'gamma']),
        encryptionKey,
      ),
    },
  });
}

async function loginPrivilegedUser(app: INestApplication, email: string) {
  const token = await otp.generate({ secret: privilegedMfaSecret });

  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({
      email,
      password: 'ChangeMe123!A',
      totpCode: token,
    })
    .expect(201);

  return {
    cookies: response.headers['set-cookie'],
    csrfToken: response.body.csrfToken as string,
  };
}
