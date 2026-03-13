import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { AuthenticatedRequestUser } from './auth.types';

export const PUBLIC_ROUTE_KEY = 'auth.public-route';
export const ROLE_METADATA_KEY = 'auth.roles';
export const CSRF_EXEMPT_KEY = 'auth.csrf-exempt';

export const Public = (): MethodDecorator & ClassDecorator =>
  SetMetadata(PUBLIC_ROUTE_KEY, true);

export const Roles = (
  ...roles: AuthenticatedRequestUser['role'][]
): MethodDecorator & ClassDecorator => SetMetadata(ROLE_METADATA_KEY, roles);

export const CsrfExempt = (): MethodDecorator & ClassDecorator =>
  SetMetadata(CSRF_EXEMPT_KEY, true);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedRequestUser => {
    const request = context.switchToHttp().getRequest<{
      authUser: AuthenticatedRequestUser;
    }>();

    return request.authUser;
  },
);
