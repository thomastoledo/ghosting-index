import { HttpClient, HttpInterceptorFn, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type {
  AuditLogDto,
  AuthSessionDto,
  CompanySummaryDto,
  LegalDocumentDto,
  ModerationQueueItemDto,
  PaginatedResponse,
  PrivacyRequestDto,
  PublicCompanyProfileDto,
  SubmissionSummaryDto,
} from '@ghosting-index/shared/types';

export function readCookie(name: string): string | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const cookie = document.cookie
    .split(';')
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.split('=').slice(1).join('=')) : null;
}

export const csrfInterceptor: HttpInterceptorFn = (request, next) => {
  const csrfToken = readCookie('gi_csrf');
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method);
  const cloned = request.clone({
    withCredentials: true,
    setHeaders: isMutation && csrfToken ? { 'x-csrf-token': csrfToken } : {},
  });

  return next(cloned);
};

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);

  async getSession(): Promise<AuthSessionDto> {
    return firstValueFrom(this.http.get<AuthSessionDto>('/api/v1/auth/me'));
  }

  async register(payload: { email: string; password: string }): Promise<void> {
    await firstValueFrom(this.http.post('/api/v1/auth/register', payload));
  }

  async login(payload: {
    email: string;
    password: string;
    totpCode?: string;
  }): Promise<AuthSessionDto> {
    return firstValueFrom(
      this.http.post<AuthSessionDto>('/api/v1/auth/login', payload),
    );
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post('/api/v1/auth/logout', {}));
  }

  async verifyEmail(token: string): Promise<void> {
    await firstValueFrom(
      this.http.post('/api/v1/auth/verify-email', { token }),
    );
  }

  async requestPasswordReset(email: string): Promise<void> {
    await firstValueFrom(
      this.http.post('/api/v1/auth/request-password-reset', { email }),
    );
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    await firstValueFrom(
      this.http.post('/api/v1/auth/reset-password', { token, newPassword }),
    );
  }

  async setupMfa(): Promise<{
    otpauthUrl: string;
    qrCodeDataUrl: string;
    recoveryCodes: string[];
  }> {
    return firstValueFrom(
      this.http.post<{
        otpauthUrl: string;
        qrCodeDataUrl: string;
        recoveryCodes: string[];
      }>('/api/v1/auth/mfa/setup', {}),
    );
  }

  async verifyMfaSetup(code: string): Promise<void> {
    await firstValueFrom(
      this.http.post('/api/v1/auth/mfa/verify-setup', { code }),
    );
  }

  async searchCompanies(query = '', page = 1): Promise<PaginatedResponse<CompanySummaryDto>> {
    let params = new HttpParams().set('page', String(page)).set('pageSize', '10');

    if (query) {
      params = params.set('q', query);
    }

    return firstValueFrom(
      this.http.get<PaginatedResponse<CompanySummaryDto>>('/api/v1/companies', {
        params,
      }),
    );
  }

  async getCompany(slug: string): Promise<PublicCompanyProfileDto> {
    return firstValueFrom(
      this.http.get<PublicCompanyProfileDto>(`/api/v1/companies/${slug}`),
    );
  }

  async getLegalDocument(key: string): Promise<LegalDocumentDto> {
    return firstValueFrom(this.http.get<LegalDocumentDto>(`/api/v1/legal/${key}`));
  }

  async createSubmission(payload: Record<string, unknown>) {
    return firstValueFrom(this.http.post('/api/v1/submissions', payload));
  }

  async getMySubmissions(): Promise<PaginatedResponse<SubmissionSummaryDto>> {
    return firstValueFrom(
      this.http.get<PaginatedResponse<SubmissionSummaryDto>>(
        '/api/v1/submissions/me',
      ),
    );
  }

  async getModerationQueue(): Promise<PaginatedResponse<ModerationQueueItemDto>> {
    return firstValueFrom(
      this.http.get<PaginatedResponse<ModerationQueueItemDto>>('/api/v1/moderation/queue'),
    );
  }

  async getModerationSubmission(id: string) {
    return firstValueFrom(this.http.get(`/api/v1/moderation/submissions/${id}`));
  }

  async reviewModeration(id: string, payload: Record<string, unknown>) {
    return firstValueFrom(
      this.http.post(`/api/v1/moderation/submissions/${id}/reviews`, payload),
    );
  }

  async getCompanyManagement(): Promise<PaginatedResponse<Record<string, unknown>>> {
    return firstValueFrom(
      this.http.get<PaginatedResponse<Record<string, unknown>>>(
        '/api/v1/companies/admin/management',
      ),
    );
  }

  async getClaimRequests(): Promise<PaginatedResponse<Record<string, unknown>>> {
    return firstValueFrom(
      this.http.get<PaginatedResponse<Record<string, unknown>>>(
        '/api/v1/companies/admin/claims',
      ),
    );
  }

  async approveClaim(representativeId: string) {
    return firstValueFrom(
      this.http.post(`/api/v1/companies/admin/claims/${representativeId}/approve`, {}),
    );
  }

  async getDisputes(): Promise<PaginatedResponse<Record<string, unknown>>> {
    return firstValueFrom(
      this.http.get<PaginatedResponse<Record<string, unknown>>>(
        '/api/v1/companies/admin/disputes',
      ),
    );
  }

  async getAuditLogs(): Promise<PaginatedResponse<AuditLogDto>> {
    return firstValueFrom(
      this.http.get<PaginatedResponse<AuditLogDto>>('/api/v1/audit'),
    );
  }

  async claimCompany(companyId: string, verificationMethod: string) {
    return firstValueFrom(
      this.http.post(`/api/v1/companies/${companyId}/claim`, {
        verificationMethod,
      }),
    );
  }

  async createCompanyDispute(companyId: string, payload: Record<string, unknown>) {
    return firstValueFrom(
      this.http.post(`/api/v1/companies/${companyId}/disputes`, payload),
    );
  }

  async createCompanyResponse(companyId: string, payload: Record<string, unknown>) {
    return firstValueFrom(
      this.http.post(`/api/v1/companies/${companyId}/responses`, payload),
    );
  }

  async recomputeSnapshot(companyId: string) {
    return firstValueFrom(
      this.http.post(`/api/v1/companies/${companyId}/recompute-snapshot`, {}),
    );
  }

  async createPrivacyRequest(type: string): Promise<void> {
    await firstValueFrom(
      this.http.post('/api/v1/privacy/requests', {
        type,
      }),
    );
  }

  async getPrivacyRequests(): Promise<PaginatedResponse<PrivacyRequestDto>> {
    return firstValueFrom(
      this.http.get<PaginatedResponse<PrivacyRequestDto>>(
        '/api/v1/privacy/requests/me',
      ),
    );
  }

  async exportMyData() {
    return firstValueFrom(this.http.get('/api/v1/privacy/export'));
  }
}
