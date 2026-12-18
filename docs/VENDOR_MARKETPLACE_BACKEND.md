# Vendor Marketplace backend

The backend now supports the 15 Vendor Marketplace Figma states: empty and active discovery, map/radius search, saved and recently viewed vendors, vendor profile tabs, sourcing lists, private notes, contact history, and secure OTP contact disclosure.

## API

All endpoints are under `/api/v1` and require the existing authenticated workspace session.

| Screen capability | Endpoint |
| --- | --- |
| Categories, places, radius metadata | `GET /vendors/meta` |
| Hydrated workspace vendor state | `GET /vendors/state` |
| Search and map results | `GET /vendors?q=&place=&radius=&quick=&advanced=&sort=` |
| Vendor profile | `GET /vendors/:vendorId` |
| Report a vendor listing | `POST /vendors/:vendorId/report` with `{ "reason", "details?" }` |
| Saved vendors | `GET /saved-vendors`, `PUT/DELETE /saved-vendors/:vendorId` |
| Recently viewed | `GET /recent-vendors` |
| Sourcing lists | `GET/POST /sourcing-lists`, `GET/PATCH/DELETE /sourcing-lists/:listId` |
| List items | `POST/PATCH/DELETE /sourcing-lists/:listId/items/:vendorId` (`PATCH` toggles `shortlisted`) |
| Company-private note | `GET/PUT/PATCH /vendors/:vendorId/notes` with `{ "note": "..." }` |
| Contact history | `GET /contact-disclosures` |
| Request contact OTP | `POST /vendors/:vendorId/contact-disclosures` with `{ "method": "email" | "sms" }` |
| Resend contact OTP | `POST /contact-disclosures/:challengeId/resend` |
| Verify contact | `POST /contact-disclosures/:challengeId/verify` with `{ "code": "<6-digit OTP>" }` |

Vendor listings (`public.marketplace_vendors`) and contact details (`public.marketplace_vendor_contacts`, restricted via RLS to `service_role`) are stored in PostgreSQL rather than static code files. Public vendor responses never include phone, email, or street address. Contact data is returned only after cryptographic OTP verification (`randomInt`) and is persisted as a workspace-level access event. OTP challenges expire after five minutes, allow five attempts, and enforce a thirty-second resend window and hourly rate cap. No hardcoded `devCode` or default OTP fallback exists: email OTP requires `GMAIL_SMTP_USER` and `GMAIL_SMTP_APP_PASSWORD`, and unconfigured delivery channels return `503 SERVICE_UNAVAILABLE`.

## Frontend integration

Use the Zustand-free store (`lib/vendors/store.ts`) which hydrates from `GET /api/v1/vendors/state` and persists all saved vendors, notes, sourcing lists, reports, and OTP disclosures directly via `/api/v1/*` with explicit error + retry states.

Apply migrations `supabase/migrations/20261209120000_vendor_marketplace_backend.sql` and `supabase/migrations/20261215120000_production_audit_fixes.sql` before enabling these calls. The Postman collection is `postman/Vendor-Marketplace-Backend.postman_collection.json`.
