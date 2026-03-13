import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuditModule } from '@ghosting-index/server/audit';
import { CoreModule } from '@ghosting-index/server/core';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CsrfGuard, RolesGuard, SessionGuard } from './auth.guards';

@Module({
  imports: [CoreModule, AuditModule, JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, SessionGuard, RolesGuard, CsrfGuard],
  exports: [AuthService, SessionGuard, RolesGuard, CsrfGuard],
})
export class AuthModule {}
