import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { passwordPolicyDescription } from '@ghosting-index/shared/validation';
import { ApiClient } from '../api-client';
import { AuthStore } from '../auth.store';
import { extractErrorMessage } from '../page-utils';

@Component({
  standalone: true,
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-shell">
      <article class="card auth-card">
        <p class="eyebrow">Access</p>
        <h1>Sign in</h1>
        <p class="muted">
          Sessions use httpOnly cookies, CSRF tokens, refresh rotation, and MFA
          for privileged roles.
        </p>
        <form class="stack" [formGroup]="form" (ngSubmit)="login()">
          <label class="field">
            <span>Email</span>
            <input type="email" formControlName="email" autocomplete="email" />
          </label>
          <label class="field">
            <span>Password</span>
            <input type="password" formControlName="password" autocomplete="current-password" />
          </label>
          <label class="field">
            <span>TOTP code</span>
            <input formControlName="totpCode" autocomplete="one-time-code" placeholder="Required if MFA is enabled" />
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit" [disabled]="loading()">Sign in</button>
        </form>
        <div class="inline-links">
          <a routerLink="/auth/register">Create account</a>
          <a routerLink="/auth/reset-password">Reset password</a>
        </div>
      </article>
    </section>
  `,
})
export class LoginPageComponent {
  private readonly authStore = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    totpCode: new FormControl('', { nonNullable: true }),
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected async login(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      const value = this.form.getRawValue();
      await this.authStore.login({
        email: value.email,
        password: value.password,
        totpCode: value.totpCode.trim() || undefined,
      });
      await this.router.navigateByUrl('/dashboard');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-register-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-shell">
      <article class="card auth-card">
        <p class="eyebrow">Registration</p>
        <h1>Create account</h1>
        <p class="muted">
          {{ passwordRules }} Email verification is required before any submission.
        </p>
        <form class="stack" [formGroup]="form" (ngSubmit)="register()">
          <label class="field">
            <span>Email</span>
            <input type="email" formControlName="email" autocomplete="email" />
          </label>
          <label class="field">
            <span>Password</span>
            <input type="password" formControlName="password" autocomplete="new-password" />
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit" [disabled]="loading()">Create account</button>
        </form>
        <div class="inline-links">
          <a routerLink="/auth/login">Already have an account?</a>
          <a routerLink="/auth/verify-email">Verify email</a>
        </div>
      </article>
    </section>
  `,
})
export class RegisterPageComponent {
  private readonly authStore = inject(AuthStore);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12)],
    }),
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly passwordRules = passwordPolicyDescription;

  protected async register(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      await this.authStore.register(this.form.getRawValue());
      this.message.set('Account created. Check the local mail catcher for the verification link.');
      this.form.reset({
        email: '',
        password: '',
      });
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-verify-email-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="auth-shell">
      <article class="card auth-card">
        <p class="eyebrow">Verification</p>
        <h1>Verify email</h1>
        <p class="muted">
          Verification must complete before a structured submission can be created.
        </p>
        <form class="stack" [formGroup]="form" (ngSubmit)="verify()">
          <label class="field">
            <span>Verification token</span>
            <input formControlName="token" />
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit" [disabled]="loading()">Verify email</button>
        </form>
        <div class="inline-links">
          <a routerLink="/auth/login">Back to login</a>
        </div>
      </article>
    </section>
  `,
})
export class VerifyEmailPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = new FormGroup({
    token: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const token = this.route.snapshot.queryParamMap.get('token');

    if (token) {
      this.form.controls.token.setValue(token);
      await this.verify();
    }
  }

  protected async verify(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      await this.apiClient.verifyEmail(this.form.controls.token.getRawValue());
      this.message.set('Email verified. You can now sign in and submit structured data.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-reset-password-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="split-layout">
      <article class="card">
        <p class="eyebrow">Reset</p>
        <h1>Request password reset</h1>
        <form class="stack" [formGroup]="requestForm" (ngSubmit)="requestReset()">
          <label class="field">
            <span>Email</span>
            <input type="email" formControlName="email" autocomplete="email" />
          </label>
          <button class="button secondary" type="submit" [disabled]="loadingRequest()">Request reset</button>
        </form>
      </article>

      <article class="card">
        <p class="eyebrow">Complete reset</p>
        <h2>Apply reset token</h2>
        <form class="stack" [formGroup]="resetForm" (ngSubmit)="resetPassword()">
          <label class="field">
            <span>Reset token</span>
            <input formControlName="token" />
          </label>
          <label class="field">
            <span>New password</span>
            <input type="password" formControlName="newPassword" autocomplete="new-password" />
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit" [disabled]="loadingReset()">Reset password</button>
        </form>
        <div class="inline-links">
          <a routerLink="/auth/login">Back to login</a>
        </div>
      </article>
    </section>
  `,
})
export class ResetPasswordPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly requestForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
  });
  protected readonly resetForm = new FormGroup({
    token: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    newPassword: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(12)],
    }),
  });
  protected readonly loadingRequest = signal(false);
  protected readonly loadingReset = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');

    if (token) {
      this.resetForm.controls.token.setValue(token);
    }
  }

  protected async requestReset(): Promise<void> {
    if (this.requestForm.invalid) {
      this.requestForm.markAllAsTouched();
      return;
    }

    this.loadingRequest.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      await this.apiClient.requestPasswordReset(this.requestForm.controls.email.getRawValue());
      this.message.set('Password reset email dispatched to the development mail inbox.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loadingRequest.set(false);
    }
  }

  protected async resetPassword(): Promise<void> {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.loadingReset.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      const value = this.resetForm.getRawValue();
      await this.apiClient.resetPassword(value.token, value.newPassword);
      this.message.set('Password reset complete. You can sign in with the new password.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loadingReset.set(false);
    }
  }
}
