import { UserRole, UserStatus } from '@prisma/client';

export interface AuthenticatedRequestUser {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  emailVerifiedAt: Date | null;
  mfaEnabled: boolean;
}

export interface SessionJwtPayload {
  sub: string;
  role: UserRole;
  email: string;
}
