import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ServerRouteDeps } from "./types";

async function findLeadLinkedProjectIds(
  supabase: SupabaseClient,
  workspaceId: string,
  lead: Record<string, any>
): Promise<string[]> {
  const ids = new Set<string>();
  if (lead.project_id) ids.add(String(lead.project_id));

  const orParts: string[] = [];
  if (lead.email) {
    const safeEmail = String(lead.email).trim().replace(/[%_,()]/g, "");
    if (safeEmail) orParts.push(`client_email.ilike.${safeEmail}`);
  }
  if (lead.name) {
    const safeName = String(lead.name).trim().replace(/[%_,()]/g, "");
    if (safeName) orParts.push(`client_name.ilike.${safeName}`);
  }

  if (orParts.length > 0) {
    const { data: matchedProjects } = await supabase
      .from("projects")
      .select("id")
      .eq("workspace_id", workspaceId)
      .is("archived_at", null)
      .or(orParts.join(","));
    for (const p of matchedProjects || []) {
      ids.add(String(p.id));
    }
  }

  return Array.from(ids);
}

async function computeBoqGrandTotals(
  supabase: SupabaseClient,
  workspaceId: string,
  boqRows: Array<{ id: string; markup_percent?: number | null; tax_percent?: number | null }>
) {
  const map = new Map<string, number>();
  if (!boqRows.length) return map;
  const boqIds = boqRows.map((b) => b.id);
  const { data: itemRows } = await supabase
    .from("boq_items")
    .select("boq_id, amount")
    .eq("workspace_id", workspaceId)
    .in("boq_id", boqIds);
  const subMap = new Map<string, number>();
  for (const row of itemRows || []) {
    subMap.set(String(row.boq_id), (subMap.get(String(row.boq_id)) || 0) + Number(row.amount || 0));
  }
  for (const b of boqRows) {
    const sub = subMap.get(b.id) || 0;
    const markup = sub * (Number(b.markup_percent ?? 0) / 100);
    const tax = (sub + markup) * (Number(b.tax_percent ?? 18) / 100);
    map.set(b.id, Math.round((sub + markup + tax) * 100) / 100);
  }
  return map;
}

export async function computeLeadStats(
  supabase: SupabaseClient,
  workspaceId: string,
  lead: Record<string, any>,
  currency: string,
  canViewFinancials: boolean
) {
  const projectIds = await findLeadLinkedProjectIds(supabase, workspaceId, lead);
  if (projectIds.length === 0) {
    return {
      projectIds: [],
      stats: {
        projects: 0,
        boqValue: canViewFinancials ? 0 : null,
        invoicesPaid: canViewFinancials ? 0 : null,
        invoicesTotal: canViewFinancials ? 0 : null,
        outstandingAmount: canViewFinancials ? 0 : null,
        expensesTotal: canViewFinancials ? 0 : null,
        currency,
      },
    };
  }

  const [boqsRes, invoicesRes, expensesRes] = await Promise.all([
    supabase
      .from("boqs")
      .select("id, markup_percent, tax_percent")
      .eq("workspace_id", workspaceId)
      .in("project_id", projectIds)
      .is("archived_at", null),
    supabase
      .from("invoices")
      .select("id, total_amount, total_paid, status")
      .eq("workspace_id", workspaceId)
      .in("project_id", projectIds)
      .is("archived_at", null),
    supabase
      .from("expenses")
      .select("id, total_amount")
      .eq("workspace_id", workspaceId)
      .in("project_id", projectIds)
      .is("archived_at", null),
  ]);

  const boqTotals = await computeBoqGrandTotals(supabase, workspaceId, (boqsRes.data || []) as any[]);
  const boqValue = Array.from(boqTotals.values()).reduce((s, v) => s + v, 0);
  const validInvoices = (invoicesRes.data || []).filter((i: any) => i.status !== "void");
  const invoicesTotal = validInvoices.reduce((s: number, i: any) => s + Number(i.total_amount || 0), 0);
  const invoicesPaid = validInvoices.reduce((s: number, i: any) => s + Number(i.total_paid || 0), 0);
  const outstandingAmount = Math.max(0, invoicesTotal - invoicesPaid);
  const expensesTotal = (expensesRes.data || []).reduce((s: number, e: any) => s + Number(e.total_amount || 0), 0);

  return {
    projectIds,
    stats: {
      projects: projectIds.length,
      boqValue: canViewFinancials ? boqValue : null,
      invoicesPaid: canViewFinancials ? invoicesPaid : null,
      invoicesTotal: canViewFinancials ? invoicesTotal : null,
      outstandingAmount: canViewFinancials ? outstandingAmount : null,
      expensesTotal: canViewFinancials ? expensesTotal : null,
      currency,
    },
  };
}

export async function handleLeadRelatedApi(
  request: NextRequest,
  supabase: SupabaseClient,
  id: string,
  leadId: string,
  deps: ServerRouteDeps,
  explicitTab?: string
) {
  const scoped = await deps.workspaceAccess(supabase, id, false);
  if ("response" in scoped) return scoped.response;

  const wid = scoped.access.workspaceId;
  const sp = request.nextUrl.searchParams;
  const tab = explicitTab || sp.get("tab") || "projects";
  const page = Math.max(1, Number(sp.get("page") || 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") || 10) || 10));
  const from = (page - 1) * pageSize;
  const search = sp.get("search")?.trim().toLowerCase() || "";

  const leadRes = await supabase
    .from("leads")
    .select("*")
    .eq("workspace_id", wid)
    .eq("id", leadId)
    .is("archived_at", null)
    .maybeSingle();

  if (leadRes.error || !leadRes.data) {
    return deps.fail("NOT_FOUND", "Lead was not found.", 404, id);
  }

  const projectIds = await findLeadLinkedProjectIds(supabase, wid, leadRes.data);
  const canViewFin = scoped.access.permissions.canViewFinancials;

  const paginate = (items: any[]) => {
    const filtered = search
      ? items.filter((item) => JSON.stringify(item).toLowerCase().includes(search))
      : items;
    const total = filtered.length;
    const slice = filtered.slice(from, from + pageSize);
    return deps.ok(
      { items: slice, page, pageSize, total, hasMore: from + slice.length < total },
      200,
      id
    );
  };

  if (tab === "moodboards") {
    const { data } = await supabase
      .from("mood_boards")
      .select("id,name,status,project_id,lead_id,updated_at,created_at")
      .eq("workspace_id", wid)
      .neq("status", "ARCHIVED")
      .order("updated_at", { ascending: false });
    const projectSet = new Set(projectIds);
    const matched = (data || [])
      .filter((b: any) => String(b.lead_id || "") === leadId || (b.project_id && projectSet.has(String(b.project_id))))
      .map((b: any) => ({
        id: b.id,
        name: b.name,
        status: b.status,
        projectId: b.project_id,
        updatedAt: b.updated_at,
        createdAt: b.created_at,
      }));
    return paginate(matched);
  }

  if (projectIds.length === 0) {
    return paginate([]);
  }

  if (tab === "projects") {
    const { data, error } = await supabase
      .from("projects")
      .select("id,project_code,name,project_type,status,workflow_stage,approved_budget,project_value,location,created_at,updated_at")
      .eq("workspace_id", wid)
      .in("id", projectIds)
      .is("archived_at", null)
      .order("updated_at", { ascending: false });
    if (error) return deps.fail("INTERNAL_ERROR", "Lead projects could not be loaded.", 500, id);
    return paginate(
      (data || []).map((p: any) => ({
        id: p.id,
        code: p.project_code,
        name: p.name,
        type: p.project_type,
        status: p.workflow_stage || p.status,
        amount: canViewFin ? (p.approved_budget ?? p.project_value ?? 0) : null,
        location: p.location,
        updatedAt: p.updated_at,
      }))
    );
  }

  if (tab === "boqs") {
    const { data, error } = await supabase
      .from("boqs")
      .select("id,boq_number,status,version,markup_percent,tax_percent,project_id,updated_at")
      .eq("workspace_id", wid)
      .in("project_id", projectIds)
      .is("archived_at", null)
      .order("updated_at", { ascending: false });
    if (error) return deps.fail("INTERNAL_ERROR", "Lead BOQs could not be loaded.", 500, id);
    const totals = await computeBoqGrandTotals(supabase, wid, (data || []) as any[]);
    return paginate(
      (data || []).map((b: any) => ({
        id: b.id,
        code: b.boq_number,
        name: b.boq_number,
        version: b.version,
        status: b.status,
        amount: canViewFin ? (totals.get(b.id) ?? 0) : null,
        projectId: b.project_id,
        updatedAt: b.updated_at,
      }))
    );
  }

  if (tab === "proposals") {
    const { data, error } = await supabase
      .from("proposals")
      .select("id,proposal_code,proposal_title,project_name,status,proposed_value,project_id,updated_at")
      .eq("workspace_id", wid)
      .in("project_id", projectIds)
      .is("archived_at", null)
      .order("updated_at", { ascending: false });
    if (error) return deps.fail("INTERNAL_ERROR", "Lead proposals could not be loaded.", 500, id);
    return paginate(
      (data || []).map((p: any) => ({
        id: p.id,
        code: p.proposal_code,
        name: p.proposal_title || p.project_name || p.proposal_code,
        status: p.status,
        amount: canViewFin ? Number(p.proposed_value || 0) : null,
        projectId: p.project_id,
        updatedAt: p.updated_at,
      }))
    );
  }

  if (tab === "invoices") {
    const { data, error } = await supabase
      .from("invoices")
      .select("id,invoice_code,manual_number,status,total_amount,total_paid,due_date,project_id,updated_at")
      .eq("workspace_id", wid)
      .in("project_id", projectIds)
      .is("archived_at", null)
      .order("updated_at", { ascending: false });
    if (error) return deps.fail("INTERNAL_ERROR", "Lead invoices could not be loaded.", 500, id);
    return paginate(
      (data || []).map((i: any) => ({
        id: i.id,
        code: i.manual_number || i.invoice_code,
        name: i.manual_number || i.invoice_code,
        status: i.status,
        amount: canViewFin ? Number(i.total_amount || 0) : null,
        paidAmount: canViewFin ? Number(i.total_paid || 0) : null,
        dueDate: i.due_date,
        projectId: i.project_id,
        updatedAt: i.updated_at,
      }))
    );
  }

  if (tab === "tasks") {
    const { data, error } = await supabase
      .from("activity_tasks")
      .select("id,name,status,priority,due_date,project_id,updated_at")
      .eq("workspace_id", wid)
      .in("project_id", projectIds)
      .order("updated_at", { ascending: false });
    if (error) return deps.fail("INTERNAL_ERROR", "Lead tasks could not be loaded.", 500, id);
    return paginate(
      (data || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        status: t.status,
        priority: t.priority,
        dueDate: t.due_date,
        projectId: t.project_id,
        updatedAt: t.updated_at,
      }))
    );
  }

  if (tab === "approvals") {
    const { data, error } = await supabase
      .from("activity_approvals")
      .select("id,name,status,due_date,project_id,updated_at")
      .eq("workspace_id", wid)
      .in("project_id", projectIds)
      .order("updated_at", { ascending: false });
    if (error) return deps.fail("INTERNAL_ERROR", "Lead approvals could not be loaded.", 500, id);
    return paginate(
      (data || []).map((a: any) => ({
        id: a.id,
        name: a.name,
        status: a.status,
        dueDate: a.due_date,
        projectId: a.project_id,
        updatedAt: a.updated_at,
      }))
    );
  }

  return paginate([]);
}
