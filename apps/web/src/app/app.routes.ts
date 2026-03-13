import { Route } from '@angular/router';
import {
  AuditLogsPageComponent,
  CompanyManagementPageComponent,
  DisputeManagementPageComponent,
  ModerationQueuePageComponent,
  ModerationReviewPageComponent,
} from './pages/admin-pages';
import {
  LoginPageComponent,
  RegisterPageComponent,
  ResetPasswordPageComponent,
  VerifyEmailPageComponent,
} from './pages/auth-pages';
import {
  ClaimCompanyPageComponent,
  CompanyDashboardPageComponent,
  CompanyDisputePageComponent,
  CompanyResponsePageComponent,
} from './pages/company-pages';
import {
  CompanyProfilePageComponent,
  CompanySearchPageComponent,
  HomePageComponent,
  LegalDocumentPageComponent,
  MethodologyPageComponent,
} from './pages/public-pages';
import {
  AccountSecurityPageComponent,
  DashboardPageComponent,
  MfaSetupPageComponent,
  SubmissionFormPageComponent,
  SubmissionHistoryPageComponent,
} from './pages/user-pages';
import { requireAuthGuard, requireRoleGuard } from './route-guards';

export const appRoutes: Route[] = [
  { path: '', component: HomePageComponent },
  { path: 'companies', component: CompanySearchPageComponent },
  { path: 'companies/:slug', component: CompanyProfilePageComponent },
  { path: 'methodology', component: MethodologyPageComponent },
  { path: 'legal/:key', component: LegalDocumentPageComponent },
  { path: 'auth/login', component: LoginPageComponent },
  { path: 'auth/register', component: RegisterPageComponent },
  { path: 'auth/verify-email', component: VerifyEmailPageComponent },
  { path: 'auth/reset-password', component: ResetPasswordPageComponent },
  { path: 'dashboard', component: DashboardPageComponent, canActivate: [requireAuthGuard] },
  { path: 'submissions/new', component: SubmissionFormPageComponent, canActivate: [requireAuthGuard] },
  { path: 'submissions/history', component: SubmissionHistoryPageComponent, canActivate: [requireAuthGuard] },
  { path: 'account/security', component: AccountSecurityPageComponent, canActivate: [requireAuthGuard] },
  { path: 'account/mfa', component: MfaSetupPageComponent, canActivate: [requireAuthGuard] },
  {
    path: 'admin/moderation',
    component: ModerationQueuePageComponent,
    canActivate: [requireRoleGuard(['ADMIN', 'MODERATOR'])],
  },
  {
    path: 'admin/moderation/:submissionId',
    component: ModerationReviewPageComponent,
    canActivate: [requireRoleGuard(['ADMIN', 'MODERATOR'])],
  },
  {
    path: 'admin/companies',
    component: CompanyManagementPageComponent,
    canActivate: [requireRoleGuard(['ADMIN', 'MODERATOR'])],
  },
  {
    path: 'admin/audit',
    component: AuditLogsPageComponent,
    canActivate: [requireRoleGuard(['ADMIN'])],
  },
  {
    path: 'admin/disputes',
    component: DisputeManagementPageComponent,
    canActivate: [requireRoleGuard(['ADMIN', 'MODERATOR', 'COMPANY_REPRESENTATIVE'])],
  },
  {
    path: 'company/dashboard',
    component: CompanyDashboardPageComponent,
    canActivate: [requireRoleGuard(['COMPANY_REPRESENTATIVE', 'ADMIN'])],
  },
  {
    path: 'company/:companyId/claim',
    component: ClaimCompanyPageComponent,
    canActivate: [requireAuthGuard],
  },
  {
    path: 'company/:companyId/respond',
    component: CompanyResponsePageComponent,
    canActivate: [requireRoleGuard(['COMPANY_REPRESENTATIVE', 'ADMIN'])],
  },
  {
    path: 'company/:companyId/dispute',
    component: CompanyDisputePageComponent,
    canActivate: [requireRoleGuard(['COMPANY_REPRESENTATIVE', 'ADMIN'])],
  },
  { path: '**', redirectTo: '' },
];
