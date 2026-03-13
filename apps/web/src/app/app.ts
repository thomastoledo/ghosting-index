import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthStore } from './auth.store';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly authStore = inject(AuthStore);
  protected readonly currentUser = this.authStore.user;
  protected readonly navLinks = computed(() => {
    const user = this.currentUser();

    return [
      { path: '/', label: 'Home' },
      { path: '/companies', label: 'Companies' },
      { path: '/methodology', label: 'Methodology' },
      ...(user
        ? [
            { path: '/dashboard', label: 'Dashboard' },
            { path: '/submissions/new', label: 'Submit' },
            { path: '/submissions/history', label: 'History' },
            { path: '/account/security', label: 'Security' },
            ...(user.role === 'ADMIN' || user.role === 'MODERATOR'
              ? [{ path: '/admin/moderation', label: 'Moderation' }]
              : []),
            ...(user.role === 'COMPANY_REPRESENTATIVE' || user.role === 'ADMIN'
              ? [{ path: '/company/dashboard', label: 'Company' }]
              : []),
          ]
        : [
            { path: '/auth/login', label: 'Login' },
            { path: '/auth/register', label: 'Register' },
          ]),
    ];
  });

  constructor() {
    void this.authStore.loadSession();
  }

  protected async logout(): Promise<void> {
    await this.authStore.logout();
  }
}
