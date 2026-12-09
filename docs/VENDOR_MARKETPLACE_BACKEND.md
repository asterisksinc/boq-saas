# Vendor Marketplace backend

The backend now supports the 15 Vendor Marketplace Figma states: empty and active discovery, map/radius search, saved and recently viewed vendors, vendor profile tabs, sourcing lists, private notes, contact history, and secure OTP contact disclosure.

## API

All endpoints are under `/api/v1` and require the existing authenticated workspace session.

| Screen capability | Endpoint |
| --- | --- |
| Categories, places, radius metadata | `GET /vendors/meta` |
| Search and map results | `GET /vendors?q=&place=&radius=&quick=&advanced=&sort=` |
| Vendor profile | `GET /vendors/:vendorId` |
| Saved vendors | `GET /saved-vendors`, `PUT/DELETE /saved-vendors/:vendorId` |
| Recently viewed | `GET /recent-vendors` |
| Sourcing lists | `GET/POST /sourcing-lists`, `GET/PATCH/DELETE /sourcing-lists/:listId` |
| List items | `POST/PATCH/DELETE /sourcing-lists/:listId/items/:vendorId` (`PATCH` toggles `shortlisted`) |
| Company-private note | `GET/PUT/PATCH /vendors/:vendorId/notes` with `{ "note": "..." }` |
| Contact history | `GET /contact-disclosures` |
| Request contact OTP | `POST /vendors/:vendorId/contact-disclosures` with `{ "method": "email" | "sms" }` |
| Verify contact | `POST /contact-disclosures/:challengeId/verify` with `{ "code": "123456" }` |

Public vendor responses never include phone, email, or street address. Contact data is returned only after a successful disclosure verification and is persisted as a workspace-level access event. OTP challenges expire after five minutes, allow five attempts, and have a thirty-second resend window. Local development returns `devCode: 123456`; production must be wired to the configured email/SMS provider before launch.

## Frontend integration

Use the existing API client and forward the authenticated session. The discovery screen should request `GET /vendors` whenever query, place, radius, filters, or sort changes. Render `exact` first, then `related`; `outsideRadius`, `nearbyCities`, and `certifiedOnly` drive the empty/expanded-radius states. Keep `distanceKm` null vendors off the map.

The profile screen calls `GET /vendors/:id`, then uses `PUT /saved-vendors/:id`, the sourcing-list item endpoint, and the notes endpoint for actions. The secure-contact modal calls the disclosure endpoint, stores `challengeId`, then posts the code to verify; replace the local-only `devCode` path with your OTP UI in production.

Apply the migration `supabase/migrations/20261209120000_vendor_marketplace_backend.sql` before enabling these calls. The ready-to-import Postman collection is `postman/Vendor-Marketplace-Backend.postman_collection.json`.
