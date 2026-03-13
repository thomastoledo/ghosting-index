import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  COMPANY_DISPUTE_CATEGORIES,
  COMPANY_RESPONSE_STATUSES,
  COMPANY_REP_VERIFICATION_METHODS,
  CompanySummaryDto,
} from '@ghosting-index/shared/types';
import { ApiClient } from '../api-client';
import { extractErrorMessage, toOptions } from '../page-utils';

@Component({
  standalone: true,
  selector: 'app-claim-company-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="auth-shell">
      <article class="card auth-card">
        <p class="eyebrow">Company Claim</p>
        <h1>Claim company page</h1>
        <form class="stack" [formGroup]="form" (ngSubmit)="claim()">
          <label class="field">
            <span>Verification method</span>
            <select formControlName="verificationMethod">
              @for (option of verificationMethodOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit">Submit claim</button>
        </form>
      </article>
    </section>
  `,
})
export class ClaimCompanyPageComponent {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly verificationMethodOptions = toOptions(COMPANY_REP_VERIFICATION_METHODS);
  protected readonly form = new FormGroup({
    verificationMethod: new FormControl(COMPANY_REP_VERIFICATION_METHODS[0], {
      nonNullable: true,
    }),
  });
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected async claim(): Promise<void> {
    const companyId = this.route.snapshot.paramMap.get('companyId');

    if (!companyId) {
      this.error.set('Company ID is missing');
      return;
    }

    this.error.set(null);
    this.message.set(null);

    try {
      await this.apiClient.claimCompany(companyId, this.form.controls.verificationMethod.getRawValue());
      this.message.set('Claim request submitted for internal verification.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-company-dashboard-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Company Representative</p>
        <h1>Representative workspace</h1>
        <p class="lede">
          Company representatives can claim pages, publish official responses,
          and submit internal disputes without exposing public free-text candidate content.
        </p>
      </div>
    </section>

    <section class="card">
      <form class="inline-form" (ngSubmit)="searchCompanies()">
        <label class="field grow">
          <span>Company search</span>
          <input [formControl]="queryControl" placeholder="Find a company page to manage" />
        </label>
        <button class="button secondary" type="submit">Search</button>
      </form>
    </section>

    <section class="list-stack">
      @for (company of companies(); track company.id) {
        <article class="card company-row">
          <div>
            <h2>{{ company.name }}</h2>
            <p class="muted">{{ company.isClaimed ? 'Claimed' : 'Unclaimed' }}</p>
          </div>
          <div class="actions">
            <a class="button secondary" [routerLink]="['/company', company.id, 'claim']">Claim</a>
            <a class="button secondary" [routerLink]="['/company', company.id, 'respond']">Respond</a>
            <a class="button secondary" [routerLink]="['/company', company.id, 'dispute']">Open dispute</a>
          </div>
        </article>
      }
    </section>
  `,
})
export class CompanyDashboardPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly queryControl = new FormControl('', { nonNullable: true });
  protected readonly companies = signal<CompanySummaryDto[]>([]);

  async ngOnInit(): Promise<void> {
    await this.searchCompanies();
  }

  protected async searchCompanies(): Promise<void> {
    const result = await this.apiClient.searchCompanies(this.queryControl.getRawValue());
    this.companies.set(result.items);
  }
}

@Component({
  standalone: true,
  selector: 'app-company-response-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="auth-shell">
      <article class="card auth-card">
        <p class="eyebrow">Official Response</p>
        <h1>Submit controlled company response</h1>
        <form class="stack" [formGroup]="form" (ngSubmit)="submit()">
          <label class="field">
            <span>Status</span>
            <select formControlName="status">
              @for (option of responseStatusOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>Response body</span>
            <textarea formControlName="body" rows="6"></textarea>
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit">Publish response</button>
        </form>
      </article>
    </section>
  `,
})
export class CompanyResponsePageComponent {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly responseStatusOptions = toOptions(COMPANY_RESPONSE_STATUSES);
  protected readonly form = new FormGroup({
    status: new FormControl(COMPANY_RESPONSE_STATUSES[1], { nonNullable: true }),
    body: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(1000)],
    }),
  });
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected async submit(): Promise<void> {
    const companyId = this.route.snapshot.paramMap.get('companyId');

    if (!companyId) {
      this.error.set('Company ID is missing');
      return;
    }

    this.error.set(null);
    this.message.set(null);

    try {
      const value = this.form.getRawValue();
      await this.apiClient.createCompanyResponse(companyId, value);
      this.message.set('Official response submitted.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-company-dispute-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="auth-shell">
      <article class="card auth-card">
        <p class="eyebrow">Dispute</p>
        <h1>Open company dispute</h1>
        <form class="stack" [formGroup]="form" (ngSubmit)="submit()">
          <label class="field">
            <span>Category</span>
            <select formControlName="category">
              @for (option of disputeCategoryOptions; track option.value) {
                <option [value]="option.value">{{ option.label }}</option>
              }
            </select>
          </label>
          <label class="field">
            <span>Submission ID</span>
            <input formControlName="submissionId" />
          </label>
          <label class="field">
            <span>Snapshot ID</span>
            <input formControlName="snapshotId" />
          </label>
          <label class="field">
            <span>Description</span>
            <textarea formControlName="description" rows="6"></textarea>
          </label>
          @if (error()) {
            <p class="notice error">{{ error() }}</p>
          }
          @if (message()) {
            <p class="notice success">{{ message() }}</p>
          }
          <button class="button" type="submit">Submit dispute</button>
        </form>
      </article>
    </section>
  `,
})
export class CompanyDisputePageComponent {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly disputeCategoryOptions = toOptions(COMPANY_DISPUTE_CATEGORIES);
  protected readonly form = new FormGroup({
    category: new FormControl(COMPANY_DISPUTE_CATEGORIES[0], { nonNullable: true }),
    submissionId: new FormControl('', { nonNullable: true }),
    snapshotId: new FormControl('', { nonNullable: true }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(2000)],
    }),
  });
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);

  protected async submit(): Promise<void> {
    const companyId = this.route.snapshot.paramMap.get('companyId');

    if (!companyId) {
      this.error.set('Company ID is missing');
      return;
    }

    this.error.set(null);
    this.message.set(null);

    try {
      const value = this.form.getRawValue();
      await this.apiClient.createCompanyDispute(companyId, {
        ...value,
        submissionId: value.submissionId.trim() || undefined,
        snapshotId: value.snapshotId.trim() || undefined,
      });
      this.message.set('Dispute submitted for internal review.');
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }
}
