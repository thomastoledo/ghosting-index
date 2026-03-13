# ghosting-index

`ghosting-index` is a production-oriented Nx monorepo for a structured observatory of recruitment process quality. It is deliberately not a wall of shame. Public output is limited to moderated, aggregated statistics and never exposes free-text candidate reviews, recruiter identities, or raw evidence.

## Stack

- Monorepo: Nx + pnpm
- Frontend: Angular standalone app in `apps/web`
- Backend: NestJS REST API in `apps/api`
- Database: PostgreSQL
- ORM: Prisma 7 with SQL migration files
- Auth: local PostgreSQL-backed auth, Argon2id, secure cookies, refresh rotation, TOTP MFA
- Testing: Jest for server libs and API e2e, Angular unit test target for web
- Local infra: Docker Compose for PostgreSQL and Mailpit

## Product posture

This MVP is built to reduce legal, privacy, and defamation risk:

- No public free-text reviews
- No public recruiter names
- No public screenshots or raw evidence
- Public company pages show aggregated metrics only
- Submission requires authentication and verified email
- Moderation happens before publication eligibility
- Evidence is private, optional, restricted, and audited
- Company responses and disputes remain controlled and internal-first
- Scores are hidden below the minimum validated sample threshold

## Local auth strategy

The MVP uses local authentication with PostgreSQL instead of an external identity provider.

Reasons:

- It keeps the privacy boundary and data location simpler during MVP.
- It allows product-specific flows like moderation gating, company claims, and future privacy/KYC extensions without coupling core business logic to a third-party auth vendor.
- It reduces early vendor lock-in while still supporting a later migration to an external IdP if the threat model or compliance profile changes.

Implemented in the current codebase:

- Email/password auth with Argon2id
- Email verification flow
- Password reset flow
- Short-lived access token cookie + refresh token rotation
- CSRF double-submit protection for cookie auth
- Global throttling and brute-force lockout
- Optional MFA for users
- Mandatory MFA enforcement for admin and moderator roles
- RBAC: `USER`, `MODERATOR`, `ADMIN`, `COMPANY_REPRESENTATIVE`

## Workspace layout

```text
apps/
  api/
  api-e2e/
  web/

libs/
  shared/
    constants/
    types/
    util/
    validation/
  server/
    audit/
    auth/
    companies/
    core/
    legal/
    moderation/
    privacy/
    scoring/
    submissions/

prisma/
  schema.prisma
  migrations/
  seed.mjs
```

## Core domain coverage

Implemented backend modules:

- `auth`
- `companies`
- `submissions`
- `moderation`
- `scoring`
- `legal`
- `privacy`
- `audit`
- `health`

Implemented frontend areas:

- Public home, company search, company profile, methodology, and legal pages
- Auth flows: login, register, verify email, reset password
- User dashboard, submission form, submission history, account security, MFA setup
- Moderator/admin queue, review, company management, audit log, dispute management
- Company representative claim/response/dispute flows

## Security choices

Security-sensitive defaults are intentionally explicit and auditable:

- Environment variables validated at startup with `zod`
- No committed secrets
- Argon2id password hashing
- Access token in `httpOnly` cookie
- Refresh token rotation with hashed refresh token storage
- CSRF header + cookie double-submit pattern
- Helmet headers
- Rate limiting with Nest throttler
- Account lockout after repeated failures
- RBAC guards and row ownership checks
- DTO validation with `class-validator`
- Audit log table for auth, moderation, disputes, claims, and evidence access
- Sensitive evidence metadata encrypted before persistence
- File upload MIME and size restrictions
- Error responses sanitized in production
- Structured logging abstraction and error tracker abstraction

## Legal-risk reduction design choices

- Public data uses company-level aggregates only
- No public submission detail endpoints
- No public raw evidence
- No public recruiter or employee personal data
- Internal note validation blocks obvious personal contact details
- Methodology is versioned and stored with each snapshot
- Publication threshold is configurable and enforced
- Company disputes are internal workflow objects, not public accusations

## GDPR-conscious design

- Privacy-by-design schema: soft deletion fields, data minimisation, private evidence
- Export-my-data endpoint
- Account deletion request workflow
- Privacy request queue for admin/moderator handling
- Retention hooks and KYC placeholders exist without storing identity documents

## Future KYC extension

The MVP does not collect government ID documents.

Prepared extension points:

- `KYC_PLACEHOLDER_ENABLED` feature flag
- company verification method enum includes `KYC_PLACEHOLDER`
- auth and company claim flows are isolated enough to introduce a third-party verification provider later

Recommended future direction:

- keep document collection outside this app
- use a dedicated KYC vendor
- store only vendor reference IDs, verification status, and timestamps locally

## TODOs that intentionally remain external

Only external integrations are left as TODO markers:

- SMTP/provider-backed email delivery
- real virus scanning for evidence
- real redaction pipeline for evidence
- optional error-tracking vendor integration
- optional third-party KYC provider integration

## Prerequisites

- Node.js 22+
- pnpm 10+
- Docker and Docker Compose

## One local command sequence

```bash
cp .env.example .env
pnpm install
pnpm dev:infra
pnpm db:migrate
pnpm db:seed
pnpm dev:api
```

In a second terminal:

```bash
pnpm dev:web
```

Endpoints:

- Web: `http://localhost:4200`
- API: `http://localhost:3000/api/v1`
- Swagger: `http://localhost:3000/api/v1/docs`
- Mailpit: `http://localhost:8025`

## Seeded local accounts

All seeded users use password `ChangeMe123!A`.

- `user@example.com`
- `company@example.com`
- `moderator@example.com`
- `admin@example.com`

For moderator/admin local login, the seed also provisions TOTP using this development secret:

- `JBSWY3DPEHPK3PXP`

This secret is for local development only and must never be used outside a disposable environment.

## Database workflow

Generate Prisma client:

```bash
pnpm db:generate
```

Apply migrations:

```bash
pnpm db:migrate
```

Reseed local data:

```bash
pnpm db:seed
```

## Development scripts

- `pnpm dev:infra`
- `pnpm dev:infra:down`
- `pnpm dev:api`
- `pnpm dev:web`
- `pnpm build`
- `pnpm lint`
- `pnpm test`
- `pnpm test:e2e`
- `pnpm format`
- `pnpm format:check`

## Testing

Current suite includes:

- scoring unit tests
- auth utility tests
- moderation helper tests
- submission/company/privacy helper tests
- Angular shell test
- API e2e flow covering:
  - registration
  - email verification
  - login
  - password reset
  - submission creation
  - moderator review
  - audit visibility
  - role guard enforcement
  - evidence endpoint restriction
  - insufficient-data logic
  - public profile privacy boundaries
  - snapshot publication after threshold

Run:

```bash
pnpm test
pnpm test:e2e
```

The e2e suite expects PostgreSQL to be available and migrations to be applied first.

## CI readiness

The repo includes `.github/workflows/ci.yml` with:

- PostgreSQL service container
- deterministic environment variables
- Prisma migration application
- lint
- test
- build

## Notes on evidence handling

Evidence uploads are implemented behind a feature flag and are never public.

Current behavior:

- strict MIME allow-list
- size cap
- encrypted filename metadata
- local storage abstraction
- audit trail on evidence access

Not yet implemented:

- malware scanning engine
- automatic redaction engine
- object storage provider

## Methodology and public output

The scoring engine is versioned and configurable. The public company profile shows:

- response rate
- ghosting rate
- median response time
- feedback rate
- transparency rate
- burden score
- final Ghosting Index
- confidence level

Below the configured minimum sample threshold, the public page returns an insufficient-data state instead of a score.
