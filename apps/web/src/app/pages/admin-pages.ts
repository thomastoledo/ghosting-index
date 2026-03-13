import { DatePipe, JsonPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  AuditLogDto,
  ModerationQueueItemDto,
  MODERATION_DECISIONS,
  MODERATION_REASON_CODES,
} from '@ghosting-index/shared/types';
import { ApiClient } from '../api-client';
import { enumLabel, extractErrorMessage, toOptions } from '../page-utils';

interface ModerationSubmissionDetail {
  id: string;
  company?: { name?: string };
  user?: { email?: string };
  finalStatus?: string;
  moderationStatus?: string;
  evidenceStatus?: string;
  evidences?: Array<{
    id: string;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    scanStatus: string;
  }>;
}

interface ClaimRequestView {
  id: string;
  company?: { name?: string };
  user?: { email?: string };
}

interface ManagedCompanyView {
  id: string;
  name: string;
  isClaimed: boolean;
  representatives?: unknown[];
}

interface DisputeView {
  id: string;
  status: string;
  category: string;
  description: string;
  company?: { name?: string };
}

@Component({
  standalone: true,
  selector: 'app-moderation-queue-page',
  imports: [DatePipe],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Moderation</p>
        <h1>Queue</h1>
        <p class="lede">
          Submissions enter moderation immediately and only accepted submissions
          may influence public snapshots.
        </p>
      </div>
    </section>

    @if (loading()) {
      <section class="card"><p>Loading moderation queue…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else {
      <section class="list-stack">
        @for (item of items(); track item.id) {
          <article class="card">
            <div class="inline-meta">
              <span class="status-badge">{{ enumLabel(item.moderationStatus) }}</span>
              <span class="status-badge subtle">Risk {{ item.riskScore }}</span>
            </div>
            <h2>{{ item.companyName }}</h2>
            <p class="muted">
              Evidence {{ enumLabel(item.evidenceStatus) }} · Legal {{ enumLabel(item.legalEscalationState) }}
            </p>
            <p class="muted">Created {{ item.createdAt | date: 'mediumDate' }}</p>
            <a class="button secondary" [attr.href]="'/admin/moderation/' + item.id">Open review</a>
          </article>
        }
      </section>
    }
  `,
})
export class ModerationQueuePageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<ModerationQueueItemDto[]>([]);
  protected readonly enumLabel = enumLabel;

  async ngOnInit(): Promise<void> {
    try {
      const response = await this.apiClient.getModerationQueue();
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
  selector: 'app-moderation-review-page',
  imports: [JsonPipe, ReactiveFormsModule],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Moderation Review</p>
        <h1>Submission detail</h1>
      </div>
    </section>

    @if (loading()) {
      <section class="card"><p>Loading submission…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else if (detail(); as detailValue) {
      <section class="split-layout">
        <article class="card">
          <h2>Submission</h2>
          <dl class="definition-list">
            <div><dt>ID</dt><dd>{{ detailValue.id }}</dd></div>
            <div><dt>Company</dt><dd>{{ detailValue.company?.name }}</dd></div>
            <div><dt>User</dt><dd>{{ detailValue.user?.email }}</dd></div>
            <div><dt>Final status</dt><dd>{{ enumLabel(detailValue.finalStatus) }}</dd></div>
            <div><dt>Moderation</dt><dd>{{ enumLabel(detailValue.moderationStatus) }}</dd></div>
            <div><dt>Evidence</dt><dd>{{ enumLabel(detailValue.evidenceStatus) }}</dd></div>
          </dl>
          <div class="stack">
            <h3>Evidence files</h3>
            @if (detailValue.evidences?.length === 0) {
              <p class="muted">No private evidence attached.</p>
            } @else {
              @for (evidence of detailValue.evidences; track evidence.id) {
                <article class="subcard">
                  <p>{{ evidence.originalFilename }}</p>
                  <p class="muted">
                    {{ evidence.mimeType }} · {{ evidence.fileSize }} bytes ·
                    scan {{ enumLabel(evidence.scanStatus) }}
                  </p>
                </article>
              }
            }
          </div>
        </article>

        <article class="card">
          <h2>Decision</h2>
          <form class="stack" [formGroup]="form" (ngSubmit)="review()">
            <label class="field">
              <span>Decision</span>
              <select formControlName="decision">
                @for (option of decisionOptions; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            </label>
            <label class="field">
              <span>Reason code</span>
              <select formControlName="reasonCode">
                @for (option of reasonOptions; track option.value) {
                  <option [value]="option.value">{{ option.label }}</option>
                }
              </select>
            </label>
            <label class="field">
              <span>Internal comment</span>
              <textarea formControlName="internalComment" rows="5"></textarea>
            </label>
            @if (message()) {
              <p class="notice success">{{ message() }}</p>
            }
            @if (error()) {
              <p class="notice error">{{ error() }}</p>
            }
            <button class="button" type="submit">Record moderation decision</button>
          </form>
        </article>
      </section>

      <section class="card prose-block">
        <h2>Raw review context</h2>
        <pre>{{ detailValue | json }}</pre>
      </section>
    }
  `,
})
export class ModerationReviewPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly detail = signal<ModerationSubmissionDetail | null>(null);
  protected readonly enumLabel = enumLabel;
  protected readonly decisionOptions = toOptions(MODERATION_DECISIONS);
  protected readonly reasonOptions = toOptions(MODERATION_REASON_CODES);
  protected readonly form = new FormGroup({
    decision: new FormControl(MODERATION_DECISIONS[0], { nonNullable: true }),
    reasonCode: new FormControl(MODERATION_REASON_CODES[0], { nonNullable: true }),
    internalComment: new FormControl('', { nonNullable: true }),
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected async review(): Promise<void> {
    const submissionId = this.route.snapshot.paramMap.get('submissionId');

    if (!submissionId) {
      this.error.set('Submission ID is missing');
      return;
    }

    this.error.set(null);
    this.message.set(null);

    try {
      const value = this.form.getRawValue();
      await this.apiClient.reviewModeration(submissionId, {
        ...value,
        internalComment: value.internalComment.trim() || undefined,
      });
      this.message.set('Moderation decision recorded.');
      await this.load();
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }

  private async load(): Promise<void> {
    const submissionId = this.route.snapshot.paramMap.get('submissionId');

    if (!submissionId) {
      this.error.set('Submission ID is missing');
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    try {
      this.detail.set(
        (await this.apiClient.getModerationSubmission(
          submissionId,
        )) as ModerationSubmissionDetail,
      );
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-company-management-page',
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Admin Controls</p>
        <h1>Company management</h1>
        <p class="lede">
          Claim approvals, moderation-aware company state, and manual snapshot recomputation.
        </p>
      </div>
    </section>

    @if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    }
    @if (message()) {
      <section class="card"><p class="notice success">{{ message() }}</p></section>
    }

    <section class="split-layout">
      <article class="card">
        <h2>Pending claim requests</h2>
        @if (claimRequests().length === 0) {
          <p class="muted">No pending claim requests.</p>
        } @else {
          <div class="stack">
            @for (claim of claimRequests(); track claim.id) {
              <article class="subcard">
                <p><strong>{{ claim.company?.name }}</strong></p>
                <p class="muted">{{ claim.user?.email }}</p>
                <button class="button secondary" type="button" (click)="approveClaim(claim.id)">
                  Approve claim
                </button>
              </article>
            }
          </div>
        }
      </article>

      <article class="card">
        <h2>Managed companies</h2>
        <div class="stack">
          @for (company of companies(); track company.id) {
            <article class="subcard">
              <p><strong>{{ company.name }}</strong></p>
              <p class="muted">
                {{ company.isClaimed ? 'Claimed' : 'Unclaimed' }}
                · Representatives {{ company.representatives?.length || 0 }}
              </p>
              <button class="button secondary" type="button" (click)="recompute(company.id)">
                Recompute snapshot
              </button>
            </article>
          }
        </div>
      </article>
    </section>
  `,
})
export class CompanyManagementPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly error = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly claimRequests = signal<ClaimRequestView[]>([]);
  protected readonly companies = signal<ManagedCompanyView[]>([]);

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  protected async approveClaim(representativeId: string): Promise<void> {
    this.error.set(null);
    this.message.set(null);

    try {
      await this.apiClient.approveClaim(representativeId);
      this.message.set('Claim request approved.');
      await this.load();
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }

  protected async recompute(companyId: string): Promise<void> {
    this.error.set(null);
    this.message.set(null);

    try {
      await this.apiClient.recomputeSnapshot(companyId);
      this.message.set('Snapshot recomputation triggered.');
      await this.load();
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }

  private async load(): Promise<void> {
    try {
      const [claims, companies] = await Promise.all([
        this.apiClient.getClaimRequests(),
        this.apiClient.getCompanyManagement(),
      ]);
      this.claimRequests.set(claims.items as unknown as ClaimRequestView[]);
      this.companies.set(companies.items as unknown as ManagedCompanyView[]);
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    }
  }
}

@Component({
  standalone: true,
  selector: 'app-audit-logs-page',
  imports: [DatePipe],
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Audit</p>
        <h1>Immutable-ish trail</h1>
        <p class="lede">
          Sensitive actions such as moderation, disputes, role assignments, and evidence access are logged.
        </p>
      </div>
    </section>

    @if (loading()) {
      <section class="card"><p>Loading audit trail…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else {
      <section class="list-stack">
        @for (log of items(); track log.id) {
          <article class="card">
            <div class="inline-meta">
              <span class="status-badge">{{ log.actionType }}</span>
              <span>{{ log.createdAt | date: 'medium' }}</span>
            </div>
            <p class="muted">
              Actor {{ log.actorUserId || 'system' }} · {{ log.entityType }} · {{ log.entityId || 'n/a' }}
            </p>
          </article>
        }
      </section>
    }
  `,
})
export class AuditLogsPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly items = signal<AuditLogDto[]>([]);

  async ngOnInit(): Promise<void> {
    try {
      const response = await this.apiClient.getAuditLogs();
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
  selector: 'app-dispute-management-page',
  template: `
    <section class="page-header">
      <div>
        <p class="eyebrow">Disputes</p>
        <h1>Company dispute management</h1>
        <p class="lede">
          Disputes remain internal and do not create public free-text content.
        </p>
      </div>
    </section>

    @if (loading()) {
      <section class="card"><p>Loading disputes…</p></section>
    } @else if (error()) {
      <section class="card"><p class="notice error">{{ error() }}</p></section>
    } @else if (disputes().length === 0) {
      <section class="card"><p>No disputes currently in scope.</p></section>
    } @else {
      <section class="list-stack">
        @for (dispute of disputes(); track dispute.id) {
          <article class="card">
            <div class="inline-meta">
              <span class="status-badge">{{ enumLabel(dispute.status) }}</span>
              <span class="status-badge subtle">{{ enumLabel(dispute.category) }}</span>
            </div>
            <h2>{{ dispute.company?.name }}</h2>
            <p>{{ dispute.description }}</p>
          </article>
        }
      </section>
    }
  `,
})
export class DisputeManagementPageComponent implements OnInit {
  private readonly apiClient = inject(ApiClient);

  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly disputes = signal<DisputeView[]>([]);
  protected readonly enumLabel = enumLabel;

  async ngOnInit(): Promise<void> {
    try {
      const response = await this.apiClient.getDisputes();
      this.disputes.set(response.items as unknown as DisputeView[]);
    } catch (error) {
      this.error.set(extractErrorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
