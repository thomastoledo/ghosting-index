import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CompanySnapshotDto,
  CompanySummaryDto,
  LegalDocumentDto,
  PaginatedResponse,
  PublicCompanyProfileDto,
} from '@ghosting-index/shared/types';
import {
  METHODOLOGY_DISCLAIMER,
  PUBLIC_DISCLAIMER,
  SUBMISSION_PRIVACY_WARNING,
} from '@ghosting-index/shared/constants';
import { ApiClient } from '../api-client';
import { enumLabel, extractErrorMessage, legalDocumentLinks } from '../page-utils';

@Component({
  standalone: true,
  selector: 'app-home-page',
  imports: [RouterLink],
  template: `
    <section class="hero">
      <p class="eyebrow">Structured Observatory</p>
      <h1>Recruitment process quality, published only as moderated aggregate data.</h1>
      <p class="lede">
        Ghosting Index is designed to reduce legal and defamation risk. The MVP
        accepts structured submissions, private evidence, and internal moderation
        review. Public pages show statistics only.
      </p>
      <div class="actions">
        <a class="button" routerLink="/companies">Browse companies</a>
        <a class="button secondary" routerLink="/submissions/new">Submit a structured experience</a>
      </div>
    </section>

    <section class="section-grid">
      <article class="card">
        <h2>Publication rules</h2>
        <p>{{ publicDisclaimer }}</p>
        <ul class="clean-list">
          <li>No public free-text candidate reviews.</li>
          <li>No recruiter names or public evidence files.</li>
          <li>No publication below sample-size thresholds.</li>
        </ul>
      </article>

      <article class="card">
        <h2>Submission safeguards</h2>
        <p>{{ privacyWarning }}</p>
        <ul class="clean-list">
          <li>Email verification required before submission.</li>
          <li>Evidence access restricted to moderators and admins.</li>
          <li>Moderation decisions and evidence access are audited.</li>
        </ul>
      </article>

      <article class="card">
        <h2>Methodology discipline</h2>
        <p>{{ methodologyDisclaimer }}</p>
        <ul class="clean-list">
          <li>Rolling-window snapshots with stored methodology version.</li>
          <li>Response rate, ghosting rate, feedback, transparency, burden.</li>
          <li>Confidence level tied to moderated verified sample size.</li>
        </ul>
      </article>
    </section>

    <section class="card">
      <h2>Governance documents</h2>
      <div class="inline-links">
        @for (link of documentLinks; track link.path) {
          <a [routerLink]="link.path">{{ link.label }}</a>
        }
      </div>
    </section>
  `,
})
export class HomePageComponent {
  protected readonly publicDisclaimer = PUBLIC_DISCLAIMER;
  protected readonly privacyWarning = SUBMISSION_PRIVACY_WARNING;
  protected readonly methodologyDisclaimer = METHODOLOGY_DISCLAIMER;
  protected readonly documentLinks = legalDocumentLinks;
}

@Component({
  standalone: true,
  selector: 'app-company-search-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Public Data</p>
        <h1>Company search</h1>
        <p class="lede">
          Public pages never expose submission-level details. They show aggregated,
          moderated, and sample-size-constrained statistics only.
        </p>
      </div>
    </section>

    <section class="card">
      <form class="inline-form" (ngSubmit)="search()">
        <label class="field grow">
          <span>Company name</span>
          <input [formControl]="queryControl" placeholder="Search by company name" />
        </label>
        <button class="button" type="submit" [disabled]="loading()">Search</button>
      </form>
      @if (error()) {
        <p class="notice error">{{ error() }}</p>
      }
    </section>

    <section class="list-stack">
      @if (loading()) {
        <article class="card"><p>Loading companies…</p></article>
      } @else if (results().items.length === 0) {
        <article class="card"><p>No companies matched the current search.</p></article>
      } @else {
        @for (company of results().items; track company.id) {
          <article class="card company-row">
            <div>
              <h2>{{ company.name }}</h2>
              <p class="muted">
                {{ company.countryCode || 'Country not declared' }}
                · {{ company.isClaimed ? 'Claimed' : 'Unclaimed' }}
              </p>
              @if (company.latestSnapshot; as snapshot) {
                <p class="muted">
                  Ghosting Index {{ snapshot.finalIndex }}/100 ·
                  {{ snapshot.label }} · Sample {{ snapshot.sampleSize }}
                </p>
              } @else {
                <p class="muted">Insufficient moderated data for publication.</p>
              }
            </div>
            <a class="button secondary" [routerLink]="['/companies', company.slug]">
              View profile
            </a>
          </article>
        }
      }
    </section>
  `,
})
export class CompanySearchPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly queryControl = new FormControl('', { nonNullable: true });
  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly results = signal<PaginatedResponse<CompanySummaryDto>>({
    items: [],
    meta: {
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    },
  });

  async ngOnInit(): Promise<void> {
    await this.search();
  }

  protected async search(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      this.results.set(await this.apiClient.searchCompanies(this.queryControl.getRawValue()));
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-company-profile-page',
  imports: [DatePipe],
  template: `
    @if (loading()) {
      <section class="card"><p>Loading company profile…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else if (profile(); as profileValue) {
      <section class="page-header">
        <div>
          <p class="eyebrow">Public Company Profile</p>
          <h1>{{ profileValue.company.name }}</h1>
          <p class="lede">
            {{ profileValue.disclaimer }}
          </p>
        </div>
        <div class="page-header-aside">
          <span class="status-badge">
            {{ profileValue.company.isClaimed ? 'Claimed company' : 'Unclaimed company' }}
          </span>
          @if (profileValue.company.website) {
            <a [href]="profileValue.company.website" target="_blank" rel="noreferrer">
              {{ profileValue.company.website }}
            </a>
          }
        </div>
      </section>

      @if (profileValue.insufficientData || !profileValue.snapshot) {
        <section class="card">
          <h2>Insufficient data</h2>
          <p>
            This company does not yet meet the moderated sample threshold required
            for public score publication.
          </p>
        </section>
      } @else {
        <section class="metric-grid">
          @for (metric of metrics(); track metric.label) {
            <article class="metric">
              <p class="metric-label">{{ metric.label }}</p>
              <strong>{{ metric.value }}</strong>
            </article>
          }
        </section>
      }

      <section class="card">
        <h2>Methodology notes</h2>
        <p>
          Snapshot version {{ profileValue.snapshot?.methodologyVersion || 'n/a' }}
          computed on {{ profileValue.snapshot?.computedAt | date: 'mediumDate' }}.
        </p>
        <p>{{ methodologyDisclaimer }}</p>
      </section>

      <section class="card">
        <h2>Official company responses</h2>
        @if (profileValue.responses.length === 0) {
          <p class="muted">No public company responses are currently published.</p>
        } @else {
          <div class="stack">
            @for (response of profileValue.responses; track response.id) {
              <article class="subcard">
                <div class="inline-meta">
                  <span class="status-badge">{{ enumLabel(response.status) }}</span>
                  <span>{{ response.createdAt | date: 'mediumDate' }}</span>
                </div>
                <p>{{ response.body }}</p>
              </article>
            }
          </div>
        }
      </section>
    }
  `,
})
export class CompanyProfilePageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly profile = signal<PublicCompanyProfileDto | null>(null);
  protected readonly methodologyDisclaimer = METHODOLOGY_DISCLAIMER;
  protected readonly enumLabel = enumLabel;
  protected readonly metrics = computed(() => this.buildMetrics(this.profile()?.snapshot ?? null));

  async ngOnInit(): Promise<void> {
    const slug = this.route.snapshot.paramMap.get('slug');

    if (!slug) {
      this.error.set('Company slug is missing');
      this.loading.set(false);
      return;
    }

    try {
      this.profile.set(await this.apiClient.getCompany(slug));
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private buildMetrics(snapshot: CompanySnapshotDto | null) {
    if (!snapshot) {
      return [];
    }

    return [
      { label: 'Ghosting Index', value: `${snapshot.finalIndex}/100` },
      { label: 'Label', value: enumLabel(snapshot.label) },
      { label: 'Confidence', value: enumLabel(snapshot.confidenceLevel) },
      { label: 'Response rate', value: `${snapshot.responseRate}%` },
      { label: 'Ghosting rate', value: `${snapshot.ghostingRate}%` },
      { label: 'Median response', value: `${snapshot.medianResponseDays} days` },
      { label: 'Feedback rate', value: `${snapshot.feedbackRate}%` },
      { label: 'Transparency', value: `${snapshot.transparencyRate}%` },
      { label: 'Process burden', value: `${snapshot.burdenScore}` },
      { label: 'Validated sample', value: `${snapshot.verifiedSampleSize}` },
    ];
  }
}

@Component({
  standalone: true,
  selector: 'app-methodology-page',
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Methodology</p>
        <h1>Versioned scoring configuration</h1>
        <p class="lede">
          The public methodology is served by the backend so each published
          snapshot can remain linked to the version that computed it.
        </p>
      </div>
    </section>

    @if (loading()) {
      <section class="card"><p>Loading methodology…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else if (document(); as doc) {
      <section class="card prose-block">
        <p class="muted">Version {{ doc.version }}</p>
        <pre>{{ doc.content }}</pre>
      </section>
    }
  `,
})
export class MethodologyPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly document = signal<LegalDocumentDto | null>(null);

  async ngOnInit(): Promise<void> {
    try {
      this.document.set(await this.apiClient.getLegalDocument('methodology'));
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-legal-document-page',
  imports: [RouterLink],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Legal</p>
        <h1>{{ document()?.title || 'Legal document' }}</h1>
        <p class="lede">Operational policy, terms, and privacy material for the MVP.</p>
      </div>
      <div class="inline-links">
        @for (link of documentLinks; track link.path) {
          <a [routerLink]="link.path">{{ link.label }}</a>
        }
      </div>
    </section>

    @if (loading()) {
      <section class="card"><p>Loading document…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else if (document(); as doc) {
      <section class="card prose-block">
        <p class="muted">Version {{ doc.version }}</p>
        <pre>{{ doc.content }}</pre>
      </section>
    }
  `,
})
export class LegalDocumentPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly document = signal<LegalDocumentDto | null>(null);
  protected readonly documentLinks = legalDocumentLinks;

  async ngOnInit(): Promise<void> {
    const key = this.route.snapshot.paramMap.get('key') as LegalDocumentDto['key'] | null;

    if (!key) {
      this.error.set('Document key is missing');
      this.loading.set(false);
      return;
    }

    try {
      this.document.set(await this.apiClient.getLegalDocument(key));
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
