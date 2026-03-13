import {
  Body,
  Controller,
  Get,
  Patch,
  Param,
  Post,
  Res,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { UserRole } from '@prisma/client';
import { AUTH_COOKIE_NAMES } from '@ghosting-index/shared/constants';
import { CurrentUser, CsrfExempt, Public, Roles } from './auth.decorators';
import {
  AssignRoleDto,
  DisableMfaDto,
  LoginDto,
  PasswordResetRequestDto,
  RegisterDto,
  ResetPasswordDto,
  VerifyEmailDto,
  VerifyMfaSetupDto,
} from './auth.dtos';
import { CsrfGuard, RolesGuard, SessionGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { AuthenticatedRequestUser } from './auth.types';

function extractRequestMetadata(request: {
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
}): { ipAddress?: string | null; userAgent?: string | null } {
  const userAgent = request.headers['user-agent'];

  return {
    ipAddress: request.ip ?? null,
    userAgent: Array.isArray(userAgent) ? userAgent[0] : userAgent ?? null,
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @CsrfExempt()
  @Post('register')
  async register(@Body() body: RegisterDto): Promise<{ status: 'ok' }> {
    await this.authService.register(body.email, body.password);

    return {
      status: 'ok',
    };
  }

  @Public()
  @CsrfExempt()
  @Post('verify-email')
  async verifyEmail(@Body() body: VerifyEmailDto): Promise<{ status: 'ok' }> {
    await this.authService.verifyEmail(body.token);

    return {
      status: 'ok',
    };
  }

  @Public()
  @CsrfExempt()
  @Post('login')
  async login(
    @Body() body: LoginDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request: { ip?: string; headers: Record<string, string | string[] | undefined> },
  ) {
    return this.authService.login(
      body.email,
      body.password,
      body.totpCode,
      response,
      extractRequestMetadata(request),
    );
  }

  @Public()
  @UseGuards(CsrfGuard)
  @Post('refresh')
  async refresh(
    @Req()
    request: {
      cookies: Record<string, string | undefined>;
      ip?: string;
      headers: Record<string, string | string[] | undefined>;
    },
    @Res({ passthrough: true }) response: Response,
  ) {
    return this.authService.refresh(
      request.cookies?.[AUTH_COOKIE_NAMES.refreshToken],
      response,
      extractRequestMetadata(request),
    );
  }

  @UseGuards(CsrfGuard)
  @Post('logout')
  async logout(
    @Req() request: { cookies: Record<string, string | undefined> },
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ status: 'ok' }> {
    await this.authService.logout(
      request.cookies?.[AUTH_COOKIE_NAMES.refreshToken],
      response,
    );

    return {
      status: 'ok',
    };
  }

  @Public()
  @CsrfExempt()
  @Post('request-password-reset')
  async requestPasswordReset(
    @Body() body: PasswordResetRequestDto,
  ): Promise<{ status: 'ok' }> {
    await this.authService.requestPasswordReset(body.email);

    return {
      status: 'ok',
    };
  }

  @Public()
  @CsrfExempt()
  @Post('reset-password')
  async resetPassword(
    @Body() body: ResetPasswordDto,
  ): Promise<{ status: 'ok' }> {
    await this.authService.resetPassword(body.token, body.newPassword);

    return {
      status: 'ok',
    };
  }

  @UseGuards(SessionGuard)
  @Get('me')
  async me(@CurrentUser() user: AuthenticatedRequestUser) {
    return this.authService.me(user.id);
  }

  @UseGuards(SessionGuard, CsrfGuard)
  @Post('mfa/setup')
  async setupMfa(@CurrentUser() user: AuthenticatedRequestUser) {
    return this.authService.setupMfa(user);
  }

  @UseGuards(SessionGuard, CsrfGuard)
  @Post('mfa/verify-setup')
  async verifyMfaSetup(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() body: VerifyMfaSetupDto,
  ): Promise<{ status: 'ok' }> {
    await this.authService.verifyMfaSetup(user, body.code);

    return {
      status: 'ok',
    };
  }

  @UseGuards(SessionGuard, CsrfGuard)
  @Post('mfa/disable')
  async disableMfa(
    @CurrentUser() user: AuthenticatedRequestUser,
    @Body() body: DisableMfaDto,
  ): Promise<{ status: 'ok' }> {
    await this.authService.disableMfa(user, body.password, body.code);

    return {
      status: 'ok',
    };
  }

  @UseGuards(SessionGuard, RolesGuard, CsrfGuard)
  @Roles(UserRole.ADMIN)
  @Patch('users/:userId/role')
  async assignRole(
    @CurrentUser() actor: AuthenticatedRequestUser,
    @Param('userId') userId: string,
    @Body() body: AssignRoleDto,
  ) {
    return this.authService.assignRole(actor, userId, body.role);
  }
}
