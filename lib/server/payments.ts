import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { paymentPatchSchema } from "@/lib/api/validation";
import type { ServerRouteDeps } from "./types";

const PAYMENT_BUCKET = "payment-receipts";
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "application/pdf",
]);

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function receiptExt(name: string, mime: string) {
  const lower = mime.toLowerCase();
  if (lower === "application/pdf") return "pdf";
  if (lower === "image/png") return "png";
  if (lower === "image/webp") return "webp";
  if (lower === "image/jpeg" || lower === "image/jpg") return "jpg";
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (["pdf", "png", "webp", "jpg", "jpeg"].includes(ext)) return ext === "jpeg" ? "jpg" : ext;
  return "";
}

async function resolveSignedPaymentReceipt(
  admin: SupabaseClient | null,
  receiptPath: string | null | undefined
): Promise<string | null> {
  if (!admin || !receiptPath) return null;
  try {
    const { data, error } = await admin.storage
      .from(PAYMENT_BUCKET)
      .createSignedUrl(receiptPath, 3600);
    return error || !data?.signedUrl ? null : data.signedUrl;
  } catch {
    return null;
  }
}

function mapInvoiceStatusToPaymentStatus(invStatus: string, balance: number, dueDate: string | null): "paid" | "partial" | "pending" | "overdue" {
  if (balance <= 0 || invStatus === "paid") return "paid";
  if (dueDate && dueDate < new Date().toISOString().slice(0, 10) && balance > 0) {
    return "overdue";
  }
  if (invStatus === "partial") return "partial";
  return "pending";
}

function formatPaymentCode(row: Record<string, any>): string {
  if (row.payment_code && String(row.payment_code).trim()) return String(row.payment_code);
  const compact = String(row.id || "").replace(/-/g, "").slice(0, 6).toUpperCase();
  return `PAY-${compact || "00001"}`;
}

async function buildPaymentDto(
  row: Record<string, any>,
  inv: Record<string, any> | undefined,
  project: Record<string, any> | undefined,
  admin: SupabaseClient | null,
  canViewFinancials: boolean,
  currencyFallback: string
) {
  const invTotal = Number(inv?.total_amount ?? 0);
  const invPaid = Number(inv?.total_paid ?? 0);
  const balance = Math.max(0, round2(invTotal - invPaid));
  const dueDate = inv?.due_date ? String(inv.due_date).slice(0, 10) : null;
  const status = mapInvoiceStatusToPaymentStatus(String(inv?.status || "sent"), balance, dueDate);

  const signedUrl = row.receipt_path
    ? await resolveSignedPaymentReceipt(admin, String(row.receipt_path))
    : null;

  const receipt = row.receipt_path
    ? {
        name: String(row.receipt_name || "receipt"),
        type: String(row.receipt_mime || "application/octet-stream"),
        size: Number(row.receipt_size || 0),
        url: signedUrl || `/api/v1/payments/${row.id}/receipt`,
        path: String(row.receipt_path),
      }
    : null;

  return {
    id: String(row.id),
    paymentCode: formatPaymentCode(row),
    purpose: String(row.purpose || inv?.milestone || "Invoice Payment"),
    boqRef: row.boq_reference ? String(row.boq_reference) : null,
    projectId: inv?.project_id ? String(inv.project_id) : null,
    projectName: String(project?.name || inv?.project_name || "Unassigned Project"),
    projectCode: String(project?.project_code || "—"),
    invoiceId: String(row.invoice_id),
    invoiceNumber: String(inv?.manual_number || inv?.invoice_code || inv?.id || "—"),
    clientName: String(inv?.client_name || project?.client_name || "—"),
    invoiceAmount: canViewFinancials ? invTotal : 0,
    paidAmount: canViewFinancials ? Number(row.amount || 0) : 0,
    invoiceBalance: canViewFinancials ? balance : 0,
    currency: String(inv?.currency || currencyFallback || "INR"),
    paymentDate: String(row.paid_at || row.created_at).slice(0, 10),
    paidAtIso: String(row.paid_at ? `${String(row.paid_at).slice(0, 10)}T00:00:00.000Z` : row.created_at),
    method: String(row.method || "bank_transfer"),
    status,
    reference: row.reference ? String(row.reference) : null,
    notes: row.notes ? String(row.notes) : null,
    receipt,
    recordedBy: row.recorded_by ? String(row.recorded_by) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at || row.created_at),
    isMock: false,
  };
}

export async function handlePaymentsApi(
  request: NextRequest,
  supabase: SupabaseClient,
  route: string,
  id: string,
  deps: ServerRouteDeps
) {
  let admin: SupabaseClient | null = null;
  try {
    admin = createSupabaseAdminClient();
  } catch {
    admin = null;
  }

  // POST /api/v1/payments/receipts/upload
  if (request.method === "POST" && route === "payments/receipts/upload") {
    const scoped = await deps.workspaceAccess(supabase, id, true);
    if ("response" in scoped) return scoped.response;
    if (!admin) return deps.fail("INTERNAL_ERROR", "Receipt storage is not configured.", 500, id);

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return deps.fail("VALIDATION_ERROR", "Multipart upload is required.", 400, id);
    }

    const file = form.get("file");
    if (!(file instanceof File)) return deps.fail("VALIDATION_ERROR", "Receipt file is required.", 400, id);
    if (file.size < 1 || file.size > MAX_RECEIPT_BYTES) {
      return deps.fail("VALIDATION_ERROR", "Receipt file must be 5 MB or smaller.", 400, id);
    }
    const ext = receiptExt(file.name, file.type);
    if (!ext || (file.type && !ALLOWED_MIME.has(file.type.toLowerCase()))) {
      return deps.fail("VALIDATION_ERROR", "Upload PNG, JPG, WebP, or PDF receipts only.", 400, id);
    }

    const path = `${scoped.access.workspaceId}/${crypto.randomUUID()}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    const upload = await admin.storage.from(PAYMENT_BUCKET).upload(path, bytes, {
      contentType: file.type || (ext === "pdf" ? "application/pdf" : `image/${ext === "jpg" ? "jpeg" : ext}`),
      upsert: false,
    });
    if (upload.error) return deps.fail("INTERNAL_ERROR", "Receipt upload failed.", 500, id);
    const url = await resolveSignedPaymentReceipt(admin, path);
    return deps.ok(
      {
        path,
        name: file.name.slice(0, 240),
        type: file.type || "application/octet-stream",
        size: file.size,
        url,
      },
      201,
      id
    );
  }

  // GET /api/v1/payments/:paymentId/receipt
  const receiptMatch = route.match(/^payments\/([^/]+)\/receipt$/);
  if (request.method === "GET" && receiptMatch) {
    const scoped = await deps.workspaceAccess(supabase, id, false);
    if ("response" in scoped) return scoped.response;
    const { data, error } = await supabase
      .from("invoice_payments")
      .select("id, receipt_path, receipt_name, receipt_mime")
      .eq("workspace_id", scoped.access.workspaceId)
      .eq("id", receiptMatch[1])
      .maybeSingle();
    if (error || !data) return deps.fail("NOT_FOUND", "Payment was not found.", 404, id);
    if (!data.receipt_path) return deps.fail("NOT_FOUND", "No receipt attached.", 404, id);
    if (!admin) return deps.fail("INTERNAL_ERROR", "Receipt storage is not configured.", 500, id);
    const dl = await admin.storage.from(PAYMENT_BUCKET).download(String(data.receipt_path));
    if (dl.error || !dl.data) return deps.fail("NOT_FOUND", "Receipt file not found.", 404, id);
    const bytes = Buffer.from(await dl.data.arrayBuffer());
    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": String(data.receipt_mime || "application/octet-stream"),
        "Content-Disposition": `inline; filename="${String(data.receipt_name || "receipt").replace(/[^\w.-]+/g, "_")}"`,
        "Cache-Control": "private, no-store",
        "X-Request-Id": id,
      },
    });
  }

  // GET /api/v1/payments
  if (request.method === "GET" && route === "payments") {
    const scoped = await deps.workspaceAccess(supabase, id, false);
    if ("response" in scoped) return scoped.response;
    const wid = scoped.access.workspaceId;

    const [payRes, invRes, projRes, boqRes] = await Promise.all([
      supabase
        .from("invoice_payments")
        .select("*")
        .eq("workspace_id", wid)
        .order("paid_at", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("invoices")
        .select("id, invoice_code, manual_number, project_id, project_name, client_name, milestone, total_amount, total_paid, status, currency, due_date, archived_at")
        .eq("workspace_id", wid)
        .is("archived_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("projects")
        .select("id, name, project_code, client_name")
        .eq("workspace_id", wid)
        .order("created_at", { ascending: false }),
      supabase
        .from("boqs")
        .select("id, project_id, boq_number")
        .eq("workspace_id", wid)
        .order("created_at", { ascending: false }),
    ]);

    if (payRes.error || invRes.error) {
      return deps.fail("INTERNAL_ERROR", "Payments could not be loaded.", 500, id);
    }

    const invMap = new Map((invRes.data || []).map((i: any) => [String(i.id), i]));
    const projMap = new Map((projRes.data || []).map((p: any) => [String(p.id), p]));
    const boqByProj = new Map<string, string>();
    for (const b of boqRes.data || []) {
      if (b.project_id && b.boq_number && !boqByProj.has(String(b.project_id))) {
        boqByProj.set(String(b.project_id), String(b.boq_number));
      }
    }

    const canViewFin = scoped.access.permissions.canViewFinancials;
    const payments = await Promise.all(
      (payRes.data || []).map((row: any) => {
        const inv = invMap.get(String(row.invoice_id));
        const proj = inv?.project_id ? projMap.get(String(inv.project_id)) : undefined;
        return buildPaymentDto(row, inv, proj, admin, canViewFin, scoped.access.currency);
      })
    );

    const projects = (projRes.data || []).map((p: any) => ({
      id: String(p.id),
      name: String(p.name),
      projectCode: String(p.project_code || "—"),
      clientName: String(p.client_name || "—"),
      boqRef: boqByProj.get(String(p.id)) || null,
    }));

    const invoices = (invRes.data || []).map((inv: any) => {
      const proj = inv.project_id ? projMap.get(String(inv.project_id)) : undefined;
      const totalAmt = Number(inv.total_amount || 0);
      const totalPaid = Number(inv.total_paid || 0);
      return {
        id: String(inv.id),
        invoiceNumber: String(inv.manual_number || inv.invoice_code || inv.id),
        systemCode: inv.invoice_code ? String(inv.invoice_code) : null,
        projectId: inv.project_id ? String(inv.project_id) : null,
        projectName: String(proj?.name || inv.project_name || "Unassigned Project"),
        projectCode: proj?.project_code ? String(proj.project_code) : null,
        boqRef: inv.project_id ? boqByProj.get(String(inv.project_id)) || null : null,
        clientName: String(inv.client_name || proj?.client_name || "—"),
        milestone: inv.milestone ? String(inv.milestone) : null,
        totalAmount: canViewFin ? totalAmt : 0,
        totalPaid: canViewFin ? totalPaid : 0,
        outstanding: canViewFin ? Math.max(0, round2(totalAmt - totalPaid)) : 0,
        status: String(inv.status || "sent"),
        currency: String(inv.currency || scoped.access.currency || "INR"),
        dueDate: String(inv.due_date || "").slice(0, 10),
      };
    });

    return deps.ok(
      {
        payments,
        projects,
        invoices,
        currency: scoped.access.currency || "INR",
      },
      200,
      id
    );
  }

  // POST /api/v1/payments (creates payment on an invoice with receipt & purpose)
  if (request.method === "POST" && route === "payments") {
    const scoped = await deps.workspaceAccess(supabase, id, true);
    if ("response" in scoped) return scoped.response;
    if (!scoped.access.permissions.canRecordPayment) {
      return deps.fail("FORBIDDEN", "Not allowed to record payments.", 403, id);
    }

    const raw = (await deps.body(request)) || {};
    const invoiceId = typeof raw.invoiceId === "string" ? raw.invoiceId.trim() : "";
    const amount = Number(raw.amount);
    const method = typeof raw.method === "string" ? raw.method : "bank_transfer";
    const paidAtRaw = typeof raw.paidAt === "string" && raw.paidAt ? raw.paidAt : new Date().toISOString().slice(0, 10);

    if (!invoiceId || !Number.isFinite(amount) || amount <= 0) {
      return deps.fail("VALIDATION_ERROR", "invoiceId and positive amount are required.", 400, id);
    }
    if (!["cash", "bank_transfer", "card", "upi", "cheque", "other"].includes(method)) {
      return deps.fail("VALIDATION_ERROR", "Invalid payment method.", 400, id);
    }
    if (raw.receiptPath && !String(raw.receiptPath).startsWith(`${scoped.access.workspaceId}/`)) {
      return deps.fail("FORBIDDEN", "Invalid receipt path for workspace.", 403, id);
    }

    const db = admin || supabase;
    const rpcRes = await db.rpc("record_workspace_invoice_payment", {
      p_workspace_id: scoped.access.workspaceId,
      p_invoice_id: invoiceId,
      p_user_id: scoped.access.userId,
      p_amount: round2(amount),
      p_paid_at: paidAtRaw.slice(0, 10),
      p_method: method,
      p_reference: raw.reference ? String(raw.reference).slice(0, 200) : null,
      p_notes: raw.notes ? String(raw.notes).slice(0, 1000) : null,
      p_purpose: raw.purpose ? String(raw.purpose).slice(0, 200) : null,
      p_boq_reference: raw.boqReference ? String(raw.boqReference).slice(0, 120) : null,
      p_receipt_path: raw.receiptPath ? String(raw.receiptPath) : null,
      p_receipt_name: raw.receiptName ? String(raw.receiptName).slice(0, 240) : null,
      p_receipt_mime: raw.receiptMime ? String(raw.receiptMime).slice(0, 120) : null,
      p_receipt_size: raw.receiptSize != null ? Number(raw.receiptSize) : null,
    });

    if (rpcRes.error || !rpcRes.data) {
      const msg = rpcRes.error?.message || "Payment could not be recorded.";
      const code = msg.includes("Void") ? "CONFLICT" : msg.includes("not found") ? "NOT_FOUND" : "VALIDATION_ERROR";
      const status = code === "CONFLICT" ? 409 : code === "NOT_FOUND" ? 404 : 400;
      return deps.fail(code, msg, status, id);
    }

    const payRow = await db.from("invoice_payments").select("*").eq("id", String(rpcRes.data)).single();
    if (payRow.error || !payRow.data) {
      return deps.fail("INTERNAL_ERROR", "Recorded payment could not be loaded.", 500, id);
    }

    const refreshedInv = await db.from("invoices").select("*").eq("id", invoiceId).maybeSingle();
    const proj = refreshedInv.data?.project_id
      ? (await db.from("projects").select("id,name,project_code,client_name").eq("id", refreshedInv.data.project_id).maybeSingle()).data
      : undefined;

    await deps.audit(supabase, "payment.created", id, { paymentId: payRow.data.id, invoiceId });
    return deps.ok(
      await buildPaymentDto(
        payRow.data,
        refreshedInv.data || undefined,
        proj || undefined,
        admin,
        scoped.access.permissions.canViewFinancials,
        scoped.access.currency
      ),
      201,
      id
    );
  }

  // PATCH/DELETE /api/v1/payments/:paymentId
  const payMatch = route.match(/^payments\/([^/]+)$/);
  if (payMatch) {
    const paymentId = payMatch[1];

    if (request.method === "PATCH") {
      const scoped = await deps.workspaceAccess(supabase, id, true);
      if ("response" in scoped) return scoped.response;
      if (!scoped.access.permissions.canRecordPayment) {
        return deps.fail("FORBIDDEN", "Not allowed to edit payments.", 403, id);
      }

      const raw = await deps.body(request);
      const parsed = paymentPatchSchema.safeParse(raw);
      if (!parsed.success) {
        return deps.fail("VALIDATION_ERROR", "Invalid payment update payload.", 400, id);
      }

      const db = admin || supabase;
      const rpcRes = await db.rpc("update_workspace_invoice_payment", {
        p_workspace_id: scoped.access.workspaceId,
        p_payment_id: paymentId,
        p_user_id: scoped.access.userId,
        p_patch: parsed.data,
      });

      if (rpcRes.error || !rpcRes.data) {
        const msg = rpcRes.error?.message || "Payment could not be updated.";
        const code = msg.includes("Void") ? "CONFLICT" : msg.includes("not found") ? "NOT_FOUND" : "VALIDATION_ERROR";
        const status = code === "CONFLICT" ? 409 : code === "NOT_FOUND" ? 404 : 400;
        return deps.fail(code, msg, status, id);
      }

      const updated = await db
        .from("invoice_payments")
        .select("*")
        .eq("id", paymentId)
        .eq("workspace_id", scoped.access.workspaceId)
        .single();
      if (updated.error || !updated.data) {
        return deps.fail("VALIDATION_ERROR", "Updated payment could not be loaded.", 400, id);
      }

      const refreshedInv = await db.from("invoices").select("*").eq("id", updated.data.invoice_id).maybeSingle();
      const proj = refreshedInv.data?.project_id
        ? (await db.from("projects").select("id,name,project_code,client_name").eq("id", refreshedInv.data.project_id).maybeSingle()).data
        : undefined;

      await deps.audit(supabase, "payment.updated", id, { paymentId, invoiceId: updated.data.invoice_id });
      return deps.ok(
        await buildPaymentDto(
          updated.data,
          refreshedInv.data || undefined,
          proj || undefined,
          admin,
          scoped.access.permissions.canViewFinancials,
          scoped.access.currency
        ),
        200,
        id
      );
    }

    if (request.method === "DELETE") {
      const scoped = await deps.workspaceAccess(supabase, id, true);
      if ("response" in scoped) return scoped.response;
      if (!scoped.access.permissions.canRecordPayment) {
        return deps.fail("FORBIDDEN", "Not allowed to remove payments.", 403, id);
      }

      const db = admin || supabase;
      const existing = await db
        .from("invoice_payments")
        .select("id, invoice_id")
        .eq("workspace_id", scoped.access.workspaceId)
        .eq("id", paymentId)
        .maybeSingle();
      if (existing.error || !existing.data) {
        return deps.fail("NOT_FOUND", "Payment was not found.", 404, id);
      }

      const del = await db
        .from("invoice_payments")
        .delete()
        .eq("workspace_id", scoped.access.workspaceId)
        .eq("id", paymentId);
      if (del.error) return deps.fail("INTERNAL_ERROR", "Payment could not be deleted.", 500, id);

      await db.rpc("recalculate_invoice_payment_totals", { p_invoice_id: existing.data.invoice_id });
      await deps.audit(supabase, "payment.deleted", id, { paymentId, invoiceId: existing.data.invoice_id });
      return deps.ok({ deleted: true }, 200, id);
    }
  }

  return null;
}
