import { DatePipe, JsonPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { SUBMISSION_PRIVACY_WARNING } from '@ghosting-index/shared/constants';
import {
  APPLICATION_KINDS,
  APPLICATION_SOURCES,
  CONTRACT_TYPES,
  FEEDBACK_LEVELS,
  SALARY_VISIBILITY_OPTIONS,
  SUBMISSION_FINAL_STATUSES,
  TEST_DURATION_BUCKETS,
  TEST_TYPES,
  TRI_STATE_OPTIONS,
  SubmissionSummaryDto,
} from '@ghosting-index/shared/types';
import { ApiClient } from '../api-client';
import { AuthStore } from '../auth.store';
import {
  enumLabel,
  extractErrorMessage,
  normalizeOptionalDate,
  toOptions,
} from '../page-utils';

const rescheduleOptions = toOptions([
  'NONE',
  'ONCE',
  'TWICE',
  'THREE_OR_MORE',
  'UNKNOWN',
] as const);

@Component({
  standalone: true,
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Dashboard</p>
        <h1>Authenticated user workspace</h1>
        <p class="lede">
          Submission rights are activated only after email verification. Public
          output remains aggregated even when your private submission contains
          optional evidence for moderation.
        </p>
      </div>
      <div class="page-header-aside">
        @if (authStore.user(); as user) {
          <span class="status-badge">{{ user.role }}</span>
          <span class="status-badge">{{ user.emailVerifiedAt ? 'Verified email' : 'Pending verification' }}</span>
        }
      </div>
    </section>

    <section class="section-grid">
      <article class="card">
        <h2>Submission overview</h2>
        <p class="metric-inline">{{ submissionCount() }}</p>
        <p class="muted">Structured submissions in your account history.</p>
        <a class="button secondary" routerLink="/submissions/history">View submission history</a>
      </article>

      <article class="card">
        <h2>Privacy queue</h2>
        <p class="metric-inline">{{ privacyCount() }}</p>
        <p class="muted">Open and historical privacy requests tied to your account.</p>
        <a class="button secondary" routerLink="/account/security">Manage account security</a>
      </article>

      <article class="card">
        <h2>Security posture</h2>
        <p class="metric-inline">{{ authStore.user()?.mfaEnabled ? 'MFA enabled' : 'MFA optional' }}</p>
        <p class="muted">
          MFA is optional for standard users and mandatory before any privileged
          role assignment.
        </p>
        <a class="button secondary" routerLink="/account/mfa">Configure MFA</a>
      </article>
    </section>
  `,
})
export class DashboardPageComponent implements OnInit {
  protected readonly authStore = inject(AuthStore);
  private readonly apiClient = inject(ApiClient);

  protected readonly submissions = signal<SubmissionSummaryDto[]>([]);
  protected readonly privacyRequests = signal<Array<{ id: string }>>([]);
  protected readonly submissionCount = computed(() => this.submissions().length);
  protected readonly privacyCount = computed(() => this.privacyRequests().length);

  async ngOnInit(): Promise<void> {
    try {
      const [submissions, privacyRequests] = await Promise.all([
        this.apiClient.getMySubmissions(),
        this.apiClient.getPrivacyRequests(),
      ]);

      this.submissions.set(submissions.items);
      this.privacyRequests.set(privacyRequests.items);
    } catch {
      this.submissions.set([]);
      this.privacyRequests.set([]);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-submission-form-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Structured Submission</p>
        <h1>New candidate experience</h1>
        <p class="lede">{{ privacyWarning }}</p>
      </div>
      <div class="page-header-aside">
        <span class="status-badge">No public free text</span>
        <span class="status-badge">Private moderation only</span>
      </div>
    </section>

    <section class="card stack">
      <form class="inline-form" (ngSubmit)="searchCompanies()">
        <label class="field grow">
          <span>Company lookup</span>
          <input [formControl]="companyQueryControl" placeholder="Search companies before selecting one" />
        </label>
        <button class="button secondary" type="submit">Search companies</button>
      </form>

      @if (companyResults().length > 0) {
        <div class="chip-row">
          @for (company of companyResults(); track company.id) {
            <button
              type="button"
              class="chip"
              [class.selected]="form.controls.companyId.getRawValue() === company.id"
              (click)="selectCompany(company.id)"
            >
              {{ company.name }}
            </button>
          }
        </div>
      }
    </section>

    <section class="card">
      <form class="form-grid" [formGroup]="form" (ngSubmit)="submit()">
        <label class="field field-span-2">
          <span>Selected company ID</span>
          <input formControlName="companyId" readonly />
        </label>
        <label class="field">
          <span>Country code</span>
          <input formControlName="countryCode" maxlength="2" placeholder="FR" />
        </label>
        <label class="field">
          <span>City</span>
          <input formControlName="city" />
        </label>
        <label class="field field-span-2">
          <span>Job title</span>
          <input formControlName="jobTitle" />
        </label>

        <label class="field">
          <span>Contract type</span>
          <select formControlName="contractType">
            @for (option of contractTypeOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Application source</span>
          <select formControlName="applicationSource">
            @for (option of applicationSourceOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Application kind</span>
          <select formControlName="applicationKind">
            @for (option of applicationKindOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Applied at</span>
          <input type="date" formControlName="appliedAt" />
        </label>
        <label class="field">
          <span>First response at</span>
          <input type="date" formControlName="firstResponseAt" />
        </label>
        <label class="field">
          <span>Last interaction at</span>
          <input type="date" formControlName="lastInteractionAt" />
        </label>

        <label class="field">
          <span>Final status</span>
          <select formControlName="finalStatus">
            @for (option of finalStatusOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Salary visible</span>
          <select formControlName="salaryVisible">
            @for (option of salaryVisibilityOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Stage count</span>
          <input type="number" min="1" max="20" formControlName="stageCount" />
        </label>
        <label class="field">
          <span>Test type</span>
          <select formControlName="testType">
            @for (option of testTypeOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Test duration</span>
          <select formControlName="testDurationBucket">
            @for (option of testDurationOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Test compensated</span>
          <select formControlName="testCompensated">
            @for (option of triStateOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Feedback level</span>
          <select formControlName="feedbackLevel">
            @for (option of feedbackLevelOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Announced delay respected</span>
          <select formControlName="announcedDelayRespected">
            @for (option of triStateOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field">
          <span>Meetings rescheduled</span>
          <select formControlName="meetingsRescheduledBucket">
            @for (option of meetingsRescheduledOptions; track option.value) {
              <option [value]="option.value">{{ option.label }}</option>
            }
          </select>
        </label>
        <label class="field field-span-2">
          <span>Internal moderation note</span>
          <textarea
            formControlName="internalNote"
            rows="4"
            placeholder="Do not include personal data. This field remains internal."
          ></textarea>
        </label>

        @if (error()) {
          <p class="field-span-2 notice error">{{ error() }}</p>
        }
        @if (message()) {
          <p class="field-span-2 notice success">{{ message() }}</p>
        }
        <div class="field-span-2 actions">
          <button class="button" type="submit" [disabled]="loading()">Submit for moderation</button>
          <a class="button secondary" routerLink="/submissions/history">Review my submissions</a>
        </div>
      </form>
    </section>
  `,
})
export class SubmissionFormPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly privacyWarning = SUBMISSION_PRIVACY_WARNING;
  protected readonly companyQueryControl = new FormControl('', { nonNullable: true });
  protected readonly companyResults = signal<SubmissionSearchCompany[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected readonly contractTypeOptions = toOptions(CONTRACT_TYPES);
  protected readonly applicationSourceOptions = toOptions(APPLICATION_SOURCES);
  protected readonly applicationKindOptions = toOptions(APPLICATION_KINDS);
  protected readonly finalStatusOptions = toOptions(SUBMISSION_FINAL_STATUSES);
  protected readonly salaryVisibilityOptions = toOptions(SALARY_VISIBILITY_OPTIONS);
  protected readonly testTypeOptions = toOptions(TEST_TYPES);
  protected readonly testDurationOptions = toOptions(TEST_DURATION_BUCKETS);
  protected readonly triStateOptions = toOptions(TRI_STATE_OPTIONS);
  protected readonly feedbackLevelOptions = toOptions(FEEDBACK_LEVELS);
  protected readonly meetingsRescheduledOptions = rescheduleOptions;

  protected readonly form = new FormGroup({
    companyId: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    countryCode: new FormControl('FR', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2), Validators.maxLength(2)],
    }),
    city: new FormControl('', { nonNullable: true }),
    jobTitle: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    contractType: new FormControl(CONTRACT_TYPES[0], { nonNullable: true }),
    applicationSource: new FormControl(APPLICATION_SOURCES[0], { nonNullable: true }),
    applicationKind: new FormControl(APPLICATION_KINDS[0], { nonNullable: true }),
    appliedAt: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    firstResponseAt: new FormControl('', { nonNullable: true }),
    lastInteractionAt: new FormControl('', { nonNullable: true }),
    finalStatus: new FormControl(SUBMISSION_FINAL_STATUSES[0], { nonNullable: true }),
    salaryVisible: new FormControl(SALARY_VISIBILITY_OPTIONS[3], { nonNullable: true }),
    stageCount: new FormControl(2, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(20)],
    }),
    testType: new FormControl(TEST_TYPES[0], { nonNullable: true }),
    testDurationBucket: new FormControl(TEST_DURATION_BUCKETS[0], { nonNullable: true }),
    testCompensated: new FormControl(TRI_STATE_OPTIONS[2], { nonNullable: true }),
    feedbackLevel: new FormControl(FEEDBACK_LEVELS[0], { nonNullable: true }),
    announcedDelayRespected: new FormControl(TRI_STATE_OPTIONS[2], { nonNullable: true }),
    meetingsRescheduledBucket: new FormControl('NONE', { nonNullable: true }),
    internalNote: new FormControl('', { nonNullable: true }),
  });

  async ngOnInit(): Promise<void> {
    await this.searchCompanies();
  }

  protected async searchCompanies(): Promise<void> {
    try {
      const result = await this.apiClient.searchCompanies(this.companyQueryControl.getRawValue());
      this.companyResults.set(result.items.map((item) => ({ id: item.id, name: item.name })));
      if (!this.form.controls.companyId.getRawValue() && result.items[0]) {
        this.form.controls.companyId.setValue(result.items[0].id);
      }
    } catch {
      this.companyResults.set([]);
    }
  }

  protected selectCompany(companyId: string): void {
    this.form.controls.companyId.setValue(companyId);
  }

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      const value = this.form.getRawValue();
      await this.apiClient.createSubmission({
        ...value,
        countryCode: value.countryCode.toUpperCase(),
        firstResponseAt: normalizeOptionalDate(value.firstResponseAt),
        lastInteractionAt: normalizeOptionalDate(value.lastInteractionAt),
        city: value.city.trim() || undefined,
        internalNote: value.internalNote.trim() || undefined,
      });
      this.message.set('Submission queued for moderation review.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-submission-history-page',
  imports: [DatePipe],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">History</p>
        <h1>My submissions</h1>
        <p class="lede">
          Statuses here are private to the authenticated account owner and are never
          exposed on public company pages.
        </p>
      </div>
    </section>

    @if (loading()) {
      <section class="card"><p>Loading submissions…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else if (items().length === 0) {
      <section class="card"><p>No submissions recorded yet.</p></section>
    } @else {
      <section class="list-stack">
        @for (item of items(); track item.id) {
          <article class="card">
            <div class="inline-meta">
              <span class="status-badge">{{ enumLabel(item.moderationStatus) }}</span>
              <span class="status-badge subtle">{{ enumLabel(item.evidenceStatus) }}</span>
            </div>
            <h2>{{ item.companyName }}</h2>
            <p class="muted">
              Final status {{ enumLabel(item.finalStatus) }} · {{ item.stageCount }} stages
            </p>
            <p class="muted">Submitted {{ item.createdAt | date: 'mediumDate' }}</p>
          </article>
        }
      </section>
    }
  `,
})
export class SubmissionHistoryPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<SubmissionSummaryDto[]>([]);
  protected readonly enumLabel = enumLabel;

  async ngOnInit(): Promise<void> {
    try {
      const response = await this.apiClient.getMySubmissions();
      this.items.set(response.items);
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-account-security-page',
  imports: [DatePipe, JsonPipe],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Security & Privacy</p>
        <h1>Account controls</h1>
        <p class="lede">
          Data export and deletion requests are handled through the privacy module
          and soft-delete workflow.
        </p>
      </div>
    </section>

    <section class="section-grid">
      <article class="card">
        <h2>Account state</h2>
        @if (authStore.user(); as user) {
          <dl class="definition-list">
            <div><dt>Email</dt><dd>{{ user.email }}</dd></div>
            <div><dt>Role</dt><dd>{{ user.role }}</dd></div>
            <div><dt>Status</dt><dd>{{ user.status }}</dd></div>
            <div><dt>Email verified</dt><dd>{{ user.emailVerifiedAt ? 'Yes' : 'No' }}</dd></div>
            <div><dt>MFA</dt><dd>{{ user.mfaEnabled ? 'Enabled' : 'Disabled' }}</dd></div>
          </dl>
        }
      </article>

      <article class="card">
        <h2>Privacy actions</h2>
        <div class="stack">
          <button class="button secondary" type="button" (click)="exportData()">Export my data</button>
          <button class="button danger" type="button" (click)="requestDeletion()">Request account deletion</button>
        </div>
        @if (message()) {
          <p class="notice success">{{ message() }}</p>
        }
        @if (error()) {
          <p class="notice error">{{ error() }}</p>
        }
      </article>
    </section>

    <section class="card">
      <h2>Privacy requests</h2>
      @if (privacyRequests().length === 0) {
        <p class="muted">No privacy requests recorded.</p>
      } @else {
        <div class="stack">
          @for (request of privacyRequests(); track request.id) {
            <article class="subcard">
              <div class="inline-meta">
                <span class="status-badge">{{ enumLabel(request.type) }}</span>
                <span class="status-badge subtle">{{ enumLabel(request.status) }}</span>
              </div>
              <p class="muted">Requested {{ request.requestedAt | date: 'mediumDate' }}</p>
              @if (request.resolutionNote) {
                <p>{{ request.resolutionNote }}</p>
              }
            </article>
          }
        </div>
      }
    </section>

    @if (exportPayload()) {
      <section class="card prose-block">
        <h2>Latest export payload</h2>
        <pre>{{ exportPayload() | json }}</pre>
      </section>
    }
  `,
})
export class AccountSecurityPageComponent implements OnInit {
  protected readonly authStore = inject(AuthStore);
  private readonly apiClient = inject(ApiClient);

  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly exportPayload = signal<unknown | null>(null);
  protected readonly privacyRequests = signal<
    Array<{
      id: string;
      type: string;
      status: string;
      requestedAt: string;
      resolutionNote: string | null;
    }>
  >([]);
  protected readonly enumLabel = enumLabel;

  async ngOnInit(): Promise<void> {
    try {
      const response = await this.apiClient.getPrivacyRequests();
      this.privacyRequests.set(response.items);
    } catch {
      this.privacyRequests.set([]);
    }
  }

  protected async exportData(): Promise<void> {
    this.error.set(null);
    this.message.set(null);

    try {
      this.exportPayload.set(await this.apiClient.exportMyData());
      this.message.set('Export generated in JSON form below.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }

  protected async requestDeletion(): Promise<void> {
    this.error.set(null);
    this.message.set(null);

    try {
      await this.apiClient.createPrivacyRequest('DELETE_ACCOUNT');
      this.message.set('Deletion request created. An administrator must resolve it.');
      const response = await this.apiClient.getPrivacyRequests();
      this.privacyRequests.set(response.items);
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-mfa-setup-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">MFA</p>
        <h1>Authenticator setup</h1>
        <p class="lede">
          TOTP MFA is optional for standard users and required for moderator and admin roles.
        </p>
      </div>
    </section>

    <section class="split-layout">
      <article class="card">
        <h2>Provisioning</h2>
        <p class="muted">
          Generate a QR code, scan it with an authenticator application, then
          verify the setup with the current TOTP code.
        </p>
        <button class="button secondary" type="button" (click)="setup()" [disabled]="loading()">
          Generate setup material
        </button>

        @if (setupData(); as data) {
          <div class="stack">
            <img class="qr-code" [src]="data.qrCodeDataUrl" alt="MFA QR code" />
            <label class="field">
              <span>otpauth URI</span>
              <input [value]="data.otpauthUrl" readonly />
            </label>
            <div>
              <h3>Recovery codes</h3>
              <div class="chip-row">
                @for (code of data.recoveryCodes; track code) {
                  <span class="chip static">{{ code }}</span>
                }
              </div>
            </div>
          </div>
        }
      </article>

      <article class="card">
        <h2>Verify setup</h2>
        <form class="stack" [formGroup]="verifyForm" (ngSubmit)="verify()">
          <label class="field">
            <span>TOTP code</span>
            <input formControlName="code" autocomplete="one-time-code" />
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit" [disabled]="loading()">Verify MFA</button>
        </form>
      </article>
    </section>
  `,
})
export class MfaSetupPageComponent {
  private readonly apiClient = inject(ApiClient);
  private readonly authStore = inject(AuthStore);

  protected readonly setupData = signal<{
    otpauthUrl: string;
    qrCodeDataUrl: string;
    recoveryCodes: string[];
  } | null>(null);
  protected readonly verifyForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6)],
    }),
  });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected async setup(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      this.setupData.set(await this.apiClient.setupMfa());
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  protected async verify(): Promise<void> {
    if (this.verifyForm.invalid) {
      this.verifyForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.message.set(null);

    try {
      await this.apiClient.verifyMfaSetup(this.verifyForm.controls.code.getRawValue());
      await this.authStore.loadSession(true);
      this.message.set('MFA is now enabled for this account.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

interface SubmissionSearchCompany {
  id: string;
  name: string;
}
