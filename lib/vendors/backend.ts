import { createHash, createHmac, randomInt, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import {
  CATEGORIES,
  PLACES,
  POPULAR_CITIES,
  getPlace,
  type BusinessType,
  type ListingStatus,
  type RadiusOption,
  type Vendor,
  type VendorContact,
} from "./data";
import { EMPTY_ADVANCED, categoryCounts, searchVendors, type QuickFilter, type SortKey } from "./search";
import { contactPlanFromBilling, contactUsage } from "./credits";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { fail, ok } from "@/lib/api/response";

type Access = {
  workspaceId: string;
  userId: string;
  role: string;
  email: string | null;
  phone: string | null;
};

const listInput = z
  .object({
    name: z.string().trim().min(1).max(160),
    projectId: z.string().max(120).nullable().optional(),
    projectName: z.string().max(200).nullable().optional(),
    location: z.string().max(120).default(""),
    categories: z.array(z.string().max(80)).max(30).default([]),
    notes: z.string().max(5000).default(""),
  })
  .strict();

const noteInput = z.object({ note: z.string().max(5000) }).strict();
const itemInput = z.object({ category: z.string().max(80).default("services") }).strict();
const listPatchInput = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    notes: z.string().max(5000).optional(),
    shared: z.boolean().optional(),
    location: z.string().max(120).optional(),
    categories: z.array(z.string().max(80)).max(30).optional(),
  })
  .strict();
const otpInput = z.object({ method: z.enum(["email", "sms"]) }).strict();
const verifyInput = z.object({ code: z.string().regex(/^\d{6}$/) }).strict();
const reportInput = z
  .object({
    reason: z.string().trim().min(2).max(200),
    details: z.string().trim().max(2000).optional().default(""),
  })
  .strict();

const OTP_MAX_CHALLENGES_PER_HOUR = 10;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hashOtpCode(workspaceId: string, vendorId: string, code: string): string {
  const secret = process.env.AUTH_OTP_SECRET?.trim() || "";
  if (secret) {
    return createHmac("sha256", secret).update(`${workspaceId}:${vendorId}:${code}`).digest("hex");
  }
  return createHash("sha256").update(`${workspaceId}:${vendorId}:${code}`).digest("hex");
}

function hashesEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

function maskEmail(email: string | null): string {
  if (!email) return "";
  const [local, domain] = email.split("@");
  if (!local || !domain) return "••••••";
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}•••••@${domain}`;
}

function maskPhone(phone: string | null): string {
  if (!phone) return "";
  const cleaned = phone.trim();
  const tail = cleaned.slice(-4);
  return `+•• ••••••${tail}`;
}

async function sendVendorOtpEmail(email: string, code: string, vendorName: string) {
  const user = process.env.GMAIL_SMTP_USER?.trim();
  const pass = process.env.GMAIL_SMTP_APP_PASSWORD?.trim();
  if (!user || !pass) {
    throw new Error("SMTP credentials are not configured.");
  }
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
  await transporter.sendMail({
    from: `"BOQ Design Arena" <${user}>`,
    to: email,
    subject: `${code} is your Vendor Contact verification code`,
    text: `Use verification code ${code} to unlock contact information for ${vendorName}. This code expires in 5 minutes.`,
    html: `<h2>Vendor Contact Verification</h2><p>Use this one-time code to unlock contact details for <strong>${vendorName.replace(/</g, "&lt;")}</strong>:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px">${code}</p><p>This code expires in 5 minutes.</p>`,
  });
}

function mapVendorRow(r: Record<string, any>): Vendor {
  return {
    id: String(r.id),
    name: String(r.name || "Vendor"),
    initials: String(r.initials || "V"),
    description: String(r.description || ""),
    categories: Array.isArray(r.categories) ? r.categories.map(String) : [],
    materials: Array.isArray(r.materials) ? r.materials.map(String) : [],
    brands: Array.isArray(r.brands) ? r.brands.map(String) : [],
    businessTypes: (Array.isArray(r.business_types) ? r.business_types : []) as BusinessType[],
    years: Number(r.years ?? 0),
    rating: r.rating === null || r.rating === undefined ? null : Number(r.rating),
    reviewCount: Number(r.review_count ?? 0),
    area: String(r.area || ""),
    city: String(r.city || ""),
    state: String(r.state || ""),
    pincode: String(r.pincode || ""),
    lat: r.lat === null || r.lat === undefined ? null : Number(r.lat),
    lng: r.lng === null || r.lng === undefined ? null : Number(r.lng),
    status: String(r.status || "verified") as ListingStatus,
    verifiedOn: r.verified_on ? String(r.verified_on) : null,
    certification: (r.certification as { approvedOn: string; reviewDue: string } | null) ?? null,
    hours: (r.hours as { open: string; close: string; days: string }) || {
      open: "09:30",
      close: "19:00",
      days: "Mon–Sat",
    },
    hasCatalogue: Boolean(r.has_catalogue),
    hasPortfolio: Boolean(r.has_portfolio),
    delivery: (r.delivery as { local: boolean; outstation: boolean }) || {
      local: true,
      outstation: false,
    },
    installation: Boolean(r.installation),
    serviceAreas: Array.isArray(r.service_areas) ? r.service_areas.map(String) : [],
    installationAreas: Array.isArray(r.installation_areas) ? r.installation_areas.map(String) : [],
    minOrder: r.min_order ? String(r.min_order) : null,
    languages: Array.isArray(r.languages) ? r.languages.map(String) : [],
    portfolio: Array.isArray(r.portfolio) ? r.portfolio : [],
    reviews: [],
    updatedAt: String(r.updated_on || r.updated_at || new Date().toISOString().slice(0, 10)),
  };
}

function publicVendor(v: Vendor): Vendor {
  const { reviews: _reviews, ...safe } = v;
  return { ...safe, reviews: [] };
}

function parseJson(value: string | null, fallback: unknown) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function missingTable(error: { code?: string; message?: string } | null | undefined) {
  return Boolean(error && (error.code === "42P01" || error.code === "PGRST205"));
}

async function access(supabase: SupabaseClient, id: string, write: boolean) {
  const auth = await supabase.auth.getUser();
  if (auth.error || !auth.data.user) {
    return { response: fail("UNAUTHENTICATED", "Authentication required.", 401, id) };
  }
  const ctx = await supabase.rpc("get_current_context");
  const data = ctx.data as { workspace?: { id?: string }; membership?: { role?: string } } | null;
  const workspaceId = data?.workspace?.id;
  const role = data?.membership?.role ?? "";
  if (ctx.error || !workspaceId) {
    return { response: fail("FORBIDDEN", "Active workspace membership required.", 403, id) };
  }
  if (write && role === "viewer") {
    return { response: fail("FORBIDDEN", "Your workspace role cannot perform this action.", 403, id) };
  }
  const user = auth.data.user;
  const phone =
    user.phone ||
    (typeof user.user_metadata?.phone === "string" ? user.user_metadata.phone : null);
  return {
    access: {
      workspaceId,
      userId: user.id,
      role,
      email: user.email ?? null,
      phone,
    } satisfies Access,
  };
}

async function loadCatalogue(supabase: SupabaseClient): Promise<Vendor[]> {
  const res = await supabase
    .from("marketplace_vendors")
    .select("*")
    .in("status", ["verified", "certified"])
    .order("name", { ascending: true });
  if (res.error) throw res.error;
  return (res.data ?? []).map((row) => mapVendorRow(row as Record<string, any>));
}

async function loadVendorsByIds(ids: string[]): Promise<Map<string, Vendor>> {
  const map = new Map<string, Vendor>();
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (!unique.length) return map;
  const admin = createSupabaseAdminClient();
  const res = await admin.from("marketplace_vendors").select("*").in("id", unique);
  if (res.error) throw res.error;
  for (const row of res.data ?? []) {
    const mapped = mapVendorRow(row as Record<string, any>);
    map.set(mapped.id, mapped);
  }
  return map;
}

async function findVendorById(
  supabase: SupabaseClient,
  vendorId: string,
  requireDiscoverable = true
): Promise<Vendor | null> {
  let query = supabase.from("marketplace_vendors").select("*").eq("id", vendorId);
  if (requireDiscoverable) {
    query = query.in("status", ["verified", "certified"]);
  }
  const res = await query.maybeSingle();
  if (res.error) throw res.error;
  return res.data ? mapVendorRow(res.data as Record<string, any>) : null;
}

async function lookupDbVendorContact(vendorId: string): Promise<VendorContact | null> {
  const admin = createSupabaseAdminClient();
  const res = await admin
    .from("marketplace_vendor_contacts")
    .select("phone,email,address")
    .eq("vendor_id", vendorId)
    .maybeSingle();
  if (res.error || !res.data) return null;
  return {
    phone: String(res.data.phone),
    email: String(res.data.email),
    address: String(res.data.address),
  };
}

async function lookupContactsForVendors(
  vendorIds: string[]
): Promise<Record<string, VendorContact>> {
  const out: Record<string, VendorContact> = {};
  const unique = Array.from(new Set(vendorIds.filter(Boolean)));
  if (!unique.length) return out;
  const admin = createSupabaseAdminClient();
  const res = await admin
    .from("marketplace_vendor_contacts")
    .select("vendor_id,phone,email,address")
    .in("vendor_id", unique);
  if (res.error) return out;
  for (const row of res.data ?? []) {
    out[String(row.vendor_id)] = {
      phone: String(row.phone),
      email: String(row.email),
      address: String(row.address),
    };
  }
  return out;
}

async function computeWorkspaceContactPlan(supabase: SupabaseClient, workspaceId: string) {
  const subRes = await supabase
    .from("workspace_subscriptions")
    .select("status,plan_code,subscription_plans(code,name,limits)")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const row = subRes.data as Record<string, any> | null;
  if (!row) return contactPlanFromBilling(null);
  const planObj = Array.isArray(row.subscription_plans)
    ? row.subscription_plans[0]
    : row.subscription_plans;
  return contactPlanFromBilling({
    subscription: {
      status: row.status,
      planCode: row.plan_code,
      planName: planObj?.name,
      limits: planObj?.limits,
    },
  });
}

async function loadUserNames(supabase: SupabaseClient, userIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const unique = Array.from(new Set(userIds.filter(Boolean)));
  if (!unique.length) return map;
  const res = await supabase
    .from("user_profiles")
    .select("user_id,display_name")
    .in("user_id", unique);
  for (const row of res.data ?? []) {
    if (row.user_id && row.display_name) {
      map.set(String(row.user_id), String(row.display_name));
    }
  }
  return map;
}

function queryResults(request: NextRequest, catalogue: Vendor[]) {
  const q = request.nextUrl.searchParams;
  const placeParam = q.get("place");
  const place = placeParam ? getPlace(placeParam) ?? null : null;
  const latRaw = q.get("lat");
  const lngRaw = q.get("lng");
  const customCenter =
    latRaw !== null && lngRaw !== null && Number.isFinite(Number(latRaw)) && Number.isFinite(Number(lngRaw))
      ? { lat: Number(latRaw), lng: Number(lngRaw) }
      : null;
  const radiusRaw = q.get("radius") || "25";
  const radius: RadiusOption = ["city", "state"].includes(radiusRaw)
    ? (radiusRaw as RadiusOption)
    : (Math.max(5, Math.min(100, Number(radiusRaw) || 25)) as RadiusOption);
  const quick = parseJson(q.get("quick"), q.getAll("quick")) as QuickFilter[];
  const advanced = { ...EMPTY_ADVANCED, ...(parseJson(q.get("advanced"), {}) as Record<string, unknown>) };
  return searchVendors(
    {
      query: q.get("q") || "",
      place,
      center: customCenter,
      radius,
      quick,
      advanced,
      sort: (q.get("sort") || "relevance") as SortKey,
    },
    catalogue
  );
}

async function loadSavedRows(supabase: SupabaseClient, a: Access) {
  const r = await supabase
    .from("vendor_saved")
    .select("vendor_id,saved_at")
    .eq("workspace_id", a.workspaceId)
    .order("saved_at", { ascending: false });
  if (r.error && !missingTable(r.error)) throw r.error;
  const rows = r.data ?? [];
  const vendorMap = await loadVendorsByIds(rows.map((x: any) => String(x.vendor_id)));
  return rows
    .map((x: any) => {
      const v = vendorMap.get(String(x.vendor_id));
      return {
        vendorId: String(x.vendor_id),
        savedAt: String(x.saved_at),
        vendor: v ? publicVendor(v) : null,
      };
    });
}

export async function handleVendorApi(
  request: NextRequest,
  supabase: SupabaseClient,
  id: string,
  path: string[]
) {
  const route = path.join("/");
  const isWrite = request.method !== "GET";
  const scoped = await access(supabase, id, isWrite);
  if ("response" in scoped) return scoped.response;
  const a = scoped.access;

  try {
    if (route === "vendors/meta" && request.method === "GET") {
      const catalogue = await loadCatalogue(supabase);
      return ok(
        {
          categories: CATEGORIES,
          categoryCounts: categoryCounts(catalogue),
          places: PLACES,
          popularCities: POPULAR_CITIES,
        },
        200,
        id
      );
    }

    if (route === "vendors/state" && request.method === "GET") {
      const [
        savedRes,
        recentRes,
        disclosuresRes,
        notesRes,
        listsRes,
        plan,
      ] = await Promise.all([
        supabase
          .from("vendor_saved")
          .select("vendor_id,saved_at")
          .eq("workspace_id", a.workspaceId)
          .order("saved_at", { ascending: false }),
        supabase
          .from("vendor_recent_views")
          .select("vendor_id,viewed_at")
          .eq("workspace_id", a.workspaceId)
          .order("viewed_at", { ascending: false })
          .limit(20),
        supabase
          .from("vendor_contact_disclosures")
          .select("id,vendor_id,requested_by,method,status,created_at,verified_at")
          .eq("workspace_id", a.workspaceId)
          .order("created_at", { ascending: false }),
        supabase
          .from("vendor_notes")
          .select("vendor_id,note")
          .eq("workspace_id", a.workspaceId),
        supabase
          .from("vendor_sourcing_lists")
          .select("*,vendor_sourcing_list_items(*)")
          .eq("workspace_id", a.workspaceId)
          .order("updated_at", { ascending: false }),
        computeWorkspaceContactPlan(supabase, a.workspaceId),
      ]);

      for (const res of [savedRes, recentRes, disclosuresRes, notesRes, listsRes]) {
        if (res.error && !missingTable(res.error)) throw res.error;
      }

      const savedRows = savedRes.data ?? [];
      const recentRows = recentRes.data ?? [];
      const disclosureRows = disclosuresRes.data ?? [];
      const noteRows = notesRes.data ?? [];
      const listRows = listsRes.data ?? [];

      const vendorIdsNeeded: string[] = [];
      const userIdsNeeded: string[] = [];
      for (const s of savedRows) vendorIdsNeeded.push(String(s.vendor_id));
      for (const r of recentRows) vendorIdsNeeded.push(String(r.vendor_id));
      for (const d of disclosureRows) {
        vendorIdsNeeded.push(String(d.vendor_id));
        if (d.requested_by) userIdsNeeded.push(String(d.requested_by));
      }
      for (const l of listRows) {
        if (l.created_by) userIdsNeeded.push(String(l.created_by));
        for (const item of l.vendor_sourcing_list_items ?? []) {
          vendorIdsNeeded.push(String(item.vendor_id));
          if (item.added_by) userIdsNeeded.push(String(item.added_by));
        }
      }

      const unlockedVendorIds = Array.from(
        new Set(
          disclosureRows
            .filter((d: any) => d.status === "success")
            .map((d: any) => String(d.vendor_id))
        )
      );

      const [vendorMap, userNames, unlockedContacts] = await Promise.all([
        loadVendorsByIds(vendorIdsNeeded),
        loadUserNames(supabase, userIdsNeeded),
        lookupContactsForVendors(unlockedVendorIds),
      ]);

      const vendorsById: Record<string, Vendor> = {};
      for (const [vid, v] of vendorMap.entries()) {
        vendorsById[vid] = publicVendor(v);
      }

      const disclosures = disclosureRows.map((d: any) => ({
        id: String(d.id),
        vendorId: String(d.vendor_id),
        requestedBy: userNames.get(String(d.requested_by)) || "Team member",
        method: d.method as "email" | "sms",
        at: String(d.created_at),
        status: (d.status === "success" ? "success" : d.status === "failed" ? "failed" : "pending") as
          | "pending"
          | "success"
          | "failed",
      }));

      const usage = contactUsage(
        disclosures
          .filter((d) => d.status === "success")
          .map((d) => ({ vendorId: d.vendorId, at: d.at, status: "success" as const })),
        plan
      );

      const notes: Record<string, string> = {};
      for (const n of noteRows) notes[String(n.vendor_id)] = String(n.note ?? "");

      const lists = listRows.map((l: any) => ({
        id: String(l.id),
        name: String(l.name),
        projectId: l.project_id ? String(l.project_id) : null,
        projectName: l.project_name ? String(l.project_name) : null,
        location: String(l.location || ""),
        categories: Array.isArray(l.categories) ? l.categories.map(String) : [],
        notes: String(l.notes || ""),
        shared: Boolean(l.shared),
        createdBy: userNames.get(String(l.created_by)) || "Team member",
        updatedAt: String(l.updated_at),
        items: (l.vendor_sourcing_list_items ?? []).map((i: any) => ({
          vendorId: String(i.vendor_id),
          category: String(i.category || "services"),
          shortlisted: Boolean(i.shortlisted),
          addedBy: userNames.get(String(i.added_by)) || "Team member",
          addedAt: String(i.added_at),
        })),
      }));

      return ok(
        {
          saved: savedRows.map((s: any) => ({
            vendorId: String(s.vendor_id),
            savedAt: String(s.saved_at),
          })),
          recent: recentRows.map((r: any) => ({
            vendorId: String(r.vendor_id),
            at: String(r.viewed_at),
          })),
          disclosures: disclosures.filter((d) => d.status !== "pending"),
          unlocked: unlockedVendorIds,
          unlockedContacts,
          lists,
          notes,
          vendorsById,
          usage,
          plan,
          currentUserMask: {
            email: maskEmail(a.email),
            phone: maskPhone(a.phone),
            hasPhone: Boolean(a.phone),
          },
        },
        200,
        id
      );
    }

    if (route === "vendors" && request.method === "GET") {
      const catalogue = await loadCatalogue(supabase);
      const result = queryResults(request, catalogue);
      const hits = [...result.exact, ...result.related].map((h) => ({
        ...publicVendor(h.vendor),
        distanceKm: h.distanceKm,
        match: h.match,
        score: h.score,
        certified: h.certified,
        verified: h.verified,
      }));
      return ok(
        {
          exact: hits.filter((h) => h.match === "exact"),
          related: hits.filter((h) => h.match === "related"),
          outsideRadius: result.outsideRadius,
          nearbyCities: result.nearbyCities,
          certifiedOnly: result.certifiedOnly,
        },
        200,
        id
      );
    }

    const reportMatch = route.match(/^vendors\/([^/]+)\/report$/);
    if (reportMatch && request.method === "POST") {
      const vendorId = decodeURIComponent(reportMatch[1]);
      const v = await findVendorById(supabase, vendorId, false);
      if (!v) return fail("NOT_FOUND", "Vendor was not found.", 404, id);
      const parsed = reportInput.safeParse(await request.json().catch(() => ({})));
      if (!parsed.success) {
        return fail("VALIDATION_ERROR", "Select a valid report reason.", 400, id);
      }
      const ticketRes = await supabase
        .from("support_tickets")
        .insert({
          workspace_id: a.workspaceId,
          ticket_number: `VREP-${Date.now().toString().slice(-6)}`,
          issue_type: "vendor_report",
          subject: `Vendor Report: ${v.name} (${v.id}) — ${parsed.data.reason}`,
          description: parsed.data.details || parsed.data.reason,
          priority: "normal",
          status: "open",
          created_by: a.userId,
        })
        .select("id,ticket_number,status,created_at")
        .single();
      if (ticketRes.error) {
        return fail("INTERNAL_ERROR", "Could not submit vendor report.", 500, id);
      }
      return ok({ reported: true, ticketId: ticketRes.data.id }, 201, id);
    }

    const profile = route.match(/^vendors\/([^/]+)$/)?.[1];
    if (profile && request.method === "GET") {
      const v = await findVendorById(supabase, decodeURIComponent(profile), true);
      if (!v) return fail("NOT_FOUND", "Vendor was not found.", 404, id);
      await supabase
        .from("vendor_recent_views")
        .upsert(
          {
            workspace_id: a.workspaceId,
            vendor_id: v.id,
            viewed_by: a.userId,
            viewed_at: new Date().toISOString(),
          },
          { onConflict: "workspace_id,vendor_id" }
        );
      return ok(publicVendor(v), 200, id);
    }

    if (route === "saved-vendors" && request.method === "GET") {
      return ok({ items: await loadSavedRows(supabase, a) }, 200, id);
    }

    const saved = route.match(/^saved-vendors\/([^/]+)$/)?.[1];
    if (saved && ["PUT", "DELETE"].includes(request.method)) {
      const vendorId = decodeURIComponent(saved);
      if (request.method === "DELETE") {
        const r = await supabase
          .from("vendor_saved")
          .delete()
          .eq("workspace_id", a.workspaceId)
          .eq("vendor_id", vendorId);
        if (r.error && !missingTable(r.error)) throw r.error;
        return ok({ saved: false }, 200, id);
      }
      const v = await findVendorById(supabase, vendorId, true);
      if (!v) return fail("NOT_FOUND", "Vendor was not found.", 404, id);
      const r = await supabase
        .from("vendor_saved")
        .upsert(
          { workspace_id: a.workspaceId, vendor_id: vendorId, saved_by: a.userId },
          { onConflict: "workspace_id,vendor_id" }
        )
        .select()
        .single();
      if (r.error && !missingTable(r.error)) throw r.error;
      return ok(
        {
          saved: true,
          vendorId,
          savedAt: r.data?.saved_at ?? new Date().toISOString(),
          vendor: publicVendor(v),
        },
        200,
        id
      );
    }

    if (route === "recent-vendors" && request.method === "GET") {
      const r = await supabase
        .from("vendor_recent_views")
        .select("vendor_id,viewed_at")
        .eq("workspace_id", a.workspaceId)
        .order("viewed_at", { ascending: false })
        .limit(20);
      if (r.error && !missingTable(r.error)) throw r.error;
      const rows = r.data ?? [];
      const vendorMap = await loadVendorsByIds(rows.map((x: any) => String(x.vendor_id)));
      const items = rows
        .map((x: any) => {
          const v = vendorMap.get(String(x.vendor_id));
          if (!v || !["verified", "certified"].includes(v.status)) return null;
          return { ...publicVendor(v), viewedAt: x.viewed_at };
        })
        .filter(Boolean);
      return ok({ items }, 200, id);
    }

    if (route === "contact-disclosures" && request.method === "GET") {
      const r = await supabase
        .from("vendor_contact_disclosures")
        .select("id,vendor_id,requested_by,method,status,created_at,verified_at")
        .eq("workspace_id", a.workspaceId)
        .order("created_at", { ascending: false });
      if (r.error && !missingTable(r.error)) throw r.error;
      const rows = r.data ?? [];
      const [vendorMap, userNames] = await Promise.all([
        loadVendorsByIds(rows.map((x: any) => String(x.vendor_id))),
        loadUserNames(supabase, rows.map((x: any) => String(x.requested_by || ""))),
      ]);
      return ok(
        {
          items: rows.map((x: any) => {
            const v = vendorMap.get(String(x.vendor_id));
            return {
              ...x,
              requestedBy: userNames.get(String(x.requested_by)) || "Team member",
              vendor: v ? publicVendor(v) : null,
            };
          }),
        },
        200,
        id
      );
    }

    const disclosure = route.match(/^vendors\/([^/]+)\/contact-disclosures$/)?.[1];
    if (disclosure && request.method === "POST") {
      const vendorId = decodeURIComponent(disclosure);
      const v = await findVendorById(supabase, vendorId, true);
      if (!v) return fail("NOT_FOUND", "Vendor contact is unavailable.", 404, id);

      const parsed = otpInput.safeParse(await request.json().catch(() => ({})));
      if (!parsed.success) {
        return fail("VALIDATION_ERROR", "A valid OTP method is required.", 400, id);
      }

      const existing = await supabase
        .from("vendor_contact_disclosures")
        .select("id")
        .eq("workspace_id", a.workspaceId)
        .eq("vendor_id", vendorId)
        .eq("status", "success")
        .maybeSingle();
      if (existing.data) {
        const contact = await lookupDbVendorContact(vendorId);
        if (!contact) return fail("NOT_FOUND", "Vendor contact details are unavailable.", 404, id);
        return ok({ unlocked: true, contact }, 200, id);
      }

      // Check contact unlock quota on plan
      const [plan, disclosuresRes] = await Promise.all([
        computeWorkspaceContactPlan(supabase, a.workspaceId),
        supabase
          .from("vendor_contact_disclosures")
          .select("vendor_id,status,created_at")
          .eq("workspace_id", a.workspaceId)
          .eq("status", "success"),
      ]);
      const usage = contactUsage(
        (disclosuresRes.data ?? []).map((d: any) => ({
          vendorId: String(d.vendor_id),
          at: String(d.created_at),
          status: "success" as const,
        })),
        plan
      );
      if (usage.remaining <= 0) {
        return fail(
          "QUOTA_EXCEEDED",
          usage.tier === "free"
            ? `You've used all ${usage.limit} free contacts. Buy credits or upgrade your plan to unlock more vendors.`
            : `You've used all ${usage.limit} contacts included this month. Upgrade your plan to unlock more vendors.`,
          402,
          id
        );
      }

      // Check hourly OTP rate limit
      const oneHourAgo = new Date(Date.now() - 3_600_000).toISOString();
      const recentChallenges = await supabase
        .from("vendor_contact_challenges")
        .select("id", { count: "exact", head: true })
        .eq("workspace_id", a.workspaceId)
        .gte("created_at", oneHourAgo);
      if ((recentChallenges.count ?? 0) >= OTP_MAX_CHALLENGES_PER_HOUR) {
        return fail(
          "RATE_LIMITED",
          "Too many verification requests in the last hour. Please try again later.",
          429,
          id
        );
      }

      if (parsed.data.method === "sms") {
        if (!a.phone) {
          return fail(
            "VALIDATION_ERROR",
            "No phone number is verified on your account. Please select Email Verification.",
            400,
            id
          );
        }
        return fail(
          "SERVICE_UNAVAILABLE",
          "SMS OTP delivery is not configured yet. Please select Email Verification.",
          503,
          id
        );
      }

      if (!a.email) {
        return fail(
          "VALIDATION_ERROR",
          "Your account does not have an email address for OTP delivery.",
          400,
          id
        );
      }

      const code = String(randomInt(100000, 1000000));
      try {
        await sendVendorOtpEmail(a.email, code, v.name);
      } catch {
        return fail(
          "SERVICE_UNAVAILABLE",
          "OTP email delivery is currently unavailable. Please contact support or configure Gmail SMTP.",
          503,
          id
        );
      }

      const r = await supabase
        .from("vendor_contact_challenges")
        .insert({
          workspace_id: a.workspaceId,
          vendor_id: vendorId,
          requested_by: a.userId,
          method: parsed.data.method,
          code_hash: hashOtpCode(a.workspaceId, vendorId, code),
          expires_at: new Date(Date.now() + 300_000).toISOString(),
          resend_at: new Date(Date.now() + 30_000).toISOString(),
        })
        .select("id,method,expires_at,resend_at,attempts_left")
        .single();
      if (r.error) throw r.error;

      await supabase.from("vendor_contact_disclosures").insert({
        workspace_id: a.workspaceId,
        vendor_id: vendorId,
        method: parsed.data.method,
        status: "pending",
        requested_by: a.userId,
      });

      return ok(
        {
          challengeId: r.data.id,
          method: r.data.method,
          destination: maskEmail(a.email),
          expiresAt: r.data.expires_at,
          resendAt: r.data.resend_at,
          attemptsLeft: r.data.attempts_left,
        },
        201,
        id
      );
    }

    const resend = route.match(/^contact-disclosures\/([^/]+)\/resend$/)?.[1];
    if (resend && request.method === "POST") {
      const challengeId = decodeURIComponent(resend);
      const c = await supabase
        .from("vendor_contact_challenges")
        .select("*")
        .eq("workspace_id", a.workspaceId)
        .eq("id", challengeId)
        .maybeSingle();
      if (!c.data || c.data.used_at) {
        return fail("VALIDATION_ERROR", "This verification challenge is no longer active.", 400, id);
      }
      if (new Date(c.data.resend_at).getTime() > Date.now()) {
        return fail("RATE_LIMITED", "Please wait before requesting another code.", 429, id);
      }
      if (!a.email || c.data.method !== "email") {
        return fail("SERVICE_UNAVAILABLE", "Email OTP delivery is required to resend codes.", 503, id);
      }
      const v = await findVendorById(supabase, String(c.data.vendor_id), true);
      if (!v) return fail("NOT_FOUND", "Vendor contact is unavailable.", 404, id);

      const code = String(randomInt(100000, 1000000));
      try {
        await sendVendorOtpEmail(a.email, code, v.name);
      } catch {
        return fail("SERVICE_UNAVAILABLE", "OTP email delivery is currently unavailable.", 503, id);
      }

      const nextExpires = new Date(Date.now() + 300_000).toISOString();
      const nextResend = new Date(Date.now() + 30_000).toISOString();
      const upd = await supabase
        .from("vendor_contact_challenges")
        .update({
          code_hash: hashOtpCode(a.workspaceId, String(c.data.vendor_id), code),
          expires_at: nextExpires,
          resend_at: nextResend,
          attempts_left: 5,
        })
        .eq("workspace_id", a.workspaceId)
        .eq("id", challengeId)
        .select("id,method,expires_at,resend_at,attempts_left")
        .single();
      if (upd.error) throw upd.error;

      return ok(
        {
          challengeId: upd.data.id,
          method: upd.data.method,
          destination: maskEmail(a.email),
          expiresAt: upd.data.expires_at,
          resendAt: upd.data.resend_at,
          attemptsLeft: upd.data.attempts_left,
        },
        200,
        id
      );
    }

    const verify = route.match(/^contact-disclosures\/([^/]+)\/verify$/)?.[1];
    if (verify && request.method === "POST") {
      const challengeId = decodeURIComponent(verify);
      const parsed = verifyInput.safeParse(await request.json().catch(() => ({})));
      if (!parsed.success) {
        return fail("VALIDATION_ERROR", "A six digit verification code is required.", 400, id);
      }
      const c = await supabase
        .from("vendor_contact_challenges")
        .select("*")
        .eq("workspace_id", a.workspaceId)
        .eq("id", challengeId)
        .maybeSingle();
      if (!c.data || c.data.used_at || new Date(c.data.expires_at).getTime() < Date.now()) {
        return fail("VALIDATION_ERROR", "This code has expired. Request a new one.", 400, id);
      }
      if (c.data.attempts_left <= 0) {
        return fail("RATE_LIMITED", "Too many incorrect attempts. Request a new code.", 429, id);
      }
      const expectedHash = hashOtpCode(a.workspaceId, String(c.data.vendor_id), parsed.data.code);
      if (!hashesEqual(expectedHash, String(c.data.code_hash))) {
        const nextAttempts = Math.max(0, Number(c.data.attempts_left) - 1);
        await supabase
          .from("vendor_contact_challenges")
          .update({ attempts_left: nextAttempts })
          .eq("id", challengeId);
        if (nextAttempts <= 0) {
          await supabase
            .from("vendor_contact_disclosures")
            .update({ status: "failed" })
            .eq("workspace_id", a.workspaceId)
            .eq("vendor_id", c.data.vendor_id)
            .eq("status", "pending");
          return fail("RATE_LIMITED", "Too many incorrect attempts. Request a new code.", 429, id);
        }
        return fail(
          "UNAUTHENTICATED",
          `Incorrect code. ${nextAttempts} attempt${nextAttempts === 1 ? "" : "s"} left.`,
          401,
          id
        );
      }

      const contact = await lookupDbVendorContact(String(c.data.vendor_id));
      if (!contact) return fail("NOT_FOUND", "Vendor contact is unavailable.", 404, id);

      await supabase
        .from("vendor_contact_challenges")
        .update({ used_at: new Date().toISOString() })
        .eq("id", challengeId);
      await supabase
        .from("vendor_contact_disclosures")
        .update({ status: "success", verified_at: new Date().toISOString() })
        .eq("workspace_id", a.workspaceId)
        .eq("vendor_id", c.data.vendor_id)
        .eq("status", "pending");

      return ok({ verified: true, contact }, 200, id);
    }

    const note = route.match(/^vendors\/([^/]+)\/notes$/)?.[1];
    if (note && request.method === "GET") {
      const vendorId = decodeURIComponent(note);
      const r = await supabase
        .from("vendor_notes")
        .select("vendor_id,note,updated_at,updated_by")
        .eq("workspace_id", a.workspaceId)
        .eq("vendor_id", vendorId)
        .maybeSingle();
      if (r.error && !missingTable(r.error)) throw r.error;
      return ok(r.data ?? { vendor_id: vendorId, note: "" }, 200, id);
    }
    if (note && ["PUT", "PATCH"].includes(request.method)) {
      const vendorId = decodeURIComponent(note);
      const parsed = noteInput.safeParse(await request.json().catch(() => ({})));
      if (!parsed.success) return fail("VALIDATION_ERROR", "A valid note is required.", 400, id);
      const r = await supabase
        .from("vendor_notes")
        .upsert(
          {
            workspace_id: a.workspaceId,
            vendor_id: vendorId,
            note: parsed.data.note,
            updated_by: a.userId,
          },
          { onConflict: "workspace_id,vendor_id" }
        )
        .select()
        .single();
      if (r.error) throw r.error;
      return ok(r.data, 200, id);
    }

    if (route === "sourcing-lists" && request.method === "GET") {
      const r = await supabase
        .from("vendor_sourcing_lists")
        .select("*,vendor_sourcing_list_items(*)")
        .eq("workspace_id", a.workspaceId)
        .order("updated_at", { ascending: false });
      if (r.error && !missingTable(r.error)) throw r.error;
      return ok({ items: r.data ?? [] }, 200, id);
    }
    if (route === "sourcing-lists" && request.method === "POST") {
      const parsed = listInput.safeParse(await request.json().catch(() => ({})));
      if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid sourcing list.", 400, id);
      const d = parsed.data;
      const projectUuid = d.projectId && UUID_REGEX.test(d.projectId) ? d.projectId : null;
      const r = await supabase
        .from("vendor_sourcing_lists")
        .insert({
          workspace_id: a.workspaceId,
          created_by: a.userId,
          name: d.name,
          project_id: projectUuid,
          project_name: d.projectName ?? null,
          location: d.location,
          categories: d.categories,
          notes: d.notes,
        })
        .select("*")
        .single();
      if (r.error) throw r.error;
      return ok(r.data, 201, id);
    }

    const listDetail = route.match(/^sourcing-lists\/([^/]+)$/)?.[1];
    if (listDetail && request.method === "GET") {
      const r = await supabase
        .from("vendor_sourcing_lists")
        .select("*,vendor_sourcing_list_items(*)")
        .eq("workspace_id", a.workspaceId)
        .eq("id", listDetail)
        .maybeSingle();
      if (r.error && !missingTable(r.error)) throw r.error;
      return r.data ? ok(r.data, 200, id) : fail("NOT_FOUND", "Sourcing list was not found.", 404, id);
    }

    const listItem = route.match(/^sourcing-lists\/([^/]+)\/items\/([^/]+)$/);
    if (listItem && ["POST", "PATCH", "DELETE"].includes(request.method)) {
      const [, listId, rawVendorId] = listItem;
      const vendorId = decodeURIComponent(rawVendorId);
      const v = await findVendorById(supabase, vendorId, true);
      if (!v) return fail("NOT_FOUND", "Vendor was not found.", 404, id);
      if (request.method === "DELETE") {
        const r = await supabase
          .from("vendor_sourcing_list_items")
          .delete()
          .eq("workspace_id", a.workspaceId)
          .eq("list_id", listId)
          .eq("vendor_id", vendorId);
        if (r.error) throw r.error;
        return ok({ removed: true }, 200, id);
      }
      if (request.method === "PATCH") {
        const raw = await request.json().catch(() => ({}));
        if (typeof raw.shortlisted !== "boolean") {
          return fail("VALIDATION_ERROR", "shortlisted must be boolean.", 400, id);
        }
        const r = await supabase
          .from("vendor_sourcing_list_items")
          .update({ shortlisted: raw.shortlisted })
          .eq("workspace_id", a.workspaceId)
          .eq("list_id", listId)
          .eq("vendor_id", vendorId)
          .select()
          .single();
        if (r.error) throw r.error;
        return ok(r.data, 200, id);
      }
      const parsed = itemInput.safeParse(await request.json().catch(() => ({})));
      if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid list item.", 400, id);
      const r = await supabase
        .from("vendor_sourcing_list_items")
        .upsert(
          {
            workspace_id: a.workspaceId,
            list_id: listId,
            vendor_id: vendorId,
            category: parsed.data.category,
            added_by: a.userId,
          },
          { onConflict: "workspace_id,list_id,vendor_id" }
        )
        .select()
        .single();
      if (r.error) throw r.error;
      return ok(r.data, 201, id);
    }

    if (listDetail && request.method === "PATCH") {
      const parsed = listPatchInput.safeParse(await request.json().catch(() => ({})));
      if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid sourcing list update.", 400, id);
      const d = parsed.data;
      const updatePayload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
        ...(d.name !== undefined ? { name: d.name } : {}),
        ...(d.notes !== undefined ? { notes: d.notes } : {}),
        ...(d.shared !== undefined ? { shared: d.shared } : {}),
        ...(d.location !== undefined ? { location: d.location } : {}),
        ...(d.categories !== undefined ? { categories: d.categories } : {}),
      };
      const r = await supabase
        .from("vendor_sourcing_lists")
        .update(updatePayload)
        .eq("workspace_id", a.workspaceId)
        .eq("id", listDetail)
        .select("*")
        .single();
      if (r.error) throw r.error;
      return ok(r.data, 200, id);
    }

    if (listDetail && request.method === "DELETE") {
      const r = await supabase
        .from("vendor_sourcing_lists")
        .delete()
        .eq("workspace_id", a.workspaceId)
        .eq("id", listDetail);
      if (r.error) throw r.error;
      return ok({ deleted: true }, 200, id);
    }

    return null;
  } catch (error) {
    console.error(
      JSON.stringify({
        requestId: id,
        event: "vendor_api_failed",
        error: error instanceof Error ? error.message : String(error),
      })
    );
    return fail("INTERNAL_ERROR", "Vendor marketplace request failed.", 500, id);
  }
}
