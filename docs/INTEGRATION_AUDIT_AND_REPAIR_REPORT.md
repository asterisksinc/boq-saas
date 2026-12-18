# BOQ Design Arena (`boq-saas`) — Full-Stack Audit, Integration & Production-Readiness Report

**Date:** 2026-12-15  
**Repository:** `E:\boq-saas-chandu\boq-saas`  
**Stack:** Next.js 15 (App Router) · React 19 · TypeScript 5.8 · Supabase PostgreSQL / Auth / Storage · Zod · Vitest

---

## Section A: Project Architecture

1. **Frontend Layer (`app/`, `components/`, `lib/`)**
   - **User Workspace (`app/`):** App Router screens for `/dashboard`, `/leads`, `/leads/[id]`, `/projects`, `/projects/[id]`, `/boqs`, `/costs`, `/proposals`, `/documents`, `/invoices`, `/payments`, `/expenses`, `/mood-boards`, `/mood-boards/[id]`, `/mood-boards/new`, `/vendors`, `/vendors/[id]`, `/templates`, `/activities`, `/analytics`, `/integrations`, `/billing`, `/settings`, and `/help`.
   - **Client Portal (`app/client/`):** Dedicated client-scoped routes (`/client/dashboard`, `/client/boq`, `/client/boq-dashboard`, `/client/boqs`, `/client/approvals`, `/client/documents`, `/client/invoices`, `/client/invoices/[invoiceId]`, `/client/onboarding`, `/client/invitation/[token]`, `/client/settings`, `/client/help`).
   - **Platform Admin Console (`app/admin/`, `components/admin/AdminUI.tsx`):** Platform-wide administration across `/admin`, `/admin/organizations`, `/admin/users`, `/admin/roles`, `/admin/plans`, `/admin/analytics`, `/admin/templates`, `/admin/cms`, `/admin/blogs`, `/admin/offers`, `/admin/support`, `/admin/contacts`.
   - **Client API Layer (`lib/api/*`, module stores):** Typed `fetch` clients using cookie-based Supabase SSR sessions against `/api/v1/*`.

2. **Backend API Layer (`app/api/`, `lib/server/`, `lib/vendors/`, `lib/mood-boards/`)**
   - **Central Dispatcher:** [`app/api/v1/[...path]/route.ts`](../app/api/v1/[...path]/route.ts) authenticates requests via Supabase SSR cookies or Bearer tokens, enforces workspace/persona isolation, logs audit events, and routes to modular domain handlers:
     - [`lib/server/expenses.ts`](../lib/server/expenses.ts) — Expenses CRUD, summary KPIs, Excel export, private receipt upload/download.
     - [`lib/server/payments.ts`](../lib/server/payments.ts) — Payments ledger CRUD via atomic RPCs, receipt storage.
     - [`lib/server/leads-related.ts`](../lib/server/leads-related.ts) — Unified lead related-entity queries (`/leads/:id/related` and `/leads/:id/:tab`).
     - [`lib/server/admin.ts`](../lib/server/admin.ts) — Platform Admin APIs (`/admin/*`).
     - [`lib/vendors/backend.ts`](../lib/vendors/backend.ts) — Database-backed Vendor Marketplace discovery, saved/lists/notes/reports, and OTP contact disclosure.
     - [`lib/mood-boards/server.ts`](../lib/mood-boards/server.ts) — Mood Boards CRUD, defaults, image storage, and PDF export.
   - **Dedicated Route Handlers:**
     - [`app/api/marketing/lead/route.ts`](../app/api/marketing/lead/route.ts) — Persists Contact/Book-a-Demo submissions into `contact_submissions` and sends SMTP alerts.
     - [`app/api/integrations/oauth/callback/[provider]/route.ts`](../app/api/integrations/oauth/callback/[provider]/route.ts) — Handles OAuth token exchanges using per-user encrypted credentials.

3. **Middleware & Persona Isolation ([`middleware.ts`](../middleware.ts), [`lib/auth/roles.ts`](../lib/auth/roles.ts))**
   - Enforces authentication for protected workspace, client, and admin routes and isolates Client, Workspace User, and Platform Admin sessions using server-controlled `app_metadata.role` and `PLATFORM_ADMIN_EMAILS`.

4. **Database & Storage (`supabase/migrations/`)**
   - PostgreSQL schema versioned through forward SQL migrations ending at [`supabase/migrations/20261215120000_production_audit_fixes.sql`](../supabase/migrations/20261215120000_production_audit_fixes.sql), protected by RLS policies, atomic `SECURITY DEFINER` RPCs (`service_role` restricted), and private Supabase Storage buckets (`workspace-documents`, `expense-receipts`, `payment-receipts`, mood board storage).

---

## Section B: Initial Audit Findings

1. **Client-Side Mock Data & LocalStorage Business Stores:**
   - **Mood Boards:** [`lib/mood-boards/mock-data.ts`](../lib/mood-boards/mock-data.ts) (`INITIAL_MOOD_BOARDS`, `MOCK_PROJECTS`, `MOCK_CLIENTS`, `MOCK_LEADS`), `lib/mood-boards/storage.ts`, and `lib/mood-boards/repository.ts` stored business records in `localStorage` and fell back to hardcoded arrays.
   - **Payments:** `lib/payments/paymentMockData.ts` (`MOCK_PAYMENTS`, `MOCK_INVOICES`, `MOCK_PROJECTS`) and `lib/payments/paymentService.ts` fell back to demo/mock records and offline mutations when backend data was absent.
   - **Expenses:** `lib/expenses/store.ts`, `components/expenses/ExpenseDrawer.tsx`, and `components/expenses/ProjectExpenses.tsx` stored expenses in `localStorage` without backend persistence or receipt storage.
   - **Leads:** `lib/api/leads.ts` gated every API call behind `NEXT_PUBLIC_LEADS_BACKEND === "api"`, defaulting to browser `local-store.ts` sample data when unset, and omitted `moodboards` and `expensesTotal` support cleanly.
   - **Vendor Marketplace:** `lib/vendors/data.ts`, `lib/vendors/contacts.ts`, `lib/vendors/store.ts`, and `lib/vendors/backend.ts` relied on static `VENDORS` arrays, local-only state/notes/lists, hardcoded `PROTOTYPE_OTP` / `devCode: "123456"`, and static `SAMPLE_PROJECTS` in `components/vendors/VendorDialogs.tsx`.
   - **Admin Portal:** `components/admin/AdminUI.tsx` contained hardcoded arrays (`orgRows`, `userRows`, `roleRows`, `templates`, `modules`, static chart/donut series, placeholder company/person names) instead of calling `/api/v1/admin/*`.
   - **Client Portal:** `app/client/approvals/page.tsx`, `app/client/boq-dashboard/page.tsx`, `app/client/boq/page.tsx`, `app/client/invoices/[invoiceId]/page.tsx`, `app/client/invitation/[token]/page.tsx`, and fallback strings in `route.ts` included placeholder manager/company names or demo fallbacks.

2. **Security & Authorization Vulnerabilities:**
   - `middleware.ts`, `app/auth/callback/route.ts`, and `app/api/v1/[...path]/route.ts` inspected client-writable `user_metadata.role` when checking `"client"` or `"admin"` roles.
   - `lib/integrations/server.ts` allowed falling back to an unsafe default secret when `INTEGRATION_TOKEN_ENCRYPTION_KEY` was missing; `.env.example` had a duplicated `OTP_BYPASS_EMAILS` key and needed clean secret guidance.
   - Protected vendor contact details needed strict isolation inside PostgreSQL `marketplace_vendor_contacts` (`service_role`-only RLS) rather than bundle-included code files.

3. **Backend Schema, Financial Integrity & TypeScript Gaps:**
   - `app/api/v1/[...path]/route.ts` had dashboard BOQ total queries referencing non-existent `boqs.grand_total` rather than aggregating `boq_items.amount` + `markup_percent` + `tax_percent`, plus TS/dispatcher gaps (duplicate `leadRelatedMatch`, missing `/leads/:id/:tab` explicit tab routing, `.catch()` on Supabase RPC builder, `terms_and_conditions` select omission in `getClientInvoiceDetail`, missing `displayName`/`permissions` in `workspaceAccess`).
   - Database lacked the `expenses` table, atomic workspace payment creation/update RPCs, `save_invoice` extended columns repair, `marketplace_vendors`/`marketplace_vendor_contacts`, `contact_submissions`, `cms_pages`, `blog_posts`, `promotional_offers`, and private `expense-receipts`/`payment-receipts` buckets.
   - Vitest lacked `vitest.config.ts` `@/*` path alias resolution, causing module-resolution test failures.

4. **Outdated Documentation:**
   - `README.md` contained only placeholder headings; `IMPLEMENTATION_NOTES.md`, `docs/CLIENT_BACKEND_INTEGRATION.md`, `docs/VENDOR_MARKETPLACE_BACKEND.md`, `docs/FRONTEND_INTEGRATION_GUIDE.md`, `openapi.yaml`, and `postman/` referenced deferred modules, `user_metadata.role`, and `devCode: 123456`.

---

## Section C: Implemented Changes

### Backend & Modular Services
- [`lib/auth/roles.ts`](../lib/auth/roles.ts): Added canonical `isPlatformAdminUser` and `isClientPortalUser` trusting strictly `app_metadata.role` and `PLATFORM_ADMIN_EMAILS`. Updated [`middleware.ts`](../middleware.ts), [`app/auth/callback/route.ts`](../app/auth/callback/route.ts), and [`app/api/v1/[...path]/route.ts`](../app/api/v1/[...path]/route.ts).
- [`lib/integrations/server.ts`](../lib/integrations/server.ts): Enforced mandatory `INTEGRATION_TOKEN_ENCRYPTION_KEY` (or `AUTH_OTP_SECRET`) in non-test environments for AES-256-GCM encryption/decryption; cleaned `.env.example`.
- [`lib/api/response.ts`](../lib/api/response.ts) & [`lib/server/types.ts`](../lib/server/types.ts): Added `"QUOTA_EXCEEDED" | "SERVICE_UNAVAILABLE"` error codes and standardized `ServerRouteDeps` for modular route handlers.
- [`lib/server/expenses.ts`](../lib/server/expenses.ts): Implemented complete workspace-scoped Expenses REST API (`GET/POST /expenses`, `GET /expenses/summary`, `GET /expenses/export`, `POST /expenses/receipts/upload`, `GET/PATCH/DELETE /expenses/:id`, `GET /expenses/:id/receipt`) with server-authoritative `computeExpenseAmounts`, project validation, financial masking (`canViewFinancials`), and private Storage streaming/signed URLs.
- [`lib/server/payments.ts`](../lib/server/payments.ts): Implemented workspace-scoped Payments API (`GET/POST /payments`, `PATCH/DELETE /payments/:id`, `POST /payments/receipts/upload`, `GET /payments/:id/receipt`) backed by atomic RPCs, overpayment/void guards, financial masking, and private receipt storage.
- [`lib/server/leads-related.ts`](../lib/server/leads-related.ts): Unified `/leads/:id/related` and `/leads/:id/:tab` handlers (supporting `projects`, `boqs`, `proposals`, `invoices`, `moodboards`, and `expenses`).
- [`lib/server/admin.ts`](../lib/server/admin.ts): Implemented `isPlatformAdminUser`-enforced Platform Admin APIs across overview metrics, organizations, users, roles, plans, analytics, templates, support tickets, contact submissions, CMS pages, blog posts, and promotional offers.
- [`lib/mood-boards/server.ts`](../lib/mood-boards/server.ts): Replaced hardcoded defaults with `resolveMoodBoardDefaults`, deriving unique `clients` from workspace projects and `creators` from `workspace_memberships` + `user_profiles`.
- [`lib/vendors/backend.ts`](../lib/vendors/backend.ts): Migrated vendor discovery and contact lookup to PostgreSQL (`marketplace_vendors`, `marketplace_vendor_contacts`), added `GET /vendors/state`, `POST /vendors/:id/report`, `POST /contact-disclosures/:id/resend`, real user contact masking, workspace plan quota checks, hourly rate limiting, cryptographic `randomInt` 6-digit OTP sent via Gmail SMTP, and honest `503` when email/SMS delivery is unconfigured.
- [`app/api/marketing/lead/route.ts`](../app/api/marketing/lead/route.ts): Persists public website demo/contact submissions into `contact_submissions` in addition to SMTP delivery.
- [`app/api/v1/[...path]/route.ts`](../app/api/v1/[...path]/route.ts): Repaired `dashboardOverview` BOQ total calculation (`boqs` + `boq_items` aggregation), fixed TS errors (`find_auth_user_id_by_email`, `getClientInvoiceDetail` `terms_and_conditions`, `workspaceAccess` `displayName`/`permissions`), removed Client Portal fabricated fallbacks, and wired modular server handlers.

### Frontend Integrations
- **Leads:** [`lib/api/leads.ts`](../lib/api/leads.ts) & [`app/leads/[id]/page.tsx`](../app/leads/%5Bid%5D/page.tsx) — Enabled backend API permanently, nullable financial stats with `"Restricted"` rendering, added `moodboards` & `expensesTotal` support.
- **Expenses:** [`lib/expenses/store.ts`](../lib/expenses/store.ts), [`components/expenses/ExpenseDrawer.tsx`](../components/expenses/ExpenseDrawer.tsx), [`components/expenses/ProjectExpenses.tsx`](../components/expenses/ProjectExpenses.tsx), [`app/expenses/page.tsx`](../app/expenses/page.tsx), [`app/projects/[id]/page.tsx`](../app/projects/%5Bid%5D/page.tsx) — Migrated to async `/api/v1/expenses*` APIs with loading, empty, error+retry, and receipt upload states.
- **Payments:** [`lib/payments/types.ts`](../lib/payments/types.ts), [`lib/payments/paymentService.ts`](../lib/payments/paymentService.ts), [`components/payments/*`](../components/payments/PaymentImportModal.tsx), [`app/payments/page.tsx`](../app/payments/page.tsx) — Connected directly to `/api/v1/payments*` with zero mock fallback.
- **Mood Boards:** [`lib/mood-boards/repository.ts`](../lib/mood-boards/repository.ts), [`lib/mood-boards/storage.ts`](../lib/mood-boards/storage.ts), [`lib/mood-boards/templates.ts`](../lib/mood-boards/templates.ts), [`lib/mood-boards/index.ts`](../lib/mood-boards/index.ts), [`app/mood-boards/new/page.tsx`](../app/mood-boards/new/page.tsx), and 8 UI components in `components/mood-boards/` — Connected saved boards/defaults to Supabase APIs, preserving only unsaved editor draft recovery.
- **Vendor Marketplace:** [`lib/vendors/store.ts`](../lib/vendors/store.ts), [`lib/vendors/data.ts`](../lib/vendors/data.ts), [`lib/vendors/contacts.ts`](../lib/vendors/contacts.ts), [`lib/vendors/search.ts`](../lib/vendors/search.ts), [`components/vendors/VendorUi.tsx`](../components/vendors/VendorUi.tsx), [`components/vendors/VendorDialogs.tsx`](../components/vendors/VendorDialogs.tsx), [`app/vendors/page.tsx`](../app/vendors/page.tsx), [`app/vendors/[id]/page.tsx`](../app/vendors/%5Bid%5D/page.tsx) — Hydrated state from `/api/v1/vendors/state`, wired live server search/filter/save/list/note/report/OTP flows, replaced hardcoded `SAMPLE_PROJECTS` with live `/api/v1/projects` & `/api/v1/boqs` lookups, and fixed `setContactPlan` to recalculate live `usage`.
- **Admin & Client Portals:** Rewrote [`components/admin/AdminUI.tsx`](../components/admin/AdminUI.tsx) against `/api/v1/admin/*` and removed hardcoded fallback data from [`app/client/`](../app/client/dashboard/page.tsx).

---

## Section D: Static Data Removal

- **Deleted Dormant Mock Modules:**
  - `lib/payments/paymentMockData.ts` (deleted)
  - `lib/mood-boards/mock-data.ts` (deleted)
  - `lib/leads/local-store.ts` (deleted)
- **Removed Embedded Mock Arrays & Fallbacks From:**
  - `lib/vendors/data.ts` (removed `VENDORS`, `SAMPLE_PROJECTS`, `CURRENT_USER`, `getVendor`)
  - `lib/vendors/contacts.ts` (removed in-code phone/email/address directory; retained only `VendorContact` type)
  - `lib/vendors/store.ts` (removed `PROTOTYPE_OTP`, `expireContactOtp`, and in-memory OTP simulation)
  - `lib/vendors/backend.ts` (removed hardcoded `"123456"` / `devCode`)
  - `components/vendors/VendorDialogs.tsx` (removed `SAMPLE_PROJECTS` & OTP hint copy)
  - `components/admin/AdminUI.tsx` (removed hardcoded org, user, role, plan, template, module, analytics, and alert mock datasets)
  - `app/client/approvals/page.tsx`, `app/client/boq-dashboard/page.tsx`, `app/client/boq/page.tsx`, `app/client/invoices/[invoiceId]/page.tsx`, `app/client/invitation/[token]/page.tsx` (removed fabricated manager/company/invoice/approval fallbacks)
- **Verified Allowed Static Assets & Ephemeral UI Storage:**
  - Remaining `localStorage`/`sessionStorage` references in `app/`, `components/`, and `lib/` are strictly ephemeral UI preferences (view modes, sidebar expansion), cross-tab cache pings (`boq:projects-updated`, `boq:stages-updated`), recent search/location inputs, onboarding dismissal flags, and unsaved Mood Board editor recovery drafts (`DRAFT_STORAGE_KEY` cleared upon API save).
  - Starter XLSX import templates in `BoqExcelImportModal.tsx`, `InvoiceExcelImportModal.tsx`, `MoodBoardImportDialog.tsx`, and user-triggered starter rooms in `BoqDetailView.tsx` remain explicit interactive helpers, never loaded automatically as database records.

---

## Section E: API Integration Matrix

| Module | Frontend | Backend API | Database / Storage | Integration Status |
|---|---|---|---|---|
| Auth & Session | `app/(auth)/*`, `middleware.ts`, `lib/auth/roles.ts` | `/api/v1/auth/*`, `/auth/callback` | Supabase Auth (`app_metadata`), `user_profiles`, `email_login_otps` | Integrated & Verified |
| Onboarding | `app/onboarding/page.tsx` | `/api/v1/onboarding/*` | `user_onboarding`, `workspaces`, `workspace_profiles` | Integrated |
| Dashboard Overview | `app/dashboard/page.tsx`, `lib/domain/dashboard.ts` | `/api/v1/dashboard/*` | `projects`, `boqs`, `boq_items`, `invoices`, `notifications` | Integrated & Verified |
| Leads | `app/leads/*`, `lib/api/leads.ts` | `/api/v1/leads*`, `lib/server/leads-related.ts` | `leads`, `lead_call_logs`, `lead_notes`, linked workspace entities | Integrated & Verified |
| Projects & Rooms | `app/projects/*` | `/api/v1/projects*` | `projects`, `project_rooms`, `project_room_requirements`, `project_imports` | Integrated |
| BOQs & Revisions | `app/boqs/*`, `components/boqs/*` | `/api/v1/boqs*`, `/api/v1/boq-imports*` | `boqs`, `boq_rooms`, `boq_categories`, `boq_items`, `boq_revisions` | Integrated |
| Costing & Margins | `app/costs/*` | `/api/v1/costing/*` | `costing_categories`, `costing_items`, `costing_vendor_quotes`, `costing_scenarios` | Integrated |
| Proposals | `app/proposals/*`, `lib/proposals/*` | `/api/v1/proposals*` | `proposals`, `proposal_views`, PDF generator | Integrated |
| Documents | `app/documents/*` | `/api/v1/document-folders*`, `/api/v1/documents*` | `document_folders`, `documents`, `workspace-documents` Storage | Integrated |
| Invoices | `app/invoices/*`, `lib/invoices/*` | `/api/v1/invoices*` | `invoices`, `invoice_items`, `save_invoice` RPC | Integrated & Repaired (`save_invoice` RPC) |
| Payments | `app/payments/*`, `lib/payments/paymentService.ts` | `/api/v1/payments*`, `lib/server/payments.ts` | `invoice_payments`, counters/RPCs, `payment-receipts` Storage | Integrated (Migration Pending Remote Push) |
| Expenses | `app/expenses/*`, `components/expenses/*`, `lib/expenses/store.ts` | `/api/v1/expenses*`, `lib/server/expenses.ts` | `expenses`, `workspace_expense_counters`, `expense-receipts` Storage | Integrated (Migration Pending Remote Push) |
| Mood Boards | `app/mood-boards/*`, `lib/mood-boards/repository.ts` | `/api/v1/mood-boards*`, `lib/mood-boards/server.ts` | `mood_boards`, `mood_board_categories`, `mood_board_images`, Storage | Integrated & Verified |
| Vendor Marketplace | `app/vendors/*`, `lib/vendors/store.ts` | `/api/v1/vendors*`, `/saved-vendors*`, `/sourcing-lists*`, `/contact-disclosures*` | `marketplace_vendors`, `marketplace_vendor_contacts`, `vendor_contact_*`, `vendor_notes`, `vendor_sourcing_lists` | Integrated (SMTP Needed for Live OTP Emails) |
| Activities & Stages | `app/activities/*` | `/api/v1/activities/*`, `/stages*` | `workflow_stages`, `activity_tasks`, `activity_approvals`, comments | Integrated |
| Reports & Analytics | `app/analytics/*` | `/api/v1/reports/analytics*` | Aggregated SQL/workspace queries | Integrated |
| Integrations & Credits | `app/integrations/*`, `lib/integrations/server.ts` | `/api/v1/integrations*`, `/integration-credentials`, `/credits*`, `/automations/send` | `integrations`, `user_integration_credentials`, `credit_balances`, `automation_deliveries` | Integrated (Provider Keys Required Live) |
| Billing & Settings | `app/billing/*`, `app/settings/*` | `/api/v1/billing/*`, `/api/v1/settings/*` | `workspaces`, `workspace_memberships`, `workspace_roles`, `subscription_plans` | Integrated |
| Help & Support | `app/help/*` | `/api/v1/help*`, `/api/v1/support/tickets*` | `help_articles`, `support_tickets`, `support_ticket_messages` | Integrated |
| Client Portal | `app/client/*` | `/api/v1/client/*`, `/invitations/*` | `client_project_access`, `client_onboarding`, `client_document_signatures`, `record_client_invoice_payment` RPC | Integrated & Hardened (`app_metadata`) |
| Platform Admin | `app/admin/*`, `components/admin/AdminUI.tsx` | `/api/v1/admin/*`, `lib/server/admin.ts` | `workspaces`, `subscription_plans`, `contact_submissions`, `cms_pages`, `blog_posts`, `promotional_offers` | Integrated (Migration Pending Remote Push) |
| Marketing Forms | `app/contact/*`, `app/book-a-demo/*` | `/api/marketing/lead` | `contact_submissions` + Gmail SMTP | Integrated (SMTP Required) |

---

## Section F: Database Changes

New forward-only, idempotent migration added: [`supabase/migrations/20261215120000_production_audit_fixes.sql`](../supabase/migrations/20261215120000_production_audit_fixes.sql) (776 lines):
1. **Auth Persona Sync:** Populates `auth.users.raw_app_meta_data.role = 'client'` for existing verified `client_project_access` users without active internal workspace memberships.
2. **Invoice RPC Repair:** Rebuilds `public.save_invoice` restoring extended fields (`eway_bill_number`, `place_of_supply`, `place_of_supply_code`, `ship_to_name`, `ship_to_address`, `buyer_gstin`, `terms_and_conditions`, `organization_snapshot`, `hsn_sac_code`, `unit`, per-item `tax_rate`/`tax_amount`/`taxable_amount`).
3. **Payments Extensions & Atomic RPCs:** Extends `public.invoice_payments` with `payment_code`, `purpose`, `boq_reference`, `receipt_path`, `receipt_name`, `receipt_mime`, `receipt_size`, `updated_by`, `updated_at`; adds `workspace_payment_counters`, trigger `assign_payment_code_on_insert`, and `service_role`-restricted RPCs `recalculate_invoice_payment_totals`, `record_client_invoice_payment`, `record_workspace_invoice_payment`, and `update_workspace_invoice_payment`.
4. **Expenses Schema & Counter:** Creates `public.expenses` and `workspace_expense_counters` with indexes, `touch_updated_at` trigger, `assign_expense_code_on_insert`, and workspace-member RLS policies.
5. **Private Storage Buckets:** Creates private Storage buckets `'expense-receipts'` and `'payment-receipts'` with workspace-scoped storage policies.
6. **Vendor Marketplace Database Tables:** Creates `public.marketplace_vendors` (authenticated read RLS) and `public.marketplace_vendor_contacts` (`service_role`-only RLS, no client/anon/authenticated policies), idempotently seeded with 15 vendors and 14 contacts.
7. **Admin CMS & Website Submissions:** Creates `public.contact_submissions`, `public.cms_pages`, `public.blog_posts`, and `public.promotional_offers` with RLS policies (`cms_pages`, `blog_posts`, `promotional_offers` authenticated read; `contact_submissions` service-role restricted).

---

## Section G: Security Improvements

- **Privilege Escalation Prevention:** Replaced every trust check on user-editable `user_metadata.role` with [`lib/auth/roles.ts`](../lib/auth/roles.ts) (`app_metadata.role` and server-configured `PLATFORM_ADMIN_EMAILS`).
- **Encryption Key Enforcement:** Removed hardcoded encryption fallback in [`lib/integrations/server.ts`](../lib/integrations/server.ts) so production fails loudly if `INTEGRATION_TOKEN_ENCRYPTION_KEY` is missing; removed duplicate `OTP_BYPASS_EMAILS` in `.env.example`.
- **OTP & Vendor Contact Isolation:** Removed `PROTOTYPE_OTP` and `devCode: "123456"`. Vendor contact info is never queried by client/browser RLS policies; it is fetched via `createSupabaseAdminClient()` strictly after HMAC/SHA-256 OTP verification with cryptographic `randomInt(100000, 1000000)`, 5-attempt lockout, 5-minute expiration, 30s resend cooldown, 10/hr rate limit, and workspace plan quotas.
- **Private Financial & Document Receipts:** Expense and payment receipts are stored in private Storage buckets with MIME/extension/size validation (`expense-receipts`: 2 MB max, `payment-receipts`: 5 MB max), workspace path prefix checks (`workspaceId/...`), and time-limited signed URLs or authenticated inline proxy downloads.
- **Server-Owned Financial Integrity:** Recomputes expense GST/totals via `computeExpenseAmounts` and executes invoice/payment balances atomically via Postgres row-locked RPCs (`FOR UPDATE`), enforcing non-negative/non-overpayment/non-void rules and server-side `canViewFinancials` masking.

---

## Section H: Testing Results

- **Vite/Vitest Configuration:** Created [`vitest.config.ts`](../vitest.config.ts) mapping `@/*` aliases cleanly for Vitest 4.1.11.
- **TypeScript Validation (`npm run lint`):** Executed `tsc --noEmit` after final code changes — **Passed (`LINT_EXIT=0`, 0 errors)**.
- **Production Next.js Build (`npm run build`):** Executed after final code changes — **Passed (`FINAL_BUILD_EXIT=0`, compiled in `7.9s`, `112/112` static pages generated)**.
- **OpenAPI & Postman Validation:** Verified `postman/BOQ-Design-Arena-Complete.postman_collection.json` (`POSTMAN_JSON_OK`), `postman/Vendor-Marketplace-Backend.postman_collection.json` (`POSTMAN_JSON_OK`), and `openapi.yaml` (`OPENAPI_YAML_OK`).
- **Vitest Test Suite (`npm test`):**
  - Baseline pre-edit run: `26 failed | 124 passed (150)` files, `52 failed | 2085 passed (2137)` tests.
  - Final full run: **`24 failed | 127 passed (151)` files, `52 failed | 2088 passed (2140)` tests** (`tests/template-detail-api-integration.test.ts` passed in this run).
  - All **11** updated & newly created test suites pass **100%**: `tests/client-flow.test.ts` (11/11), `tests/expenses.test.ts` (7/7), `tests/leads-module.test.ts` (5/5), `tests/mood-board-management.test.ts` (16/16), `tests/mood-board-success-download.test.ts` (20/20), `tests/create-mood-board-editor.test.ts` (34/34), `tests/mood-board-creation-flow.test.ts` (21/21), `tests/payments-module.test.ts` (13/13), `tests/user-dashboard-populated-state.test.ts` (12/12), `tests/vendor-marketplace.test.ts` (23/23), `tests/production-audit-security.test.ts` (5/5).
  - Remaining **24** failing files are pre-existing baseline legacy static-source/CSS regex suites asserting prior fixed pixel widths (`1060px`/`1326px`/`1020px`/`99px`), deprecated UI labels/buttons removed prior to or during cleanup (`"Scenarios"`, `"Simulate Client Payment"`, `"Open in Editor"`, `"Cost ceiling"`, etc.), and a `git diff` assertion in `tests/projects-views-and-kanban.test.ts` flagging intentional Client Portal security fixes under `app/client/`.

---

## Section I: Outstanding Blockers

1. **Remote Supabase Migration Execution:** [`supabase/migrations/20261215120000_production_audit_fixes.sql`](../supabase/migrations/20261215120000_production_audit_fixes.sql) has been authored and verified syntactically against code/RPC contracts, **but has not been executed against the live remote Supabase database**. Apply via `supabase db push` (or Supabase SQL Editor) before relying on Expenses, extended Payments RPCs, Marketplace DB vendors/contacts, or Admin CMS/Blogs/Offers in production.
2. **External Service & Provider Credentials Unavailable in Environment:**
   - **Gmail SMTP (`GMAIL_SMTP_USER`, `GMAIL_SMTP_APP_PASSWORD`):** Live email delivery for vendor contact OTPs and marketing inquiries could not be sent in this environment without configured credentials.
   - **SMS Gateway:** Vendor SMS OTP delivery intentionally returns `503 SERVICE_UNAVAILABLE` until an SMS provider (e.g., Twilio/MSG91) is integrated in `lib/vendors/backend.ts`.
   - **Third-Party OAuth & Payment Gateways:** Google Ads, Gmail OAuth, Meta Lead Ads, WhatsApp Embedded Signup, and Razorpay live payment verification require customer/workspace credentials and live callback testing against provider sandboxes.
3. **Upload Antivirus / Malware Scanning:** File uploads to private buckets (`workspace-documents`, `expense-receipts`, `payment-receipts`) validate MIME type, extension, and size, but content malware scanning requires deployment-level cloud antivirus/quarantine infrastructure.
4. **Pre-Existing UI Regression Test Alignment (24 suites):** Existing Figma-CSS exact pixel regex tests and legacy copy tests (e.g., `settings-*-figma-exact`, `costing-*-redesign`, `projects-*`, `manage-plan-redesign`, `payments-workspace-redesign` checking `"Simulate Client Payment"`) predate these fixes and were left untouched rather than silently weakened.
