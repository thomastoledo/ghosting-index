import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  TokenPurpose,
  User,
  UserRole,
  UserStatus,
} from '@prisma/client';
import { Response } from 'express';
import * as argon2 from 'argon2';
import * as otp from 'otplib';
import QRCode from 'qrcode';
import { AUDIT_ACTIONS, AUTH_COOKIE_NAMES, ENTITY_TYPES } from '@ghosting-index/shared/constants';
import { AuthSessionDto, AuthenticatedUserDto } from '@ghosting-index/shared/types';
import { isStrongPassword } from '@ghosting-index/shared/validation';
import { normalizeEmail } from '@ghosting-index/shared/util';
import {
  AppConfigService,
  CryptoService,
  MailService,
  PrismaService,
} from '@ghosting-index/server/core';
import { AuditService } from '@ghosting-index/server/audit';
import { buildRecoveryCodes, isPrivilegedRole } from './auth.utils';
import { AuthenticatedRequestUser, SessionJwtPayload } from './auth.types';

interface RequestMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly appConfig: AppConfigService,
    private readonly crypto: CryptoService,
    private readonly mailService: MailService,
    private readonly auditService: AuditService,
  ) {}

  private passwordOptions: argon2.Options & { raw?: false } = {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  };

  private serializeUser(user: Pick<User, 'id' | 'email' | 'role' | 'status' | 'emailVerifiedAt' | 'mfaEnabled'>): AuthenticatedUserDto {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
      mfaEnabled: user.mfaEnabled,
    };
  }

  private getCookieBaseOptions(httpOnly = true): {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'lax';
    path: '/';
  } {
    return {
      httpOnly,
      secure: this.appConfig.cookieSecure,
      sameSite: 'lax',
      path: '/',
    };
  }

  private issueCsrfCookie(response: Response): string {
    const csrfToken = this.crypto.generateOpaqueToken(18);

    response.cookie(AUTH_COOKIE_NAMES.csrfToken, csrfToken, {
      ...this.getCookieBaseOptions(false),
      maxAge: this.appConfig.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    });

    return csrfToken;
  }

  private clearSessionCookies(response: Response): void {
    response.clearCookie(AUTH_COOKIE_NAMES.accessToken, this.getCookieBaseOptions());
    response.clearCookie(AUTH_COOKIE_NAMES.refreshToken, this.getCookieBaseOptions());
    response.clearCookie(AUTH_COOKIE_NAMES.csrfToken, this.getCookieBaseOptions(false));
  }

  private async issueSession(
    response: Response,
    user: Pick<User, 'id' | 'email' | 'role' | 'status' | 'emailVerifiedAt' | 'mfaEnabled'>,
    metadata: RequestMetadata,
  ): Promise<AuthSessionDto> {
    const accessToken = await this.jwtService.signAsync<SessionJwtPayload>(
      {
        sub: user.id,
        role: user.role,
        email: user.email,
      },
      {
        secret: this.appConfig.jwtAccessSecret,
        expiresIn: this.appConfig.accessTokenTtlSeconds,
      },
    );
    const rawRefreshToken = this.crypto.generateOpaqueToken();

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.crypto.hashToken(rawRefreshToken),
        expiresAt: new Date(
          Date.now() + this.appConfig.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
        ),
        ipAddress: metadata.ipAddress ?? null,
        userAgent: metadata.userAgent ?? null,
      },
    });

    response.cookie(AUTH_COOKIE_NAMES.accessToken, accessToken, {
      ...this.getCookieBaseOptions(),
      maxAge: this.appConfig.accessTokenTtlSeconds * 1000,
    });
    response.cookie(AUTH_COOKIE_NAMES.refreshToken, rawRefreshToken, {
      ...this.getCookieBaseOptions(),
      maxAge: this.appConfig.refreshTokenTtlDays * 24 * 60 * 60 * 1000,
    });

    return {
      user: this.serializeUser(user),
      csrfToken: this.issueCsrfCookie(response),
    };
  }

  private async createUserToken(
    userId: string,
    purpose: TokenPurpose,
    ttlMilliseconds: number,
  ): Promise<string> {
    const rawToken = this.crypto.generateOpaqueToken();

    await this.prisma.userToken.create({
      data: {
        userId,
        purpose,
        tokenHash: this.crypto.hashToken(rawToken),
        expiresAt: new Date(Date.now() + ttlMilliseconds),
      },
    });

    return rawToken;
  }

  private async consumeUserToken(
    token: string,
    purpose: TokenPurpose,
  ): Promise<{ userId: string }> {
    const tokenHash = this.crypto.hashToken(token);
    const userToken = await this.prisma.userToken.findFirst({
      where: {
        tokenHash,
        purpose,
        consumedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!userToken) {
      throw new BadRequestException('Token is invalid or expired');
    }

    await this.prisma.userToken.update({
      where: {
        id: userToken.id,
      },
      data: {
        consumedAt: new Date(),
      },
    });

    return {
      userId: userToken.userId,
    };
  }

  private async hashPassword(password: string): Promise<string> {
    return argon2.hash(password, this.passwordOptions);
  }

  private async verifyPassword(
    passwordHash: string,
    password: string,
  ): Promise<boolean> {
    return argon2.verify(passwordHash, password);
  }

  private async ensurePasswordStrength(password: string): Promise<void> {
    if (!isStrongPassword(password)) {
      throw new BadRequestException(
        'Password does not meet the security policy',
      );
    }
  }

  private async noteLoginFailure(user: User | null, email: string): Promise<void> {
    if (user) {
      const nextFailures = user.failedLoginAttempts + 1;
      const shouldLock = nextFailures >= this.appConfig.maxFailedLoginAttempts;

      await this.prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          failedLoginAttempts: shouldLock ? 0 : nextFailures,
          status: shouldLock ? UserStatus.LOCKED : user.status,
          lockedUntil: shouldLock
            ? new Date(
                Date.now() + this.appConfig.lockoutMinutes * 60 * 1000,
              )
            : user.lockedUntil,
        },
      });
    }

    await this.auditService.record({
      actorUserId: user?.id ?? null,
      actorRole: user?.role ?? null,
      actionType: AUDIT_ACTIONS.authLoginFailure,
      entityType: ENTITY_TYPES.user,
      entityId: user?.id ?? null,
      metadata: {
        email,
      },
    });
  }

  private async resetFailures(
    user: Pick<User, 'id' | 'emailVerifiedAt'>,
  ): Promise<void> {
    await this.prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        status: user.emailVerifiedAt
          ? UserStatus.ACTIVE
          : UserStatus.PENDING_VERIFICATION,
      },
    });
  }

  private async assertLoginAllowed(
    user: User & { mfa: { secretEncrypted: string } | null },
    totpCode?: string,
  ): Promise<void> {
    if (user.deletedAt) {
      throw new ForbiddenException('Account is unavailable');
    }

    if (user.status === UserStatus.DISABLED) {
      throw new ForbiddenException('Account is disabled');
    }

    if (user.status === UserStatus.LOCKED && user.lockedUntil) {
      if (user.lockedUntil > new Date()) {
        throw new ForbiddenException('Account is temporarily locked');
      }

      await this.resetFailures(user);
    }

    if (isPrivilegedRole(user.role) && !user.mfaEnabled) {
      throw new ForbiddenException(
        'MFA is required for moderator and admin accounts',
      );
    }

    if (user.mfaEnabled) {
      if (!totpCode || !user.mfa) {
        throw new ForbiddenException('MFA code is required');
      }

      const secret = this.crypto.decrypt(user.mfa.secretEncrypted);
      const verification = await otp.verify({
        token: totpCode,
        secret,
        epochTolerance: 30,
      });

      if (!verification.valid) {
        throw new ForbiddenException('Invalid MFA code');
      }
    }
  }

  async register(email: string, password: string): Promise<void> {
    const normalizedEmail = normalizeEmail(email);
    await this.ensurePasswordStrength(password);

    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (existingUser && !existingUser.deletedAt) {
      throw new ConflictException('An account already exists for that email');
    }

    const user = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash: await this.hashPassword(password),
        status: UserStatus.PENDING_VERIFICATION,
      },
    });
    const verificationToken = await this.createUserToken(
      user.id,
      TokenPurpose.EMAIL_VERIFICATION,
      this.appConfig.emailVerificationTtlHours * 60 * 60 * 1000,
    );

    await this.mailService.sendVerificationEmail(user.email, verificationToken);
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.authRegister,
      entityType: ENTITY_TYPES.user,
      entityId: user.id,
    });
  }

  async verifyEmail(token: string): Promise<void> {
    const { userId } = await this.consumeUserToken(
      token,
      TokenPurpose.EMAIL_VERIFICATION,
    );

    const user = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        emailVerifiedAt: new Date(),
        status: UserStatus.ACTIVE,
      },
    });

    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.authVerifyEmail,
      entityType: ENTITY_TYPES.user,
      entityId: user.id,
    });
  }

  async login(
    email: string,
    password: string,
    totpCode: string | undefined,
    response: Response,
    metadata: RequestMetadata,
  ): Promise<AuthSessionDto> {
    const normalizedEmail = normalizeEmail(email);
    const user = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
      include: {
        mfa: true,
      },
    });

    if (!user) {
      await this.noteLoginFailure(null, normalizedEmail);
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await this.verifyPassword(user.passwordHash, password);

    if (!passwordValid) {
      await this.noteLoginFailure(user, normalizedEmail);
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.assertLoginAllowed(user, totpCode);
    await this.resetFailures(user);

    const session = await this.issueSession(response, user, metadata);

    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.authLoginSuccess,
      entityType: ENTITY_TYPES.user,
      entityId: user.id,
      metadata: { ...metadata },
    });

    return session;
  }

  async logout(refreshToken: string | undefined, response: Response): Promise<void> {
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: {
          tokenHash: this.crypto.hashToken(refreshToken),
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });
    }

    this.clearSessionCookies(response);
  }

  async refresh(
    refreshToken: string | undefined,
    response: Response,
    metadata: RequestMetadata,
  ): Promise<AuthSessionDto> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const existingToken = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash: this.crypto.hashToken(refreshToken),
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: true,
      },
    });

    if (!existingToken) {
      this.clearSessionCookies(response);
      throw new UnauthorizedException('Refresh token is invalid or expired');
    }

    if (existingToken.user.deletedAt || existingToken.user.status === UserStatus.DISABLED) {
      this.clearSessionCookies(response);
      throw new UnauthorizedException('Session is no longer valid');
    }

    await this.prisma.refreshToken.update({
      where: {
        id: existingToken.id,
      },
      data: {
        revokedAt: new Date(),
      },
    });

    return this.issueSession(response, existingToken.user, metadata);
  }

  async requestPasswordReset(email: string): Promise<void> {
    const normalizedEmail = normalizeEmail(email);
    const user = await this.prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (!user || user.deletedAt) {
      return;
    }

    const resetToken = await this.createUserToken(
      user.id,
      TokenPurpose.PASSWORD_RESET,
      this.appConfig.passwordResetTtlMinutes * 60 * 1000,
    );

    await this.mailService.sendPasswordResetEmail(user.email, resetToken);
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.authPasswordResetRequested,
      entityType: ENTITY_TYPES.user,
      entityId: user.id,
    });
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await this.ensurePasswordStrength(newPassword);
    const { userId } = await this.consumeUserToken(
      token,
      TokenPurpose.PASSWORD_RESET,
    );
    const existingUser = await this.prisma.user.findUniqueOrThrow({
      where: {
        id: userId,
      },
      select: {
        id: true,
        role: true,
        emailVerifiedAt: true,
      },
    });

    const user = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        passwordHash: await this.hashPassword(newPassword),
        failedLoginAttempts: 0,
        lockedUntil: null,
        status: existingUser.emailVerifiedAt
          ? UserStatus.ACTIVE
          : UserStatus.PENDING_VERIFICATION,
      },
    });

    await this.prisma.refreshToken.updateMany({
      where: {
        userId: user.id,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.authPasswordResetCompleted,
      entityType: ENTITY_TYPES.user,
      entityId: user.id,
    });
  }

  async me(userId: string): Promise<AuthenticatedUserDto> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: {
        id: userId,
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        mfaEnabled: true,
      },
    });

    return this.serializeUser(user);
  }

  async setupMfa(user: AuthenticatedRequestUser): Promise<{
    otpauthUrl: string;
    qrCodeDataUrl: string;
    recoveryCodes: string[];
  }> {
    const secret = otp.generateSecret();
    const recoveryCodes = buildRecoveryCodes();
    const otpauthUrl = otp.generateURI({
      issuer: this.appConfig.mfaIssuer,
      label: user.email,
      secret,
    });

    await this.prisma.userMfa.upsert({
      where: {
        userId: user.id,
      },
      update: {
        secretEncrypted: this.crypto.encrypt(secret),
        recoveryCodesEncrypted: this.crypto.encrypt(
          JSON.stringify(recoveryCodes),
        ),
      },
      create: {
        userId: user.id,
        secretEncrypted: this.crypto.encrypt(secret),
        recoveryCodesEncrypted: this.crypto.encrypt(
          JSON.stringify(recoveryCodes),
        ),
      },
    });
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.authMfaSetupStarted,
      entityType: ENTITY_TYPES.user,
      entityId: user.id,
    });

    return {
      otpauthUrl,
      qrCodeDataUrl: await QRCode.toDataURL(otpauthUrl),
      recoveryCodes,
    };
  }

  async verifyMfaSetup(
    user: AuthenticatedRequestUser,
    code: string,
  ): Promise<void> {
    const mfa = await this.prisma.userMfa.findUnique({
      where: {
        userId: user.id,
      },
    });

    if (!mfa) {
      throw new BadRequestException('MFA setup has not been started');
    }

    const secret = this.crypto.decrypt(mfa.secretEncrypted);
    const verification = await otp.verify({
      token: code,
      secret,
      epochTolerance: 30,
    });

    if (!verification.valid) {
      throw new BadRequestException('Invalid MFA code');
    }

    await this.prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        mfaEnabled: true,
      },
    });
    await this.auditService.record({
      actorUserId: user.id,
      actorRole: user.role,
      actionType: AUDIT_ACTIONS.authMfaEnabled,
      entityType: ENTITY_TYPES.user,
      entityId: user.id,
    });
  }

  async disableMfa(
    user: AuthenticatedRequestUser,
    password: string,
    code: string,
  ): Promise<void> {
    if (isPrivilegedRole(user.role)) {
      throw new BadRequestException(
        'Moderator and admin accounts cannot disable MFA',
      );
    }

    const existingUser = await this.prisma.user.findUnique({
      where: {
        id: user.id,
      },
      include: {
        mfa: true,
      },
    });

    if (!existingUser || !existingUser.mfa) {
      throw new BadRequestException('MFA is not enabled for this account');
    }

    const passwordValid = await this.verifyPassword(
      existingUser.passwordHash,
      password,
    );
    const secret = this.crypto.decrypt(existingUser.mfa.secretEncrypted);
    const verification = await otp.verify({
      token: code,
      secret,
      epochTolerance: 30,
    });
    const codeValid = verification.valid;

    if (!passwordValid || !codeValid) {
      throw new ForbiddenException('Invalid credentials');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: {
          id: user.id,
        },
        data: {
          mfaEnabled: false,
        },
      }),
      this.prisma.userMfa.delete({
        where: {
          userId: user.id,
        },
      }),
    ]);
  }

  async assignRole(
    actor: AuthenticatedRequestUser,
    userId: string,
    role: UserRole,
  ): Promise<AuthenticatedUserDto> {
    const target = await this.prisma.user.findUniqueOrThrow({
      where: {
        id: userId,
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        mfaEnabled: true,
      },
    });

    if (isPrivilegedRole(role) && !target.mfaEnabled) {
      throw new BadRequestException(
        'Privileged roles require MFA before assignment',
      );
    }

    const updated = await this.prisma.user.update({
      where: {
        id: userId,
      },
      data: {
        role,
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        mfaEnabled: true,
      },
    });

    await this.auditService.record({
      actorUserId: actor.id,
      actorRole: actor.role,
      actionType: AUDIT_ACTIONS.authRoleAssigned,
      entityType: ENTITY_TYPES.user,
      entityId: updated.id,
      metadata: {
        assignedRole: role,
      },
    });

    return this.serializeUser(updated);
  }
}
