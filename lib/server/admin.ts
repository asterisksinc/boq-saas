import type { NextRequest } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isPlatformAdminUser } from "@/lib/auth/roles";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { adminBlogSchema, adminCmsSchema, adminOfferSchema } from "@/lib/api/validation";
import type { ServerRouteDeps } from "./types";

async function requirePlatformAdmin(supabase: SupabaseClient, id: string, deps: ServerRouteDeps) {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return { response: deps.fail("UNAUTHENTICATED", "Authentication is required.", 401, id) } as const;
  }
  if (!isPlatformAdminUser(data.user)) {
    return { response: deps.fail("FORBIDDEN", "Platform administrator privileges are required.", 403, id) } as const;
  }
  let adminDb: SupabaseClient;
  try {
    adminDb = createSupabaseAdminClient();
  } catch {
    return { response: deps.fail("INTERNAL_ERROR", "Service-role client is not configured.", 500, id) } as const;
  }
  return { user: data.user, adminDb } as const;
}

export async function handleAdminApi(
  request: NextRequest,
  supabase: SupabaseClient,
  route: string,
  id: string,
  deps: ServerRouteDeps
) {
  const auth = await requirePlatformAdmin(supabase, id, deps);
  if ("response" in auth) return auth.response;
  const db = auth.adminDb;
  const sp = request.nextUrl.searchParams;
  const search = (sp.get("search") || "").trim().slice(0, 120).toLowerCase();

  // GET /api/v1/admin/overview
  if (route === "admin/overview" && request.method === "GET") {
    const [wsRes, usersRes, projRes, boqRes, propRes, invRes, subRes, ticketRes, contactRes] = await Promise.all([
      db.from("workspaces").select("id,name,status,created_at", { count: "exact" }),
      db.from("user_profiles").select("user_id,display_name,created_at", { count: "exact" }),
      db.from("projects").select("id,status,created_at", { count: "exact" }),
      db.from("boqs").select("id,created_at", { count: "exact" }),
      db.from("proposals").select("id,status,created_at", { count: "exact" }).is("archived_at", null),
      db.from("invoices").select("id,total_amount,total_paid,status").is("archived_at", null),
      db.from("workspace_subscriptions").select("workspace_id,status,plan_code,seats_used,subscription_plans(code,name,monthly_price,currency)"),
      db.from("support_tickets").select("id,subject,status,priority,created_at").order("created_at", { ascending: false }).limit(20),
      db.from("contact_submissions").select("id,kind,name,email,status,created_at").order("created_at", { ascending: false }).limit(20),
    ]);

    const subs = subRes.data || [];
    const activeSubs = subs.filter((s: any) => s.status === "active");
    const mrr = activeSubs.reduce((sum: number, s: any) => {
      const plan = Array.isArray(s.subscription_plans) ? s.subscription_plans[0] : s.subscription_plans;
      return sum + Number(plan?.monthly_price || 0);
    }, 0);

    const recentWorkspaces = [...(wsRes.data || [])]
      .sort((a: any, b: any) => String(b.created_at).localeCompare(String(a.created_at)))
      .slice(0, 6);

    const planCounts: Record<string, number> = {};
    for (const s of subs) {
      const key = String(s.plan_code || "starter");
      planCounts[key] = (planCounts[key] || 0) + 1;
    }

    return deps.ok(
      {
        kpis: {
          mrr,
          activeSubscriptions: activeSubs.length,
          organizations: wsRes.count ?? (wsRes.data || []).length,
          users: usersRes.count ?? (usersRes.data || []).length,
          projects: projRes.count ?? (projRes.data || []).length,
          boqs: boqRes.count ?? (boqRes.data || []).length,
          proposals: propRes.count ?? (propRes.data || []).length,
          invoices: (invRes.data || []).length,
          openTickets: (ticketRes.data || []).filter((t: any) => ["open", "in_progress"].includes(String(t.status))).length,
          contactSubmissions: (contactRes.data || []).length,
        },
        planDistribution: Object.entries(planCounts).map(([plan, count]) => ({ plan, count })),
        recentOrganizations: recentWorkspaces,
        recentTickets: ticketRes.data || [],
        recentContacts: contactRes.data || [],
      },
      200,
      id
    );
  }

  // GET / PATCH /api/v1/admin/organizations
  if (route === "admin/organizations") {
    if (request.method === "PATCH") {
      const raw = await deps.body(request);
      const wsId = typeof raw?.id === "string" ? raw.id : null;
      if (!wsId) return deps.fail("VALIDATION_ERROR", "Organization id is required.", 400, id);
      const patch: Record<string, unknown> = {};
      if (typeof raw.name === "string" && raw.name.trim()) patch.name = raw.name.trim();
      if (["active", "suspended", "archived"].includes(raw.status)) patch.status = raw.status;
      if (!Object.keys(patch).length) return deps.fail("VALIDATION_ERROR", "name or status is required.", 400, id);
      const up = await db.from("workspaces").update(patch).eq("id", wsId).select("*").single();
      return up.error ? deps.fail("VALIDATION_ERROR", "Organization update failed.", 400, id) : deps.ok(up.data, 200, id);
    }

    const [wsRes, memRes, projRes, subRes] = await Promise.all([
      db.from("workspaces").select("id,name,status,currency,created_at,updated_at").order("created_at", { ascending: false }),
      db.from("workspace_memberships").select("workspace_id,id"),
      db.from("projects").select("workspace_id,id"),
      db.from("workspace_subscriptions").select("workspace_id,status,plan_code,seats_used,subscription_plans(name,monthly_price)"),
    ]);

    const memCounts = new Map<string, number>();
    for (const m of memRes.data || []) memCounts.set(String(m.workspace_id), (memCounts.get(String(m.workspace_id)) || 0) + 1);
    const projCounts = new Map<string, number>();
    for (const p of projRes.data || []) projCounts.set(String(p.workspace_id), (projCounts.get(String(p.workspace_id)) || 0) + 1);
    const subMap = new Map<string, any>();
    for (const s of subRes.data || []) subMap.set(String(s.workspace_id), s);

    let items = (wsRes.data || []).map((w: any) => {
      const sub = subMap.get(String(w.id));
      const planObj = sub && (Array.isArray(sub.subscription_plans) ? sub.subscription_plans[0] : sub.subscription_plans);
      return {
        id: w.id,
        name: w.name,
        status: w.status,
        currency: w.currency,
        users: memCounts.get(String(w.id)) || 0,
        projects: projCounts.get(String(w.id)) || 0,
        plan: planObj?.name || sub?.plan_code || "Starter",
        monthlyPrice: Number(planObj?.monthly_price || 0),
        subscriptionStatus: sub?.status || "none",
        createdAt: w.created_at,
      };
    });
    if (search) items = items.filter((i: any) => `${i.name} ${i.plan} ${i.status}`.toLowerCase().includes(search));
    return deps.ok({ items, total: items.length }, 200, id);
  }

  // GET /api/v1/admin/users
  if (route === "admin/users" && request.method === "GET") {
    const [memRes, profRes, wsRes] = await Promise.all([
      db.from("workspace_memberships").select("id,workspace_id,user_id,role,status,joined_at").order("joined_at", { ascending: false }).limit(500),
      db.from("user_profiles").select("user_id,display_name,avatar_url,job_title,created_at"),
      db.from("workspaces").select("id,name"),
    ]);
    const profMap = new Map((profRes.data || []).map((p: any) => [String(p.user_id), p]));
    const wsMap = new Map((wsRes.data || []).map((w: any) => [String(w.id), w.name]));

    let items = (memRes.data || []).map((m: any) => {
      const p = profMap.get(String(m.user_id));
      return {
        id: m.id,
        userId: m.user_id,
        name: p?.display_name || "Workspace Member",
        avatarUrl: p?.avatar_url || null,
        jobTitle: p?.job_title || null,
        workspaceId: m.workspace_id,
        workspaceName: wsMap.get(String(m.workspace_id)) || "Workspace",
        role: m.role,
        status: m.status,
        joinedAt: m.joined_at,
      };
    });
    if (search) items = items.filter((u: any) => `${u.name} ${u.workspaceName} ${u.role} ${u.status}`.toLowerCase().includes(search));
    return deps.ok({ items, total: items.length }, 200, id);
  }

  // GET /api/v1/admin/roles
  if (route === "admin/roles" && request.method === "GET") {
    const [rolesRes, memRes, wsRes] = await Promise.all([
      db.from("workspace_roles").select("id,workspace_id,name,description,is_system,system_fallback,created_at").order("name"),
      db.from("workspace_memberships").select("workspace_id,role,role_id"),
      db.from("workspaces").select("id,name"),
    ]);
    const wsMap = new Map((wsRes.data || []).map((w: any) => [String(w.id), w.name]));
    const counts = new Map<string, number>();
    for (const m of memRes.data || []) {
      const k = m.role_id ? String(m.role_id) : `${m.workspace_id}:${m.role}`;
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    let items = (rolesRes.data || []).map((r: any) => ({
      ...r,
      workspaceName: wsMap.get(String(r.workspace_id)) || "Workspace",
      users: counts.get(String(r.id)) ?? counts.get(`${r.workspace_id}:${r.name}`) ?? 0,
    }));
    if (search) items = items.filter((r: any) => `${r.name} ${r.workspaceName}`.toLowerCase().includes(search));
    return deps.ok({ items, total: items.length }, 200, id);
  }

  // GET / PATCH /api/v1/admin/plans
  if (route === "admin/plans") {
    if (request.method === "PATCH") {
      const raw = await deps.body(request);
      if (!raw?.code) return deps.fail("VALIDATION_ERROR", "Plan code is required.", 400, id);
      const patch: Record<string, unknown> = {};
      if (typeof raw.name === "string" && raw.name.trim()) patch.name = raw.name.trim();
      if (typeof raw.monthlyPrice === "number") patch.monthly_price = raw.monthlyPrice;
      if (typeof raw.active === "boolean") patch.active = raw.active;
      if (raw.limits && typeof raw.limits === "object") patch.limits = raw.limits;
      const up = await db.from("subscription_plans").update(patch).eq("code", String(raw.code)).select("*").single();
      return up.error ? deps.fail("VALIDATION_ERROR", "Plan update failed.", 400, id) : deps.ok(up.data, 200, id);
    }
    const [plansRes, subRes] = await Promise.all([
      db.from("subscription_plans").select("*").order("sort_order"),
      db.from("workspace_subscriptions").select("plan_code,status"),
    ]);
    const counts = new Map<string, number>();
    for (const s of subRes.data || []) {
      if (s.status === "active") counts.set(String(s.plan_code), (counts.get(String(s.plan_code)) || 0) + 1);
    }
    const items = (plansRes.data || []).map((p: any) => ({
      ...p,
      subscribers: counts.get(String(p.code)) || 0,
    }));
    return deps.ok({ items, total: items.length }, 200, id);
  }

  // GET /api/v1/admin/analytics
  if (route === "admin/analytics" && request.method === "GET") {
    const [wsRes, projRes, boqRes, invRes] = await Promise.all([
      db.from("workspaces").select("created_at"),
      db.from("projects").select("created_at,status"),
      db.from("boqs").select("created_at"),
      db.from("invoices").select("created_at,total_amount,total_paid,status").is("archived_at", null),
    ]);
    const byMonth = new Map<string, { month: string; organizations: number; projects: number; boqs: number; revenue: number }>();
    const bump = (iso: string | null | undefined, key: "organizations" | "projects" | "boqs", add = 1) => {
      if (!iso) return;
      const month = String(iso).slice(0, 7);
      const cur = byMonth.get(month) || { month, organizations: 0, projects: 0, boqs: 0, revenue: 0 };
      cur[key] += add;
      byMonth.set(month, cur);
    };
    for (const w of wsRes.data || []) bump(w.created_at, "organizations");
    for (const p of projRes.data || []) bump(p.created_at, "projects");
    for (const b of boqRes.data || []) bump(b.created_at, "boqs");
    for (const i of invRes.data || []) {
      const month = String(i.created_at || "").slice(0, 7);
      if (!month) continue;
      const cur = byMonth.get(month) || { month, organizations: 0, projects: 0, boqs: 0, revenue: 0 };
      cur.revenue += Number(i.total_paid || 0);
      byMonth.set(month, cur);
    }
    const series = Array.from(byMonth.values()).sort((a, b) => a.month.localeCompare(b.month));
    return deps.ok(
      {
        totals: {
          organizations: (wsRes.data || []).length,
          projects: (projRes.data || []).length,
          boqs: (boqRes.data || []).length,
          invoicedVolume: (invRes.data || []).reduce((s: number, i: any) => s + Number(i.total_amount || 0), 0),
          collectedVolume: (invRes.data || []).reduce((s: number, i: any) => s + Number(i.total_paid || 0), 0),
        },
        series,
      },
      200,
      id
    );
  }

  // GET /api/v1/admin/templates
  if (route === "admin/templates" && request.method === "GET") {
    const [boqTplRes, projTplRes] = await Promise.all([
      db.from("boq_templates").select("id,name,description,use_count,created_at,updated_at,workspace_id").order("use_count", { ascending: false }).limit(200),
      db.from("project_templates").select("id,name,description,status,use_count,created_at,updated_at,workspace_id").order("use_count", { ascending: false }).limit(200),
    ]);
    let items = [
      ...(boqTplRes.data || []).map((t: any) => ({ ...t, kind: "boq_template", status: "active" })),
      ...(projTplRes.data || []).map((t: any) => ({ ...t, kind: "project_template" })),
    ];
    if (search) items = items.filter((t: any) => `${t.name} ${t.description || ""}`.toLowerCase().includes(search));
    return deps.ok({ items, total: items.length }, 200, id);
  }

  // GET / PATCH /api/v1/admin/support
  if (route === "admin/support") {
    if (request.method === "PATCH") {
      const raw = await deps.body(request);
      if (!raw?.id) return deps.fail("VALIDATION_ERROR", "Ticket id is required.", 400, id);
      const patch: Record<string, unknown> = {};
      if (["open", "in_progress", "waiting_on_user", "resolved", "closed"].includes(raw.status)) patch.status = raw.status;
      if (["low", "normal", "high", "urgent"].includes(raw.priority)) patch.priority = raw.priority;
      if (!Object.keys(patch).length) return deps.fail("VALIDATION_ERROR", "Valid status or priority required.", 400, id);
      const up = await db.from("support_tickets").update(patch).eq("id", String(raw.id)).select("*").single();
      return up.error ? deps.fail("VALIDATION_ERROR", "Ticket update failed.", 400, id) : deps.ok(up.data, 200, id);
    }
    const res = await db.from("support_tickets").select("id,workspace_id,issue_type,subject,priority,status,created_at,updated_at").order("created_at", { ascending: false }).limit(200);
    let items = res.data || [];
    if (search) items = items.filter((t: any) => `${t.subject} ${t.issue_type} ${t.status}`.toLowerCase().includes(search));
    return deps.ok({ items, total: items.length }, 200, id);
  }

  // GET / PATCH /api/v1/admin/contacts
  if (route === "admin/contacts") {
    if (request.method === "PATCH") {
      const raw = await deps.body(request);
      if (!raw?.id || !["new", "reviewed", "replied", "archived"].includes(raw.status)) {
        return deps.fail("VALIDATION_ERROR", "Valid id and status are required.", 400, id);
      }
      const up = await db.from("contact_submissions").update({ status: raw.status }).eq("id", String(raw.id)).select("*").single();
      return up.error ? deps.fail("VALIDATION_ERROR", "Submission update failed.", 400, id) : deps.ok(up.data, 200, id);
    }
    const res = await db.from("contact_submissions").select("*").order("created_at", { ascending: false }).limit(200);
    let items = res.data || [];
    if (search) items = items.filter((c: any) => `${c.name} ${c.email} ${c.company || ""} ${c.subject || ""}`.toLowerCase().includes(search));
    return deps.ok({ items, total: items.length }, 200, id);
  }

  // CRUD for admin/cms, admin/blogs, admin/offers
  if (route === "admin/cms") {
    if (request.method === "GET") {
      const res = await db.from("cms_pages").select("*").order("updated_at", { ascending: false });
      let items = res.data || [];
      if (search) items = items.filter((c: any) => `${c.title} ${c.slug} ${c.section}`.toLowerCase().includes(search));
      return deps.ok({ items, total: items.length }, 200, id);
    }
    const raw = await deps.body(request);
    if (request.method === "POST") {
      const v = adminCmsSchema.safeParse(raw);
      if (!v.success) return deps.fail("VALIDATION_ERROR", "Invalid CMS page.", 400, id);
      const ins = await db.from("cms_pages").insert({ ...v.data, updated_by: auth.user.id }).select("*").single();
      return ins.error ? deps.fail("VALIDATION_ERROR", ins.error.message, 400, id) : deps.ok(ins.data, 201, id);
    }
    if (request.method === "PATCH" && raw?.id) {
      const v = adminCmsSchema.partial().safeParse({ ...raw, id: undefined });
      if (!v.success) return deps.fail("VALIDATION_ERROR", "Invalid CMS update.", 400, id);
      const up = await db.from("cms_pages").update({ ...v.data, updated_by: auth.user.id }).eq("id", String(raw.id)).select("*").single();
      return up.error ? deps.fail("VALIDATION_ERROR", "CMS update failed.", 400, id) : deps.ok(up.data, 200, id);
    }
    if (request.method === "DELETE" && raw?.id) {
      const del = await db.from("cms_pages").delete().eq("id", String(raw.id));
      return del.error ? deps.fail("INTERNAL_ERROR", "Delete failed.", 500, id) : deps.ok({ deleted: true }, 200, id);
    }
  }

  if (route === "admin/blogs") {
    if (request.method === "GET") {
      const res = await db.from("blog_posts").select("*").order("updated_at", { ascending: false });
      let items = res.data || [];
      if (search) items = items.filter((b: any) => `${b.title} ${b.slug} ${b.category || ""}`.toLowerCase().includes(search));
      return deps.ok({ items, total: items.length }, 200, id);
    }
    const raw = await deps.body(request);
    if (request.method === "POST") {
      const v = adminBlogSchema.safeParse(raw);
      if (!v.success) return deps.fail("VALIDATION_ERROR", "Invalid blog post.", 400, id);
      const ins = await db
        .from("blog_posts")
        .insert({
          slug: v.data.slug,
          title: v.data.title,
          summary: v.data.summary ?? null,
          content: v.data.content,
          category: v.data.category ?? null,
          status: v.data.status,
          published_at: v.data.status === "published" ? new Date().toISOString() : null,
          author_id: auth.user.id,
        })
        .select("*")
        .single();
      return ins.error ? deps.fail("VALIDATION_ERROR", ins.error.message, 400, id) : deps.ok(ins.data, 201, id);
    }
    if (request.method === "PATCH" && raw?.id) {
      const v = adminBlogSchema.partial().safeParse({ ...raw, id: undefined });
      if (!v.success) return deps.fail("VALIDATION_ERROR", "Invalid blog update.", 400, id);
      const up = await db.from("blog_posts").update(v.data).eq("id", String(raw.id)).select("*").single();
      return up.error ? deps.fail("VALIDATION_ERROR", "Blog update failed.", 400, id) : deps.ok(up.data, 200, id);
    }
    if (request.method === "DELETE" && raw?.id) {
      const del = await db.from("blog_posts").delete().eq("id", String(raw.id));
      return del.error ? deps.fail("INTERNAL_ERROR", "Delete failed.", 500, id) : deps.ok({ deleted: true }, 200, id);
    }
  }

  if (route === "admin/offers") {
    if (request.method === "GET") {
      const res = await db.from("promotional_offers").select("*").order("updated_at", { ascending: false });
      let items = res.data || [];
      if (search) items = items.filter((o: any) => `${o.code} ${o.title} ${o.status}`.toLowerCase().includes(search));
      return deps.ok({ items, total: items.length }, 200, id);
    }
    const raw = await deps.body(request);
    if (request.method === "POST") {
      const v = adminOfferSchema.safeParse(raw);
      if (!v.success) return deps.fail("VALIDATION_ERROR", "Invalid offer payload.", 400, id);
      const ins = await db
        .from("promotional_offers")
        .insert({
          code: v.data.code.toUpperCase(),
          title: v.data.title,
          discount_type: v.data.discountType,
          discount_value: v.data.discountValue,
          valid_from: v.data.validFrom ?? null,
          valid_until: v.data.validUntil ?? null,
          status: v.data.status,
        })
        .select("*")
        .single();
      return ins.error ? deps.fail("VALIDATION_ERROR", ins.error.message, 400, id) : deps.ok(ins.data, 201, id);
    }
    if (request.method === "PATCH" && raw?.id) {
      const v = adminOfferSchema.partial().safeParse({ ...raw, id: undefined });
      if (!v.success) return deps.fail("VALIDATION_ERROR", "Invalid offer update.", 400, id);
      const up = await db
        .from("promotional_offers")
        .update({
          ...(v.data.code !== undefined ? { code: v.data.code.toUpperCase() } : {}),
          ...(v.data.title !== undefined ? { title: v.data.title } : {}),
          ...(v.data.discountType !== undefined ? { discount_type: v.data.discountType } : {}),
          ...(v.data.discountValue !== undefined ? { discount_value: v.data.discountValue } : {}),
          ...(v.data.status !== undefined ? { status: v.data.status } : {}),
        })
        .eq("id", String(raw.id))
        .select("*")
        .single();
      return up.error ? deps.fail("VALIDATION_ERROR", "Offer update failed.", 400, id) : deps.ok(up.data, 200, id);
    }
    if (request.method === "DELETE" && raw?.id) {
      const del = await db.from("promotional_offers").delete().eq("id", String(raw.id));
      return del.error ? deps.fail("INTERNAL_ERROR", "Delete failed.", 500, id) : deps.ok({ deleted: true }, 200, id);
    }
  }

  return null;
}
