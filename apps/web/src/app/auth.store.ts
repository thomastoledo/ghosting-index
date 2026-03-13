import { Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { AuthenticatedUserDto } from '@ghosting-index/shared/types';
import { ApiClient } from './api-client';

@Injectable({ providedIn: 'root' })
export class AuthStore {
  readonly user = signal<AuthenticatedUserDto | null>(null);
  readonly loaded = signal(false);

  constructor(
    private readonly apiClient: ApiClient,
    private readonly router: Router,
  ) {}

  async loadSession(force = false): Promise<void> {
    if (this.loaded() && !force) {
      return;
    }

    try {
      const session = await this.apiClient.getSession();
      this.user.set(session.user);
    } catch {
      this.user.set(null);
    } finally {
      this.loaded.set(true);
    }
  }

  async ensureLoaded(): Promise<boolean> {
    await this.loadSession();
    return this.user() !== null;
  }

  async login(payload: {
    email: string;
    password: string;
    totpCode?: string;
  }): Promise<void> {
    const session = await this.apiClient.login(payload);
    this.user.set(session.user);
  }

  async register(payload: { email: string; password: string }): Promise<void> {
    await this.apiClient.register(payload);
  }

  async logout(): Promise<void> {
    await this.apiClient.logout();
    this.user.set(null);
    await this.router.navigateByUrl('/');
  }
}
