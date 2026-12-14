# Client portal backend integration guide

This backend is scoped strictly to users whose server-controlled Supabase `app_metadata.role` is `"client"` (`isClientPortalUser` in `lib/auth/roles.ts`; client-writable `user_metadata.role` is never trusted). Existing non-client APIs remain isolated for workspace users. All client APIs are under `/api/v1/client/*` and use the existing SSR cookie session or `Authorization: Bearer <access_token>`.

## Demo accounts

The optional seed file is `supabase/client_portal_seed.sql`.

| Email | Password | Project |
|---|---|---|
| `client.arjun@example.test` | `Client#2026A!` | `PRJ-DEMO-001` |
| `client.priya@example.test` | `Client#2026B!` | `PRJ-DEMO-002` |
| `client.rohan@example.test` | `Client#2026C!` | `PRJ-DEMO-003` |

Use the existing `POST /api/v1/auth/login` flow to establish the session. In environments with email OTP enabled, complete the OTP step as normal.

## Frontend module mapping

Use the APIs below as the data source for the Figma screens. Keep the selected `projectId` in client portal state; pass it to every list request so the dashboard and module screens stay project-scoped.

| UI module | API | Use |
|---|---|---|
| Dashboard | `GET /api/v1/client/dashboard?projectId=` | Project header, BOQ/invoice/document summaries, manager details |
| Project switcher | `GET /api/v1/client/projects` | Available client-linked projects |
| BOQ list/detail | `GET /api/v1/client/boqs`, `GET /api/v1/client/boqs/:id` | Table, totals, version, room/category/item hierarchy |
| BOQ approval | `POST /api/v1/client/boqs/:id/decision` | Approve or request minor/major revision/reject; send the detail `version` to prevent stale approvals |
| Proposals | `GET /api/v1/client/proposals`, `GET /api/v1/client/proposals/:id` | Proposal cards/detail and PDF link |
| Proposal decision | `POST /api/v1/client/proposals/:id/decision` | Body `{ decision: "approved" | "revisions" | "rejected", comment? }` |
| Invoices | `GET /api/v1/client/invoices` | Invoice table plus `{ summary }` totals |
| Invoice detail | `GET /api/v1/client/invoices/:id` | Line items, outstanding amount, bank details, payment history |
| Pay / transaction proof | `POST /api/v1/client/invoices/:id/pay` | Records a client payment transaction; supports `method`, `reference`, `notes`, and retry-safe `idempotencyKey` |
| Documents | `GET /api/v1/client/documents` | Project files and proposal/contract signature state |
| Document signing | `POST /api/v1/client/projects/:projectId/documents/:documentId/sign` | Body includes `signerName`, `consent`, and optional signature data |
| Approvals screen | `GET /api/v1/client/approvals` | Combined BOQ, proposal, and activity approval feed |

## Request examples

```ts
const headers = {
  Authorization: `Bearer ${accessToken}`,
  "Content-Type": "application/json",
};

const dashboard = await fetch(`/api/v1/client/dashboard?projectId=${projectId}`, { headers });
const boqs = await fetch(`/api/v1/client/boqs?projectId=${projectId}&page=1&pageSize=20`, { headers });

await fetch(`/api/v1/client/boqs/${boqId}/decision`, {
  method: "POST",
  headers,
  body: JSON.stringify({ action: "APPROVE", version: boq.version, confirmation: true }),
});

await fetch(`/api/v1/client/invoices/${invoiceId}/pay`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    amount: invoice.outstanding,
    method: "bank_transfer",
    reference: "UTR-12345",
    idempotencyKey: crypto.randomUUID(),
  }),
});
```

Successful responses use the existing API envelope (`data`, `requestId`). On error, handle `401` by refreshing/re-authenticating, `403` as an access/role problem, `404` as a stale project/document, and `409` as a stale BOQ/proposal/payment retry conflict.

## Access and security notes

- Client APIs reject non-client users before any client handler runs, and no fallback mock data or fabricated manager/company bank details are returned if a query or API call fails.
- Payment submissions execute through the atomic Postgres RPC `record_client_invoice_payment` (preventing negative amounts, voided/locked invoice writes, and race-condition overpayments) and support idempotency keys. Connect Razorpay/Stripe gateway verification separately before calling `/pay` in live card checkout.
- Apply migrations through `20261215120000_production_audit_fixes.sql` (which backfills `raw_app_meta_data.role = 'client'` for verified `client_project_access` users and installs `record_client_invoice_payment`).

