import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import type { UserRole } from '@ghosting-index/shared/types';
import { AuthStore } from './auth.store';

export const requireAuthGuard: CanActivateFn = async () => {
  const authStore = inject(AuthStore);
  const router = inject(Router);
  const authenticated = await authStore.ensureLoaded();

  if (!authenticated) {
    await router.navigateByUrl('/auth/login');
    return false;
  }

  return true;
};

export function requireRoleGuard(roles: UserRole[]): CanActivateFn {
  return async () => {
    const authStore = inject(AuthStore);
    const router = inject(Router);

    await authStore.ensureLoaded();
    const user = authStore.user();

    if (!user || !roles.includes(user.role)) {
      await router.navigateByUrl('/dashboard');
      return false;
    }

    return true;
  };
}
