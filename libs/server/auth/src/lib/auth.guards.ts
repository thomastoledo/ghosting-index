import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import { AUTH_COOKIE_NAMES } from '@ghosting-index/shared/constants';
import { AppConfigService, PrismaService } from '@ghosting-index/server/core';
import { UserStatus } from '@prisma/client';
import { CSRF_EXEMPT_KEY, PUBLIC_ROUTE_KEY, ROLE_METADATA_KEY } from './auth.decorators';
import { AuthenticatedRequestUser, SessionJwtPayload } from './auth.types';

interface RequestWithAuth extends Request {
  cookies: Record<string, string | undefined>;
  headers: Record<string, string | string[] | undefined>;
  authUser?: AuthenticatedRequestUser;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly appConfig: AppConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuth>();
    const token = request.cookies?.[AUTH_COOKIE_NAMES.accessToken];

    if (!token) {
      throw new UnauthorizedException('Authentication is required');
    }

    const payload = await this.jwtService.verifyAsync<SessionJwtPayload>(token, {
      secret: this.appConfig.jwtAccessSecret,
    });
    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        emailVerifiedAt: true,
        mfaEnabled: true,
        deletedAt: true,
        lockedUntil: true,
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('Account is no longer available');
    }

    if (user.status === UserStatus.DISABLED) {
      throw new ForbiddenException('Account is disabled');
    }

    if (
      user.status === UserStatus.LOCKED &&
      user.lockedUntil &&
      user.lockedUntil > new Date()
    ) {
      throw new ForbiddenException('Account is temporarily locked');
    }

    request.authUser = {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
      emailVerifiedAt: user.emailVerifiedAt,
      mfaEnabled: user.mfaEnabled,
    };

    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLE_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuth>();

    if (!request.authUser) {
      throw new UnauthorizedException('Authentication is required');
    }

    if (!requiredRoles.includes(request.authUser.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return true;
  }
}

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithAuth>();

    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      return true;
    }

    const exempt = this.reflector.getAllAndOverride<boolean>(CSRF_EXEMPT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (exempt) {
      return true;
    }

    const cookieToken = request.cookies?.[AUTH_COOKIE_NAMES.csrfToken];
    const headerToken = request.headers['x-csrf-token'];
    const normalizedHeader = Array.isArray(headerToken)
      ? headerToken[0]
      : headerToken;

    if (!cookieToken || !normalizedHeader || cookieToken !== normalizedHeader) {
      throw new ForbiddenException('Invalid CSRF token');
    }

    return true;
  }
}
