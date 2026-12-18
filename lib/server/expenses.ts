import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import * as XLSX from "xlsx";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { expenseCreateSchema, expensePatchSchema, fieldErrors } from "@/lib/api/validation";
import type { ServerRouteDeps } from "./types";

const EXPENSE_BUCKET = "expense-receipts";
const MAX_RECEIPT_BYTES = 2 * 1024 * 1024;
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

export function computeExpenseAmounts(
  baseAmount: number,
  taxApplicable: boolean,
  taxRate: number | null | undefined
) {
  const base = round2(baseAmount);
  if (!taxApplicable || !taxRate || taxRate <= 0) {
    return { baseAmount: base, taxAmount: 0, totalAmount: base };
  }
  const taxAmount = round2((base * taxRate) / 100);
  return { baseAmount: base, taxAmount, totalAmount: round2(base + taxAmount) };
}

function receiptExtension(name: string, mime: string) {
  const lower = mime.toLowerCase();
  if (lower === "application/pdf") return "pdf";
  if (lower === "image/png") return "png";
  if (lower === "image/webp") return "webp";
  if (lower === "image/jpeg" || lower === "image/jpg") return "jpg";
  const ext = name.split(".").pop()?.toLowerCase() || "";
  if (["pdf", "png", "webp", "jpg", "jpeg"].includes(ext)) return ext === "jpeg" ? "jpg" : ext;
  return "";
}

async function resolveSignedReceiptUrl(
  admin: SupabaseClient | null,
  receiptPath: string | null | undefined
): Promise<string | null> {
  if (!admin || !receiptPath) return null;
  try {
    const { data, error } = await admin.storage
      .from(EXPENSE_BUCKET)
      .createSignedUrl(receiptPath, 3600);
    return error || !data?.signedUrl ? null : data.signedUrl;
  } catch {
    return null;
  }
}

async function expenseDto(
  row: Record<string, any>,
  admin: SupabaseClient | null,
  canViewFinancials: boolean
) {
  const receiptUrl = row.receipt_path
    ? `/api/v1/expenses/${row.id}/receipt`
    : null;
  const signedUrl = row.receipt_path
    ? await resolveSignedReceiptUrl(admin, String(row.receipt_path))
    : null;

  return {
    id: String(row.id),
    code: String(row.expense_code),
    type: String(row.expense_type),
    date: String(row.expense_date).slice(0, 10),
    baseAmount: canViewFinancials ? Number(row.base_amount || 0) : null,
    taxApplicable: Boolean(row.tax_applicable),
    taxRate: row.tax_rate != null ? Number(row.tax_rate) : null,
    taxAmount: canViewFinancials ? Number(row.tax_amount || 0) : null,
    totalAmount: canViewFinancials ? Number(row.total_amount || 0) : null,
    category: String(row.category),
    projectId: row.project_id ? String(row.project_id) : null,
    projectName: row.project_name ? String(row.project_name) : null,
    projectType: row.project_type ? String(row.project_type) : null,
    paymentMethod: String(row.payment_method),
    reference: row.reference ? String(row.reference) : null,
    receipt: row.receipt_path
      ? {
          name: String(row.receipt_name || "receipt"),
          type: String(row.receipt_mime || "application/octet-stream"),
          size: Number(row.receipt_size || 0),
          url: signedUrl || receiptUrl || "",
          path: String(row.receipt_path),
        }
      : null,
    createdBy: row.created_by_name ? String(row.created_by_name) : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function handleExpensesApi(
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

  // POST /api/v1/expenses/receipts/upload
  if (request.method === "POST" && route === "expenses/receipts/upload") {
    const scoped = await deps.workspaceAccess(supabase, id, true);
    if ("response" in scoped) return scoped.response;
    if (!admin) return deps.fail("INTERNAL_ERROR", "Receipt storage is not configured.", 500, id);

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return deps.fail("VALIDATION_ERROR", "Multipart form upload is required.", 400, id);
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      return deps.fail("VALIDATION_ERROR", "Receipt file is required.", 400, id);
    }
    if (file.size < 1 || file.size > MAX_RECEIPT_BYTES) {
      return deps.fail("VALIDATION_ERROR", "Receipt size must be under 2 MB.", 400, id);
    }

    const ext = receiptExtension(file.name, file.type);
    if (!ext || (file.type && !ALLOWED_MIME.has(file.type.toLowerCase()))) {
      return deps.fail("VALIDATION_ERROR", "Upload PNG, JPG, WebP, or PDF receipts only.", 400, id);
    }

    const path = `${scoped.access.workspaceId}/${crypto.randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const upload = await admin.storage.from(EXPENSE_BUCKET).upload(path, buffer, {
      contentType: file.type || (ext === "pdf" ? "application/pdf" : `image/${ext === "jpg" ? "jpeg" : ext}`),
      upsert: false,
    });
    if (upload.error) {
      return deps.fail("INTERNAL_ERROR", "Receipt could not be stored.", 500, id);
    }
    const url = await resolveSignedReceiptUrl(admin, path);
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

  // GET /api/v1/expenses/:id/receipt
  const receiptMatch = route.match(/^expenses\/([^/]+)\/receipt$/);
  if (request.method === "GET" && receiptMatch) {
    const scoped = await deps.workspaceAccess(supabase, id, false);
    if ("response" in scoped) return scoped.response;
    const { data, error } = await supabase
      .from("expenses")
      .select("id, receipt_path, receipt_name, receipt_mime")
      .eq("workspace_id", scoped.access.workspaceId)
      .eq("id", receiptMatch[1])
      .is("archived_at", null)
      .maybeSingle();
    if (error || !data) return deps.fail("NOT_FOUND", "Expense was not found.", 404, id);
    if (!data.receipt_path) return deps.fail("NOT_FOUND", "No receipt attached.", 404, id);
    if (!admin) return deps.fail("INTERNAL_ERROR", "Receipt storage is not configured.", 500, id);
    const dl = await admin.storage.from(EXPENSE_BUCKET).download(String(data.receipt_path));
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

  // GET /api/v1/expenses/summary?projectId=...
  if (request.method === "GET" && route === "expenses/summary") {
    const scoped = await deps.workspaceAccess(supabase, id, false);
    if ("response" in scoped) return scoped.response;
    const projectId = request.nextUrl.searchParams.get("projectId");
    let query = supabase
      .from("expenses")
      .select("base_amount, tax_amount, total_amount, project_id")
      .eq("workspace_id", scoped.access.workspaceId)
      .is("archived_at", null);
    if (projectId) query = query.eq("project_id", projectId);
    const res = await query;
    if (res.error) return deps.fail("INTERNAL_ERROR", "Expense summary could not be loaded.", 500, id);
    const rows = res.data || [];
    const total = round2(rows.reduce((s, r: any) => s + Number(r.total_amount || 0), 0));
    const tax = round2(rows.reduce((s, r: any) => s + Number(r.tax_amount || 0), 0));
    return deps.ok(
      {
        count: rows.length,
        totalAmount: scoped.access.permissions.canViewFinancials ? total : null,
        taxAmount: scoped.access.permissions.canViewFinancials ? tax : null,
      },
      200,
      id
    );
  }

  // GET /api/v1/expenses/export
  if (request.method === "GET" && route === "expenses/export") {
    const scoped = await deps.workspaceAccess(supabase, id, false);
    if ("response" in scoped) return scoped.response;
    if (!scoped.access.permissions.canExport) {
      return deps.fail("FORBIDDEN", "You do not have permission to export expenses.", 403, id);
    }
    const listRes = await supabase
      .from("expenses")
      .select("*")
      .eq("workspace_id", scoped.access.workspaceId)
      .is("archived_at", null)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (listRes.error) return deps.fail("INTERNAL_ERROR", "Failed to export expenses.", 500, id);
    const canViewFin = scoped.access.permissions.canViewFinancials;
    const rows = (listRes.data || []).map((r: any) => ({
      "Expense ID": r.expense_code,
      Date: String(r.expense_date).slice(0, 10),
      Type: r.expense_type,
      Category: r.category,
      Project: r.project_name || "Office / Overhead",
      "Payment Method": r.payment_method,
      Reference: r.reference || "",
      "Base Amount": canViewFin ? Number(r.base_amount || 0) : "Restricted",
      "GST Rate %": r.tax_applicable ? Number(r.tax_rate || 0) : 0,
      "Tax Amount": canViewFin ? Number(r.tax_amount || 0) : "Restricted",
      "Total Amount": canViewFin ? Number(r.total_amount || 0) : "Restricted",
      Receipt: r.receipt_name || "None",
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Message: "No expenses found" }]);
    XLSX.utils.book_append_sheet(wb, ws, "Expenses");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    return new Response(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="expenses-${new Date().toISOString().slice(0, 10)}.xlsx"`,
        "Cache-Control": "no-store",
        "X-Request-Id": id,
      },
    });
  }

  // GET /api/v1/expenses or POST /api/v1/expenses
  if (route === "expenses") {
    if (request.method === "GET") {
      const scoped = await deps.workspaceAccess(supabase, id, false);
      if ("response" in scoped) return scoped.response;
      const wid = scoped.access.workspaceId;
      const sp = request.nextUrl.searchParams;
      const page = Math.max(1, Number(sp.get("page") || 1) || 1);
      const pageSize = Math.min(200, Math.max(1, Number(sp.get("pageSize") || 50) || 50));

      let query = supabase
        .from("expenses")
        .select("*")
        .eq("workspace_id", wid)
        .is("archived_at", null)
        .order("expense_date", { ascending: false })
        .order("created_at", { ascending: false });

      const type = sp.get("type")?.trim();
      const category = sp.get("category")?.trim();
      const projectId = sp.get("projectId")?.trim();
      const method = sp.get("method")?.trim();
      const dateFrom = sp.get("dateFrom")?.trim();
      const dateTo = sp.get("dateTo")?.trim();
      const search = sp.get("search")?.trim().toLowerCase() || "";
      const receipt = sp.get("receipt")?.trim();

      if (type && type !== "all") query = query.eq("expense_type", type);
      if (category && category !== "all") query = query.eq("category", category);
      if (projectId && projectId !== "all") query = query.eq("project_id", projectId);
      if (method && method !== "all") query = query.eq("payment_method", method);
      if (dateFrom) query = query.gte("expense_date", dateFrom);
      if (dateTo) query = query.lte("expense_date", dateTo);
      if (receipt === "attached") query = query.not("receipt_path", "is", null);
      if (receipt === "missing") query = query.is("receipt_path", null);

      const res = await query;
      if (res.error) return deps.fail("INTERNAL_ERROR", "Expenses could not be loaded.", 500, id);

      let rows = res.data || [];
      if (search) {
        rows = rows.filter((r: any) =>
          [
            r.expense_code,
            r.project_name,
            r.category,
            r.reference,
            r.payment_method,
            String(r.total_amount ?? ""),
            String(r.base_amount ?? ""),
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(search)
        );
      }

      const canViewFin = scoped.access.permissions.canViewFinancials;
      const total = rows.length;
      const totalAmount = round2(rows.reduce((s, r: any) => s + Number(r.total_amount || 0), 0));
      const totalTax = round2(rows.reduce((s, r: any) => s + Number(r.tax_amount || 0), 0));
      const slice = rows.slice((page - 1) * pageSize, page * pageSize);
      const items = await Promise.all(slice.map((r: any) => expenseDto(r, admin, canViewFin)));

      return deps.ok(
        {
          items,
          total,
          page,
          pageSize,
          hasMore: page * pageSize < total,
          totals: {
            amount: canViewFin ? totalAmount : null,
            tax: canViewFin ? totalTax : null,
          },
        },
        200,
        id
      );
    }

    if (request.method === "POST") {
      const scoped = await deps.workspaceAccess(supabase, id, true);
      if ("response" in scoped) return scoped.response;
      const raw = await deps.body(request);
      const parsed = expenseCreateSchema.safeParse(raw);
      if (!parsed.success) {
        return deps.fail("VALIDATION_ERROR", "Invalid expense details.", 400, id, fieldErrors(parsed.error));
      }

      const d = parsed.data;
      const today = new Date().toISOString().slice(0, 10);
      if (d.date > today) {
        return deps.fail("VALIDATION_ERROR", "Expense date cannot be in the future.", 400, id);
      }

      let projectId: string | null = null;
      let projectName: string | null = null;
      let projectType: string | null = null;

      if (d.type === "project") {
        if (!d.projectId) {
          return deps.fail("VALIDATION_ERROR", "Choose a project for project expenses.", 400, id);
        }
        const proj = await supabase
          .from("projects")
          .select("id, name, project_type")
          .eq("workspace_id", scoped.access.workspaceId)
          .eq("id", d.projectId)
          .maybeSingle();
        if (proj.error || !proj.data) {
          return deps.fail("NOT_FOUND", "Selected project was not found in this workspace.", 404, id);
        }
        projectId = proj.data.id;
        projectName = proj.data.name;
        projectType = proj.data.project_type || null;
      }

      const amounts = computeExpenseAmounts(d.baseAmount, d.taxApplicable, d.taxRate);
      if (d.receiptPath && !d.receiptPath.startsWith(`${scoped.access.workspaceId}/`)) {
        return deps.fail("FORBIDDEN", "Invalid receipt path for workspace.", 403, id);
      }

      const codeClient = admin || supabase;
      const codeRes = await codeClient.rpc("next_expense_code", { p_workspace_id: scoped.access.workspaceId });
      const expenseCode =
        typeof codeRes.data === "string" && codeRes.data
          ? codeRes.data
          : `EXP-${Date.now().toString().slice(-6)}`;

      const created = await supabase
        .from("expenses")
        .insert({
          workspace_id: scoped.access.workspaceId,
          expense_code: expenseCode,
          expense_type: d.type,
          expense_date: d.date,
          base_amount: amounts.baseAmount,
          tax_applicable: d.taxApplicable,
          tax_rate: d.taxApplicable ? (d.taxRate ?? 18) : null,
          tax_amount: amounts.taxAmount,
          total_amount: amounts.totalAmount,
          category: d.category,
          project_id: projectId,
          project_name: projectName,
          project_type: projectType,
          payment_method: d.paymentMethod,
          reference: d.reference || null,
          receipt_path: d.receiptPath || null,
          receipt_name: d.receiptName || null,
          receipt_mime: d.receiptMime || null,
          receipt_size: d.receiptSize ?? null,
          created_by: scoped.access.userId,
          created_by_name: scoped.access.displayName || scoped.access.email || "Team member",
          updated_by: scoped.access.userId,
        })
        .select("*")
        .single();

      if (created.error || !created.data) {
        return deps.fail("VALIDATION_ERROR", "Expense could not be created.", 400, id);
      }

      await deps.audit(supabase, "expense.created", id, { expenseId: created.data.id });
      return deps.ok(
        await expenseDto(created.data, admin, scoped.access.permissions.canViewFinancials),
        201,
        id
      );
    }
  }

  // PATCH/DELETE /api/v1/expenses/:expenseId
  const itemMatch = route.match(/^expenses\/([^/]+)$/);
  if (itemMatch) {
    const expenseId = itemMatch[1];
    if (request.method === "PATCH") {
      const scoped = await deps.workspaceAccess(supabase, id, true);
      if ("response" in scoped) return scoped.response;
      const raw = await deps.body(request);
      const parsed = expensePatchSchema.safeParse(raw);
      if (!parsed.success) {
        return deps.fail("VALIDATION_ERROR", "Invalid expense update payload.", 400, id);
      }

      const existing = await supabase
        .from("expenses")
        .select("*")
        .eq("workspace_id", scoped.access.workspaceId)
        .eq("id", expenseId)
        .is("archived_at", null)
        .maybeSingle();
      if (existing.error || !existing.data) {
        return deps.fail("NOT_FOUND", "Expense was not found.", 404, id);
      }

      const cur = existing.data;
      const d = parsed.data;
      const nextType = d.type ?? cur.expense_type;
      const nextDate = d.date ?? String(cur.expense_date).slice(0, 10);
      if (nextDate > new Date().toISOString().slice(0, 10)) {
        return deps.fail("VALIDATION_ERROR", "Expense date cannot be in the future.", 400, id);
      }

      let projectId = d.projectId !== undefined ? d.projectId : cur.project_id;
      let projectName = cur.project_name;
      let projectType = cur.project_type;
      if (nextType === "office") {
        projectId = null;
        projectName = null;
        projectType = null;
      } else if (projectId) {
        const proj = await supabase
          .from("projects")
          .select("id, name, project_type")
          .eq("workspace_id", scoped.access.workspaceId)
          .eq("id", projectId)
          .maybeSingle();
        if (proj.error || !proj.data) {
          return deps.fail("NOT_FOUND", "Project was not found.", 404, id);
        }
        projectId = proj.data.id;
        projectName = proj.data.name;
        projectType = proj.data.project_type || null;
      } else {
        return deps.fail("VALIDATION_ERROR", "Project is required for project expenses.", 400, id);
      }

      const nextBase = d.baseAmount ?? Number(cur.base_amount);
      const nextTaxApp = d.taxApplicable ?? Boolean(cur.tax_applicable);
      const nextTaxRate = d.taxRate !== undefined ? d.taxRate : (cur.tax_rate != null ? Number(cur.tax_rate) : 18);
      const amounts = computeExpenseAmounts(nextBase, nextTaxApp, nextTaxRate);

      if (d.receiptPath && !d.receiptPath.startsWith(`${scoped.access.workspaceId}/`)) {
        return deps.fail("FORBIDDEN", "Invalid receipt path for workspace.", 403, id);
      }

      const patchValues: Record<string, unknown> = {
        expense_type: nextType,
        expense_date: nextDate,
        base_amount: amounts.baseAmount,
        tax_applicable: nextTaxApp,
        tax_rate: nextTaxApp ? nextTaxRate : null,
        tax_amount: amounts.taxAmount,
        total_amount: amounts.totalAmount,
        category: d.category ?? cur.category,
        project_id: projectId,
        project_name: projectName,
        project_type: projectType,
        payment_method: d.paymentMethod ?? cur.payment_method,
        reference: d.reference !== undefined ? d.reference : cur.reference,
        updated_by: scoped.access.userId,
      };
      if (d.clearReceipt) {
        patchValues.receipt_path = null;
        patchValues.receipt_name = null;
        patchValues.receipt_mime = null;
        patchValues.receipt_size = null;
      } else if (d.receiptPath !== undefined) {
        patchValues.receipt_path = d.receiptPath;
        patchValues.receipt_name = d.receiptName ?? null;
        patchValues.receipt_mime = d.receiptMime ?? null;
        patchValues.receipt_size = d.receiptSize ?? null;
      }

      const updated = await supabase
        .from("expenses")
        .update(patchValues)
        .eq("workspace_id", scoped.access.workspaceId)
        .eq("id", expenseId)
        .select("*")
        .single();
      if (updated.error || !updated.data) {
        return deps.fail("VALIDATION_ERROR", "Expense could not be updated.", 400, id);
      }
      await deps.audit(supabase, "expense.updated", id, { expenseId });
      return deps.ok(
        await expenseDto(updated.data, admin, scoped.access.permissions.canViewFinancials),
        200,
        id
      );
    }

    if (request.method === "DELETE") {
      const scoped = await deps.workspaceAccess(supabase, id, true);
      if ("response" in scoped) return scoped.response;
      const archived = await supabase
        .from("expenses")
        .update({ archived_at: new Date().toISOString(), updated_by: scoped.access.userId })
        .eq("workspace_id", scoped.access.workspaceId)
        .eq("id", expenseId)
        .is("archived_at", null)
        .select("id")
        .maybeSingle();
      if (archived.error || !archived.data) {
        return deps.fail("NOT_FOUND", "Expense was not found.", 404, id);
      }
      await deps.audit(supabase, "expense.deleted", id, { expenseId });
      return deps.ok({ deleted: true }, 200, id);
    }
  }

  return null;
}
