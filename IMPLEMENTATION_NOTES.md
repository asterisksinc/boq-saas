# Backend implementation notes

## Current backend audit

- Framework: Next.js 15.3 App Router with React 19 and TypeScript 5.8. The repository contained only frontend pages before this phase; no route handlers or separate backend existed.
- Package manager: npm (`package-lock.json`).
- Database/ORM/migrations: none existed. Per the user's follow-up direction, Phase 1 uses Supabase Postgres and timestamped SQL migrations under `supabase/migrations`; no ORM was introduced.
- Auth: none existed. Phase 1 uses Supabase Auth with the official `@supabase/ssr` cookie integration, PKCE recovery codes, Supabase-managed password hashing, refresh-token rotation, verification, revocation, and account status.
- Tenancy/RBAC: none existed. Phase 1 adds `workspaces`, `workspace_memberships`, RLS policies, and server/database-computed permissions. Role labels (`owner`, `admin`, `member`, `viewer`) are an additive baseline because no repository role enum existed.
- Validation/error/logging: none existed. Phase 1 adds strict Zod allowlists, a stable error envelope with request IDs, structured server error logging, and bounded in-memory abuse protection. Supabase Auth also provides auth-event logging and platform rate-limit configuration.
- OpenAPI: none existed. `openapi.yaml` now documents every Phase 1 endpoint.
- Integration assets: an import-ready 25-request Postman collection/environment and a frontend placement/auth/session/screen integration guide are provided under `postman/` and `docs/`.
- Tests/test DB: none existed. Vitest was added for request contracts, permission behavior, pagination/empty states, rate limiting, and migration security invariants. Live Supabase integration tests require project credentials and a disposable Supabase project.

## Figma inspection

### Requested BOQ SaaS file — node `1:2`

- File: `3GYqqZJ8EQaZ14QbESyHEK`, requested node `1:2`.
- `get_design_context` and `get_metadata` were attempted read-only. The connector rejected both because the connected account is not an editor (debug IDs `586235fe-9460-4e21-88aa-4bebdf361cb6` and `04aae789-d5b6-4c0f-b980-2e5d3bd5f443`).
- The connected Figma identity was verified as `diptishgohane04@gmail.com` on a Starter plan.

### PPRD fallback file

- The checked-in PPRD references file `BkGpc3imYGlbx6DeMFBUBN`, node `0:1`.
- Metadata discovery was attempted, but the connected Starter plan had reached its MCP tool-call limit.

### Source-backed mapping used

| Product label/need | API property | Storage | Required |
|---|---|---|---|
| Email | `email` | Supabase `auth.users.email` | register/login: yes |
| Password | `password` / `newPassword` | Supabase Auth only | relevant auth call: yes |
| User display name | `displayName` | `user_profiles.display_name` | no |
| Company name | `company.name` / register `companyName` | `workspaces.name` | onboarding: no |
| Logo reference | `company.logoUrl` | `workspace_profiles.logo_url` | no |
| Website | `company.website` | `workspace_profiles.website` | no |
| Business email | `company.businessEmail` | `workspace_profiles.business_email` | no |
| Phone | `company.phone` | `workspace_profiles.phone` | no |
| Address | `company.address` | `workspace_profiles.address` | no |
| Country | `company.country` | `workspaces.country` | no |
| Currency | `company.currency` | `workspaces.currency` | no; ISO 4217-shaped code |
| Tax ID / GST | `company.taxId` | `workspace_profiles.tax_id` | no |
| Default timezone | `company.timezone` | `workspaces.timezone` | no |
| User timezone/locale | `timezone`, `locale` | `user_preferences` | no |

### Figma gaps

- Exact Auth/Profile/Settings/Onboarding frame names and node IDs, visible labels, required markers, placeholders, helper/validation copy, select options, and dependent-field behavior could not be retrieved.
- No Figma-only fields or enum choices were invented. `displayName` and `companyName` remain optional at registration; the PPRD-backed company fields are optional onboarding updates.
- Registration confirmation and login use Supabase 6-digit email OTP templates. Password recovery keeps its separate PKCE link flow.

## Backend changes

- Migration: `20260827173000_phase1_auth_user_dashboard.sql` creates tenant, membership, user profile/preferences, workspace profile, onboarding, notifications, and audit models; indexes; creation trigger; RLS; permission/context/onboarding/dashboard/audit RPCs.
- Seed: `supabase/seed.sql` adds deterministic dev/test fixtures for two isolated tenants, owner/member/viewer permissions, onboarding, notifications, and audit events. `diptishgohane04@gmail.com` is a confirmed email identity for OTP login tests; no seed password is stored.
- Auth: register, login, refresh, logout, current identity, forgot/reset password, email verification, and resend verification route handlers.
- OTP email configuration: `supabase/config.toml` binds signup confirmation and login to templates that render `{{ .Token }}` and never `{{ .ConfirmationURL }}`.
- User: current profile/context, allowlisted profile update, password change, preferences read/update.
- Onboarding: resumable progress and atomic owner/admin company configuration update.
- Dashboard: permission-aware Overview; real notifications preview/pagination; bounded typed empty-state supporting endpoints for domains not yet implemented.
- Security: workspace scope comes only from `auth.uid()` membership; no workspace/user/role body parameter is accepted. RLS provides a second enforcement layer. Financial values are `null` and cost overview is omitted for non-financial roles.
- Failure isolation: deferred domains are independent typed empty sections with `unavailableSections`; internal RPC failures are correlated and do not expose stack traces.

## Proposals and Documents increment (2026-09-01)

- Source contract: the checked-in PPRD places both modules in Phase 6; the supplied UI screenshots define proposal start modes/lifecycle actions and folder/file operations.
- Migration: `20260901120000_proposals_documents.sql` adds proposals, nested document folders, document metadata, indexes, touch triggers, RLS/grants, and a private 25 MB `workspace-documents` Supabase Storage bucket.
- Proposal create modes: `scratch`, `boq`, `duplicate`, and `template`. Because Project/BOQ/Template tables are deferred, their UUIDs are soft references and visible labels are stored as immutable snapshots. Add foreign keys in the respective future migrations without changing the current API fields.
- Proposal workflow: list/search/filter, dashboard summary, create, preview/detail, dependency-free PDF download, atomic authenticated view count, update, status transitions (`draft`, `sent`, `approved`, `revisions`, `won`, `lost`), duplicate-through-create, and owner/admin archive.
- Documents workflow: root/child folder listing, create/rename/move, confirmed recursive deletion, paginated file listing, multipart upload, metadata update/move, private signed download, and permanent owner/admin deletion.
- Permissions: viewer read-only; member create/update; owner/admin additionally archive/delete. Workspace/user/currency/storage paths are always derived server-side.
- Upload security: extension allowlist, 25 MB bound, SHA-256 checksum, private storage, and short-lived downloads. Production deployments should add malware scanning/quarantine before treating untrusted uploads as safe.
- Proposal `sent` currently records lifecycle state and `sentAt`; recipient contact records and outbound email delivery remain dependent on the Client/communications modules. The included PDF is a stable one-page commercial summary; branded/multi-page rendering remains dependent on finalized company branding and templates.
- API, strict validation, OpenAPI, frontend integration guidance, tests, and a dedicated Postman collection were updated together.

## Invoices increment (2026-09-01)

- Authentication was not changed. The existing internal workspace roles remain owner/admin/member/viewer; they are authorization roles for the current User persona, not the future product personas Admin/User/Client.
- Migration: `20260901150000_invoices.sql` adds invoice/pro-forma/quote headers, immutable client/project snapshots, line items, payment history, indexes, RLS, permission flags, and transactional RPCs.
- Server-owned commercial calculations use fixed-precision numerics for line amounts, subtotal, tax, total, paid, and outstanding. Client-supplied totals/currency/workspace/user fields are rejected.
- Workflow: empty/populated list, search/type/status filters, summary cards, create/save draft, detail/preview, edit with atomic item replacement, pending/sent/accepted/void lifecycle, effective overdue state, partial/full payment recording, PDF download, and protected archive.
- Payment controls reject overpayment, update `partial`/`paid` atomically, lock paid/void invoices from editing, and prevent invoices with payment history from being archived.
- `client_id` and `project_id` remain soft UUID references while Client/Project tables are deferred; snapshot names and billing address preserve the issued document. A future Client identity must link separately and receive invoice-scoped RLS/API access rather than becoming an internal workspace role.
- “Send to Client” currently records `sent` and `sentAt`; outbound delivery needs the future Client contact and communications modules. Spreadsheet import is deferred until its file template and conflict policy are approved.

## Temporary populated Dashboard responses (2026-09-01)

- `GET /dashboard/overview` now accepts `period=week|month|quarter` and overlays explicitly marked hardcoded data for Project/BOQ KPIs, analytics series, Projects & BOQ breakdown, highlighted overdue BOQ, activity, recent records, actions, and deliverables.
- Dashboard drill-down endpoints return paginated hardcoded demo records. Each response includes `dataSource: "hardcoded_demo"` and `demoData: true`; the overview additionally publishes `demoSections`.
- Real authentication, active workspace scope, organization, permissions, financial masking, and notifications continue to come from Supabase. Demo record IDs must never be used for mutations.
- Code comments use `TODO(PROJECT_BOQ_BACKEND)` as the replacement marker. Replace `lib/domain/dashboard-demo.ts` and the two marked route merge branches once Projects, BOQs, Costing, Approvals, and Deliverables exist.

## Projects and backend Excel import increment (2026-09-01)

- Migration `20260901170000_project_user_apis_excel_import.sql` expands the project record, adds project rooms and import history, indexes, RLS, and writer/admin policies.
- Authenticated users can list/search/filter, create, read, update, change lifecycle state, duplicate, and manage room setup. Owner/admin is required for permanent project deletion.
- Workspace/user/code/progress fields are server-owned and derived from the cookie session. Every query is active-workspace scoped, with RLS as a second enforcement layer.
- Project spreadsheet preview/import accepts CSV/XLS/XLSX and parses on the backend. Strict imports are all-or-nothing when validation errors are present; `skipInvalid=true` is an explicit partial-import option.
- BOQ spreadsheet preview/upload now also parses and persists the original spreadsheet server-side. The older pre-parsed JSON endpoint remains for compatibility.
- OpenAPI, the single Complete Postman collection (folder 11), frontend integration guidance, and contract/migration tests were updated. Frontend source files remain unchanged.

## Current Production Status & Security Hardening (2026-12-15)

The application has been audited and upgraded end-to-end across backend handlers, database migrations, authentication/authorization, and frontend modules:

- **Zero Production Mock Data or LocalStorage Databases:**
  - Removed all dormant mock data modules (`lib/payments/paymentMockData.ts`, `lib/mood-boards/mock-data.ts`, `lib/leads/local-store.ts`) and removed all browser-store/demo fallbacks in Leads (`lib/api/leads.ts`), Payments (`lib/payments/paymentService.ts`), Expenses (`lib/expenses/store.ts`), Mood Boards (`lib/mood-boards/repository.ts`), Vendor Marketplace (`lib/vendors/store.ts`, `lib/vendors/backend.ts`), Client Portal (`app/client/*`), and Platform Admin UI (`components/admin/AdminUI.tsx`).
  - Failed API calls now surface explicit error states with retry actions; empty database tables render proper empty states. Browser `localStorage`/`sessionStorage` is restricted strictly to UI preferences, transient search/filter state, cross-tab event pings, and unsaved Mood Board editor recovery drafts.
- **Modularized Backend Services (`lib/server/*` & `lib/vendors/*`):**
  - `lib/server/admin.ts`: Platform Admin overview, organizations, users, roles, plans, analytics, templates, support tickets, contact submissions, CMS pages, blogs, and promotional offers (`isPlatformAdminUser`).
  - `lib/server/expenses.ts`: Workspace-scoped `expenses` CRUD, GST calculation enforcement (`computeExpenseAmounts`), project KPI summaries, Excel export, and private Supabase Storage (`expense-receipts`) signed/proxy receipt downloads.
  - `lib/server/payments.ts`: Workspace-scoped `invoice_payments` CRUD backed by atomic RPCs (`record_workspace_invoice_payment`, `update_workspace_invoice_payment`, `recalculate_invoice_payment_totals`), automatic `PAY-xxxxx` numbering, financial masking (`canViewFinancials`), and private Storage (`payment-receipts`) receipt uploads.
  - `lib/server/leads-related.ts`: Unified handler for `/leads/:id/related` and `/leads/:id/:tab` (including `moodboards` and `expenses`).
  - `lib/vendors/backend.ts`: Database-backed vendor catalog (`marketplace_vendors`) and OTP-gated service-role contact lookup (`marketplace_vendor_contacts`) with cryptographic `randomInt` 6-digit OTPs delivered over configured Gmail SMTP (`503` when email/SMS delivery is unavailable; zero `devCode` bypass).
- **Authoritative Role Separation (`lib/auth/roles.ts`):**
  - `middleware.ts`, `app/auth/callback/route.ts`, `app/api/v1/[...path]/route.ts`, and `lib/server/admin.ts` trust only server-controlled `app_metadata.role` and `PLATFORM_ADMIN_EMAILS`, rejecting client-writable `user_metadata.role`.
- **Database Migration (`supabase/migrations/20261215120000_production_audit_fixes.sql`):**
  - Syncs `auth.users.raw_app_meta_data.role = 'client'` for verified portal clients, repairs `save_invoice` extended fields, adds atomic payment & expense RPCs/counters/triggers/RLS, creates `expenses`, `marketplace_vendors`, `marketplace_vendor_contacts`, `contact_submissions`, `cms_pages`, `blog_posts`, `promotional_offers`, and private storage buckets (`expense-receipts`, `payment-receipts`).

## Operational setup

1. Create a Supabase project and copy `.env.example` to `.env.local` with its URL, publishable key, `SUPABASE_SECRET_KEY`, `AUTH_OTP_SECRET`, `INTEGRATION_TOKEN_ENCRYPTION_KEY`, Gmail SMTP credentials, and redirect URLs.
2. Apply all migrations in `supabase/migrations/` in timestamp order (including `20261215120000_production_audit_fixes.sql`). Confirm `workspace-documents`, `expense-receipts`, and `payment-receipts` storage buckets remain private.
3. For a hosted Supabase project, open **Authentication > Email Templates**. Replace **Magic Link** with `supabase/templates/magic-link.html` and **Confirm signup** with `supabase/templates/confirmation.html` containing `{{ .Token }}` (and not `{{ .ConfirmationURL }}`).
4. Configure Supabase Auth redirect allowlists for `APP_URL`, and configure `PLATFORM_ADMIN_EMAILS` or `app_metadata.role = 'admin'` for platform administrators.
5. Run `npm run lint`, `npm test`, and `npm run build` before deployment.

## External Dependencies & Environment Requirements

- **Live Database Migration:** Apply `supabase/migrations/20261215120000_production_audit_fixes.sql` against target Supabase environments before enabling Expenses, Payments extended fields, Marketplace DB catalog/contacts, or Admin CMS/Blogs/Offers.
- **Third-Party Credentials:** Real transactional emails/OTPs require `GMAIL_SMTP_USER` + `GMAIL_SMTP_APP_PASSWORD`; SMS vendor OTP requires configuring an external SMS gateway (currently returns `503` honestly); Google/Meta/WhatsApp/Razorpay integrations require user/workspace credentials configured in Settings → Integrations.
- **Upload Scanning:** Malware scanning/quarantine for uploaded receipts and documents remains dependent on deployment-level cloud antivirus middleware.
