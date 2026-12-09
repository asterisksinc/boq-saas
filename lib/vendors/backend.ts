import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { type NextRequest } from "next/server";
import { z } from "zod";
import { CATEGORIES, PLACES, VENDORS, getPlace, type RadiusOption } from "./data";
import { EMPTY_ADVANCED, searchVendors, type QuickFilter, type SortKey } from "./search";
import { lookupVendorContact } from "./contacts";
import { fail, ok } from "@/lib/api/response";

type Access = { workspaceId: string; userId: string; role: string };

const listInput = z.object({
  name: z.string().trim().min(1).max(160), projectId: z.string().max(120).nullable().optional(),
  projectName: z.string().max(200).nullable().optional(), location: z.string().max(120).default(""),
  categories: z.array(z.string().max(80)).max(30).default([]), notes: z.string().max(5000).default(""),
}).strict();
const noteInput = z.object({ note: z.string().max(5000) }).strict();
const itemInput = z.object({ category: z.string().max(80).default("services") }).strict();
const listPatchInput = z.object({ name: z.string().trim().min(1).max(160).optional(), notes: z.string().max(5000).optional(), shared: z.boolean().optional(), location: z.string().max(120).optional(), categories: z.array(z.string().max(80)).max(30).optional() }).strict();
const otpInput = z.object({ method: z.enum(["email", "sms"]) }).strict();
const verifyInput = z.object({ code: z.string().regex(/^\d{6}$/) }).strict();

function hash(value: string) { return createHash("sha256").update(value).digest("hex"); }
function publicVendor(v: (typeof VENDORS)[number]) {
  const { reviews: _reviews, ...safe } = v;
  return safe;
}
function vendor(id: string) { return VENDORS.find((v) => v.id === id); }
function jsonError(error: { code?: string; message?: string } | null | undefined) {
  return Boolean(error && (error.code === "42P01" || error.code === "PGRST205"));
}
function parseJson(value: string | null, fallback: unknown) {
  if (!value) return fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}

async function access(supabase: SupabaseClient, id: string, write: boolean) {
  const auth = await supabase.auth.getUser();
  if (auth.error || !auth.data.user) return { response: fail("UNAUTHENTICATED", "Authentication required.", 401, id) };
  const ctx = await supabase.rpc("get_current_context");
  const data = ctx.data as { workspace?: { id?: string }; membership?: { role?: string } } | null;
  const workspaceId = data?.workspace?.id;
  const role = data?.membership?.role ?? "";
  if (ctx.error || !workspaceId) return { response: fail("FORBIDDEN", "Active workspace membership required.", 403, id) };
  if (write && role === "viewer") return { response: fail("FORBIDDEN", "Your workspace role cannot perform this action.", 403, id) };
  return { access: { workspaceId, userId: auth.data.user.id, role } satisfies Access };
}

function queryResults(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const place = getPlace(q.get("place") || "hyd") ?? null;
  const radiusRaw = q.get("radius") || "25";
  const radius: RadiusOption = ["city", "state"].includes(radiusRaw) ? radiusRaw as RadiusOption : Math.max(5, Math.min(100, Number(radiusRaw) || 25)) as RadiusOption;
  const quick = parseJson(q.get("quick"), q.getAll("quick")) as QuickFilter[];
  const advanced = { ...EMPTY_ADVANCED, ...(parseJson(q.get("advanced"), {}) as Record<string, unknown>) };
  return searchVendors({ query: q.get("q") || "", place, radius, quick, advanced, sort: (q.get("sort") || "relevance") as SortKey });
}

async function listSaved(supabase: SupabaseClient, a: Access) {
  const r = await supabase.from("vendor_saved").select("vendor_id,saved_at").eq("workspace_id", a.workspaceId).order("saved_at", { ascending: false });
  if (r.error && !jsonError(r.error)) throw r.error;
  return (r.data ?? []).map((x: any) => ({ ...publicVendor(vendor(x.vendor_id) ?? VENDORS[0]), savedAt: x.saved_at }));
}

export async function handleVendorApi(request: NextRequest, supabase: SupabaseClient, id: string, path: string[]) {
  const route = path.join("/");
  const isWrite = request.method !== "GET";
  const scoped = await access(supabase, id, isWrite);
  if ("response" in scoped) return scoped.response;
  const a = scoped.access;

  try {
    if (route === "vendors/meta" && request.method === "GET") return ok({ categories: CATEGORIES, places: PLACES }, 200, id);
    if (route === "vendors" && request.method === "GET") {
      const result = queryResults(request);
      const hits = [...result.exact, ...result.related].map((h) => ({ ...publicVendor(h.vendor), distanceKm: h.distanceKm, match: h.match, score: h.score, certified: h.certified, verified: h.verified }));
      return ok({ exact: hits.filter((h) => h.match === "exact"), related: hits.filter((h) => h.match === "related"), outsideRadius: result.outsideRadius, nearbyCities: result.nearbyCities, certifiedOnly: result.certifiedOnly }, 200, id);
    }
    const profile = route.match(/^vendors\/([^/]+)$/)?.[1];
    if (profile && request.method === "GET") {
      const v = vendor(decodeURIComponent(profile));
      if (!v || ["suspended", "archived"].includes(v.status)) return fail("NOT_FOUND", "Vendor was not found.", 404, id);
      await supabase.from("vendor_recent_views").upsert({ workspace_id: a.workspaceId, vendor_id: v.id, viewed_by: a.userId, viewed_at: new Date().toISOString() }, { onConflict: "workspace_id,vendor_id" });
      return ok(publicVendor(v), 200, id);
    }
    if (route === "saved-vendors" && request.method === "GET") return ok({ items: await listSaved(supabase, a) }, 200, id);
    const saved = route.match(/^saved-vendors\/([^/]+)$/)?.[1];
    if (saved && ["PUT", "DELETE"].includes(request.method)) {
      if (!vendor(saved)) return fail("NOT_FOUND", "Vendor was not found.", 404, id);
      const query = supabase.from("vendor_saved").delete().eq("workspace_id", a.workspaceId).eq("vendor_id", saved);
      if (request.method === "DELETE") { const r = await query; if (r.error && !jsonError(r.error)) throw r.error; return ok({ saved: false }, 200, id); }
      const r = await supabase.from("vendor_saved").upsert({ workspace_id: a.workspaceId, vendor_id: saved, saved_by: a.userId }, { onConflict: "workspace_id,vendor_id" }).select().single();
      if (r.error && !jsonError(r.error)) throw r.error;
      return ok({ saved: true, vendorId: saved, savedAt: r.data?.saved_at ?? new Date().toISOString() }, 200, id);
    }
    if (route === "recent-vendors" && request.method === "GET") {
      const r = await supabase.from("vendor_recent_views").select("vendor_id,viewed_at").eq("workspace_id", a.workspaceId).order("viewed_at", { ascending: false }).limit(20);
      if (r.error && !jsonError(r.error)) throw r.error;
      return ok({ items: (r.data ?? []).map((x: any) => ({ ...publicVendor(vendor(x.vendor_id) ?? VENDORS[0]), viewedAt: x.viewed_at })) }, 200, id);
    }
    if (route === "contact-disclosures" && request.method === "GET") {
      const r = await supabase.from("vendor_contact_disclosures").select("id,vendor_id,method,status,created_at,verified_at").eq("workspace_id", a.workspaceId).order("created_at", { ascending: false });
      if (r.error && !jsonError(r.error)) throw r.error;
      return ok({ items: (r.data ?? []).map((x: any) => ({ ...x, vendor: publicVendor(vendor(x.vendor_id) ?? VENDORS[0]) })) }, 200, id);
    }
    const disclosure = route.match(/^vendors\/([^/]+)\/contact-disclosures$/)?.[1];
    if (disclosure && request.method === "POST") {
      const v = vendor(disclosure); if (!v || !["verified", "certified"].includes(v.status)) return fail("NOT_FOUND", "Vendor contact is unavailable.", 404, id);
      const parsed = otpInput.safeParse(await request.json()); if (!parsed.success) return fail("VALIDATION_ERROR", "A valid OTP method is required.", 400, id);
      const existing = await supabase.from("vendor_contact_disclosures").select("id").eq("workspace_id", a.workspaceId).eq("vendor_id", disclosure).eq("status", "success").maybeSingle();
      if (existing.data) { const c = lookupVendorContact(disclosure); return ok({ unlocked: true, contact: c }, 200, id); }
      const code = process.env.NODE_ENV === "production" ? String(Math.floor(100000 + Math.random() * 900000)) : "123456";
      const r = await supabase.from("vendor_contact_challenges").insert({ workspace_id: a.workspaceId, vendor_id: disclosure, requested_by: a.userId, method: parsed.data.method, code_hash: hash(code), expires_at: new Date(Date.now() + 300000).toISOString(), resend_at: new Date(Date.now() + 30000).toISOString() }).select("id,method,expires_at,resend_at,attempts_left").single();
      if (r.error) throw r.error;
      await supabase.from("vendor_contact_disclosures").insert({ workspace_id: a.workspaceId, vendor_id: disclosure, method: parsed.data.method, status: "pending", requested_by: a.userId });
      return ok({ challengeId: r.data.id, method: r.data.method, destination: parsed.data.method === "email" ? "a********@example.com" : "+91 9********1", expiresAt: r.data.expires_at, resendAt: r.data.resend_at, attemptsLeft: r.data.attempts_left, ...(process.env.NODE_ENV !== "production" ? { devCode: code } : {}) }, 201, id);
    }
    const verify = route.match(/^contact-disclosures\/([^/]+)\/verify$/)?.[1];
    if (verify && request.method === "POST") {
      const parsed = verifyInput.safeParse(await request.json()); if (!parsed.success) return fail("VALIDATION_ERROR", "A six digit verification code is required.", 400, id);
      const c = await supabase.from("vendor_contact_challenges").select("*").eq("workspace_id", a.workspaceId).eq("id", verify).maybeSingle();
      if (!c.data || c.data.used_at || new Date(c.data.expires_at).getTime() < Date.now()) return fail("VALIDATION_ERROR", "This code has expired. Request a new one.", 400, id);
      if (c.data.attempts_left <= 0) return fail("RATE_LIMITED", "Too many incorrect attempts. Request a new code.", 429, id);
      if (hash(parsed.data.code) !== c.data.code_hash) { await supabase.from("vendor_contact_challenges").update({ attempts_left: c.data.attempts_left - 1 }).eq("id", verify); return fail("UNAUTHENTICATED", `Incorrect code. ${c.data.attempts_left - 1} attempts left.`, 401, id); }
      await supabase.from("vendor_contact_challenges").update({ used_at: new Date().toISOString() }).eq("id", verify);
      await supabase.from("vendor_contact_disclosures").update({ status: "success", verified_at: new Date().toISOString() }).eq("workspace_id", a.workspaceId).eq("vendor_id", c.data.vendor_id).eq("status", "pending");
      const contact = lookupVendorContact(c.data.vendor_id); if (!contact) return fail("NOT_FOUND", "Vendor contact is unavailable.", 404, id);
      return ok({ verified: true, contact }, 200, id);
    }
    const note = route.match(/^vendors\/([^/]+)\/notes$/)?.[1];
    if (note && request.method === "GET") {
      const r = await supabase.from("vendor_notes").select("vendor_id,note,updated_at,updated_by").eq("workspace_id", a.workspaceId).eq("vendor_id", note).maybeSingle();
      if (r.error && !jsonError(r.error)) throw r.error;
      return ok(r.data ?? { vendor_id: note, note: "" }, 200, id);
    }
    if (note && ["PUT", "PATCH"].includes(request.method)) {
      const parsed = noteInput.safeParse(await request.json()); if (!parsed.success) return fail("VALIDATION_ERROR", "A note is required.", 400, id);
      const r = await supabase.from("vendor_notes").upsert({ workspace_id: a.workspaceId, vendor_id: note, note: parsed.data.note, updated_by: a.userId }, { onConflict: "workspace_id,vendor_id" }).select().single();
      if (r.error) throw r.error; return ok(r.data, 200, id);
    }
    if (route === "sourcing-lists" && request.method === "GET") {
      const r = await supabase.from("vendor_sourcing_lists").select("*,vendor_sourcing_list_items(*)").eq("workspace_id", a.workspaceId).order("updated_at", { ascending: false });
      if (r.error && !jsonError(r.error)) throw r.error; return ok({ items: r.data ?? [] }, 200, id);
    }
    if (route === "sourcing-lists" && request.method === "POST") {
      const parsed = listInput.safeParse(await request.json()); if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid sourcing list.", 400, id);
      const d = parsed.data; const r = await supabase.from("vendor_sourcing_lists").insert({ workspace_id: a.workspaceId, created_by: a.userId, name: d.name, project_id: d.projectId ?? null, project_name: d.projectName ?? null, location: d.location, categories: d.categories, notes: d.notes }).select("*").single();
      if (r.error) throw r.error; return ok(r.data, 201, id);
    }
    const listDetail = route.match(/^sourcing-lists\/([^/]+)$/)?.[1];
    if (listDetail && request.method === "GET") {
      const r = await supabase.from("vendor_sourcing_lists").select("*,vendor_sourcing_list_items(*)").eq("workspace_id", a.workspaceId).eq("id", listDetail).maybeSingle();
      if (r.error && !jsonError(r.error)) throw r.error;
      return r.data ? ok(r.data, 200, id) : fail("NOT_FOUND", "Sourcing list was not found.", 404, id);
    }
    const listItem = route.match(/^sourcing-lists\/([^/]+)\/items\/([^/]+)$/);
    if (listItem && ["POST", "PATCH", "DELETE"].includes(request.method)) {
      const [, listId, vendorId] = listItem; if (!vendor(vendorId)) return fail("NOT_FOUND", "Vendor was not found.", 404, id);
      if (request.method === "DELETE") { const r = await supabase.from("vendor_sourcing_list_items").delete().eq("workspace_id", a.workspaceId).eq("list_id", listId).eq("vendor_id", vendorId); if (r.error) throw r.error; return ok({ removed: true }, 200, id); }
      if (request.method === "PATCH") {
        const raw = await request.json();
        if (typeof raw.shortlisted !== "boolean") return fail("VALIDATION_ERROR", "shortlisted must be boolean.", 400, id);
        const r = await supabase.from("vendor_sourcing_list_items").update({ shortlisted: raw.shortlisted }).eq("workspace_id", a.workspaceId).eq("list_id", listId).eq("vendor_id", vendorId).select().single();
        if (r.error) throw r.error; return ok(r.data, 200, id);
      }
      const parsed = itemInput.safeParse(await request.json()); if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid list item.", 400, id);
      const r = await supabase.from("vendor_sourcing_list_items").upsert({ workspace_id: a.workspaceId, list_id: listId, vendor_id: vendorId, category: parsed.data.category, added_by: a.userId }, { onConflict: "workspace_id,list_id,vendor_id" }).select().single(); if (r.error) throw r.error; return ok(r.data, 201, id);
    }
    if (listDetail && request.method === "PATCH") {
      const parsed = listPatchInput.safeParse(await request.json()); if (!parsed.success) return fail("VALIDATION_ERROR", "Invalid sourcing list update.", 400, id);
      const d = parsed.data; const r = await supabase.from("vendor_sourcing_lists").update({ ...d, updated_at: new Date().toISOString() }).eq("workspace_id", a.workspaceId).eq("id", listDetail).select("*").single();
      if (r.error) throw r.error; return ok(r.data, 200, id);
    }
    if (listDetail && request.method === "DELETE") {
      const r = await supabase.from("vendor_sourcing_lists").delete().eq("workspace_id", a.workspaceId).eq("id", listDetail); if (r.error) throw r.error; return ok({ deleted: true }, 200, id);
    }
    return null;
  } catch (error) {
    console.error(JSON.stringify({ requestId: id, event: "vendor_api_failed", error: error instanceof Error ? error.message : error }));
    return fail("INTERNAL_ERROR", "Vendor marketplace request failed.", 500, id);
  }
}
