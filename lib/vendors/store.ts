import type { Vendor, VendorContact } from "./data";
import { contactUsage, FREE_CONTACT_PLAN, type ContactPlan, type ContactUsage } from "./credits";
import type { SearchHit, SearchResult } from "./search";

export const OTP_RULES = {
    length: 6,
    expiryMs: 5 * 60_000,
    resendCooldownMs: 30_000,
    maxAttempts: 5,
    maxChallengesPerHour: 10,
} as const;

export type OtpMethod = "email" | "sms";

export interface Disclosure {
    id: string;
    vendorId: string;
    requestedBy: string;
    method: OtpMethod;
    at: string;
    status: "pending" | "success" | "failed";
}

export interface SourcingListItem {
    vendorId: string;
    category: string;
    shortlisted: boolean;
    addedBy: string;
    addedAt: string;
}

export interface SourcingList {
    id: string;
    name: string;
    projectId: string | null;
    projectName: string | null;
    location: string;
    categories: string[];
    items: SourcingListItem[];
    notes: string;
    createdBy: string;
    shared: boolean;
    updatedAt: string;
}

export interface ChallengeView {
    id: string;
    method: OtpMethod;
    destination: string;
    expiresAt: number;
    resendAt: number;
    attemptsLeft: number;
}

export class ContactAccessError extends Error {
    constructor(
        public code: "rate_limited" | "expired" | "invalid" | "locked" | "used" | "cooldown" | "unavailable" | "quota",
        message: string,
        public attemptsLeft?: number,
    ) {
        super(message);
    }
}

export interface VendorStoreState {
    hydrated: boolean;
    loading: boolean;
    error: string | null;
    saved: Array<{ vendorId: string; savedAt: string }>;
    recent: Array<{ vendorId: string; at: string }>;
    disclosures: Disclosure[];
    unlocked: string[];
    unlockedContacts: Record<string, VendorContact>;
    lists: SourcingList[];
    notes: Record<string, string>;
    vendorsById: Record<string, Vendor>;
    categoryCounts: Record<string, number>;
    usage: ContactUsage;
    plan: ContactPlan;
    currentUserMask: { email: string; phone: string; hasPhone: boolean };
}

function emptyState(): VendorStoreState {
    return {
        hydrated: false,
        loading: false,
        error: null,
        saved: [],
        recent: [],
        disclosures: [],
        unlocked: [],
        unlockedContacts: {},
        lists: [],
        notes: {},
        vendorsById: {},
        categoryCounts: {},
        usage: {
            tier: "free",
            period: "lifetime",
            limit: FREE_CONTACT_PLAN.limit,
            used: 0,
            remaining: FREE_CONTACT_PLAN.limit,
            resetsAt: null,
        },
        plan: FREE_CONTACT_PLAN,
        currentUserMask: { email: "", phone: "", hasPhone: false },
    };
}

const SERVER_SNAPSHOT: VendorStoreState = emptyState();
let state: VendorStoreState = emptyState();
const listeners = new Set<() => void>();
let inflightHydrate: Promise<void> | null = null;

function commit(patch: Partial<VendorStoreState>) {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn());
}

export function subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
        listeners.delete(fn);
    };
}

export function getSnapshot(): VendorStoreState {
    return state;
}

export function getServerSnapshot(): VendorStoreState {
    return SERVER_SNAPSHOT;
}

export function getVendorFromStore(s: VendorStoreState, vendorId: string): Vendor | null {
    return s.vendorsById[vendorId] ?? null;
}

export function registerVendors(list: Vendor[]) {
    if (!list.length) return;
    const next = { ...state.vendorsById };
    let changed = false;
    for (const v of list) {
        if (v && v.id) {
            next[v.id] = v;
            changed = true;
        }
    }
    if (changed) commit({ vendorsById: next });
}

export function getContactUsage(s: VendorStoreState = state): ContactUsage {
    return s.usage;
}

export function setContactPlan(plan: ContactPlan) {
    const events = state.disclosures
        .filter((d) => d.status === "success")
        .map((d) => ({ vendorId: d.vendorId, at: d.at }));
    commit({ plan, usage: contactUsage(events, plan) });
}

async function vendorApi<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`/api/v1${path}`, {
        credentials: "include",
        cache: "no-store",
        ...init,
        headers: {
            ...(init.body ? { "Content-Type": "application/json" } : {}),
            ...(init.headers || {}),
        },
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
        const msg = payload?.error?.message || "Vendor marketplace request failed.";
        const code = String(payload?.error?.code || "");
        const err = new Error(msg) as Error & { status?: number; code?: string };
        err.status = res.status;
        err.code = code;
        throw err;
    }
    return payload.data as T;
}

export async function hydrateVendorStore(force = false): Promise<void> {
    if (typeof window === "undefined") return;
    if (state.hydrated && !force) return;
    if (inflightHydrate && !force) return inflightHydrate;

    commit({ loading: true, error: null });
    inflightHydrate = (async () => {
        try {
            const [st, meta] = await Promise.all([
                vendorApi<{
                    saved: Array<{ vendorId: string; savedAt: string }>;
                    recent: Array<{ vendorId: string; at: string }>;
                    disclosures: Disclosure[];
                    unlocked: string[];
                    unlockedContacts: Record<string, VendorContact>;
                    lists: SourcingList[];
                    notes: Record<string, string>;
                    vendorsById: Record<string, Vendor>;
                    usage: ContactUsage;
                    plan: ContactPlan;
                    currentUserMask: { email: string; phone: string; hasPhone: boolean };
                }>("/vendors/state"),
                Object.keys(state.categoryCounts).length
                    ? Promise.resolve(null)
                    : vendorApi<{ categoryCounts?: Record<string, number> }>("/vendors/meta").catch(() => null),
            ]);

            commit({
                hydrated: true,
                loading: false,
                error: null,
                saved: st.saved || [],
                recent: st.recent || [],
                disclosures: st.disclosures || [],
                unlocked: st.unlocked || [],
                unlockedContacts: st.unlockedContacts || {},
                lists: st.lists || [],
                notes: st.notes || {},
                vendorsById: { ...state.vendorsById, ...(st.vendorsById || {}) },
                categoryCounts: meta?.categoryCounts || state.categoryCounts,
                usage: st.usage
                    ? {
                          ...st.usage,
                          resetsAt: st.usage.resetsAt ? new Date(st.usage.resetsAt as unknown as string) : null,
                      }
                    : state.usage,
                plan: st.plan || state.plan,
                currentUserMask: st.currentUserMask || state.currentUserMask,
            });
        } catch (err) {
            commit({
                loading: false,
                error: err instanceof Error ? err.message : "Unable to load vendor workspace.",
            });
        } finally {
            inflightHydrate = null;
        }
    })();

    return inflightHydrate;
}

export async function searchMarketplaceVendors(params: {
    query: string;
    placeId?: string | null;
    center?: { lat: number; lng: number } | null;
    radius: string | number;
    quick: string[];
    advanced: unknown;
    sort: string;
}): Promise<SearchResult> {
    const sp = new URLSearchParams();
    if (params.query) sp.set("q", params.query);
    if (params.placeId) sp.set("place", params.placeId);
    if (params.center) {
        sp.set("lat", String(params.center.lat));
        sp.set("lng", String(params.center.lng));
    }
    sp.set("radius", String(params.radius));
    sp.set("sort", params.sort);
    if (params.quick.length) sp.set("quick", JSON.stringify(params.quick));
    if (params.advanced) sp.set("advanced", JSON.stringify(params.advanced));

    const data = await vendorApi<{
        exact: Array<Vendor & { distanceKm: number | null; match: "exact"; score: number; certified: boolean; verified: boolean }>;
        related: Array<Vendor & { distanceKm: number | null; match: "related"; score: number; certified: boolean; verified: boolean }>;
        outsideRadius: number;
        nearbyCities: string[];
        certifiedOnly: boolean;
    }>(`/vendors?${sp.toString()}`);

    const toHit = (item: Vendor & { distanceKm: number | null; match: "exact" | "related"; score: number; certified: boolean; verified: boolean }): SearchHit => {
        const { distanceKm: d, match, score, certified, verified, ...vendorFields } = item;
        return { vendor: vendorFields as Vendor, distanceKm: d, match, score, certified, verified };
    };

    const exact = (data.exact || []).map(toHit);
    const related = (data.related || []).map(toHit);
    registerVendors([...exact.map((h) => h.vendor), ...related.map((h) => h.vendor)]);

    return {
        exact,
        related,
        outsideRadius: data.outsideRadius || 0,
        nearbyCities: data.nearbyCities || [],
        certifiedOnly: Boolean(data.certifiedOnly),
    };
}

export async function fetchVendorProfile(vendorId: string): Promise<Vendor | null> {
    try {
        const vendor = await vendorApi<Vendor>(`/vendors/${encodeURIComponent(vendorId)}`);
        registerVendors([vendor]);
        return vendor;
    } catch (err) {
        if ((err as { status?: number })?.status === 404) return null;
        throw err;
    }
}

export function isSaved(s: VendorStoreState, vendorId: string) {
    return s.saved.some((x) => x.vendorId === vendorId);
}

export async function toggleSaved(vendorId: string, vendorObj?: Vendor): Promise<boolean> {
    const currentlySaved = isSaved(state, vendorId);
    if (currentlySaved) {
        await vendorApi(`/saved-vendors/${encodeURIComponent(vendorId)}`, { method: "DELETE" });
        commit({ saved: state.saved.filter((x) => x.vendorId !== vendorId) });
        return false;
    }
    const res = await vendorApi<{ saved: true; vendorId: string; savedAt: string; vendor?: Vendor }>(
        `/saved-vendors/${encodeURIComponent(vendorId)}`,
        { method: "PUT" },
    );
    const nextVendors = { ...state.vendorsById };
    if (res.vendor) nextVendors[vendorId] = res.vendor;
    else if (vendorObj) nextVendors[vendorId] = vendorObj;
    commit({
        saved: [{ vendorId, savedAt: res.savedAt || new Date().toISOString() }, ...state.saved],
        vendorsById: nextVendors,
    });
    return true;
}

export function recordView(vendorId: string) {
    if (state.recent[0]?.vendorId === vendorId) return;
    commit({
        recent: [
            { vendorId, at: new Date().toISOString() },
            ...state.recent.filter((x) => x.vendorId !== vendorId),
        ].slice(0, 20),
    });
}

export async function saveNote(vendorId: string, text: string): Promise<void> {
    await vendorApi(`/vendors/${encodeURIComponent(vendorId)}/notes`, {
        method: "PUT",
        body: JSON.stringify({ note: text }),
    });
    commit({ notes: { ...state.notes, [vendorId]: text } });
}

export async function reportVendor(vendorId: string, reason: string, details: string): Promise<void> {
    await vendorApi(`/vendors/${encodeURIComponent(vendorId)}/report`, {
        method: "POST",
        body: JSON.stringify({ reason, details }),
    });
}

export async function createList(input: {
    name: string;
    projectId: string | null;
    projectName: string | null;
    location: string;
    categories: string[];
    notes?: string;
}): Promise<SourcingList> {
    const row = await vendorApi<Record<string, any>>("/sourcing-lists", {
        method: "POST",
        body: JSON.stringify(input),
    });
    const list: SourcingList = {
        id: String(row.id),
        name: String(row.name),
        projectId: row.project_id ? String(row.project_id) : null,
        projectName: row.project_name ? String(row.project_name) : null,
        location: String(row.location || ""),
        categories: Array.isArray(row.categories) ? row.categories.map(String) : [],
        notes: String(row.notes || ""),
        shared: Boolean(row.shared),
        createdBy: "You",
        updatedAt: String(row.updated_at || new Date().toISOString()),
        items: [],
    };
    commit({ lists: [list, ...state.lists] });
    return list;
}

export async function addToList(listId: string, vendorId: string, category: string): Promise<void> {
    const row = await vendorApi<Record<string, any>>(
        `/sourcing-lists/${encodeURIComponent(listId)}/items/${encodeURIComponent(vendorId)}`,
        {
            method: "POST",
            body: JSON.stringify({ category }),
        },
    );
    commit({
        lists: state.lists.map((l) => {
            if (l.id !== listId || l.items.some((i) => i.vendorId === vendorId)) return l;
            return {
                ...l,
                categories: l.categories.includes(category) ? l.categories : [...l.categories, category],
                updatedAt: new Date().toISOString(),
                items: [
                    ...l.items,
                    {
                        vendorId,
                        category: String(row.category || category),
                        shortlisted: Boolean(row.shortlisted),
                        addedBy: "You",
                        addedAt: String(row.added_at || new Date().toISOString()),
                    },
                ],
            };
        }),
    });
}

export async function removeFromList(listId: string, vendorId: string): Promise<void> {
    await vendorApi(
        `/sourcing-lists/${encodeURIComponent(listId)}/items/${encodeURIComponent(vendorId)}`,
        { method: "DELETE" },
    );
    commit({
        lists: state.lists.map((l) =>
            l.id === listId
                ? {
                      ...l,
                      updatedAt: new Date().toISOString(),
                      items: l.items.filter((i) => i.vendorId !== vendorId),
                  }
                : l,
        ),
    });
}

export async function toggleShortlist(listId: string, vendorId: string, nextShortlisted?: boolean): Promise<void> {
    const list = state.lists.find((l) => l.id === listId);
    const current = list?.items.find((i) => i.vendorId === vendorId)?.shortlisted ?? false;
    const target = nextShortlisted !== undefined ? nextShortlisted : !current;
    await vendorApi(
        `/sourcing-lists/${encodeURIComponent(listId)}/items/${encodeURIComponent(vendorId)}`,
        {
            method: "PATCH",
            body: JSON.stringify({ shortlisted: target }),
        },
    );
    commit({
        lists: state.lists.map((l) =>
            l.id === listId
                ? {
                      ...l,
                      updatedAt: new Date().toISOString(),
                      items: l.items.map((i) => (i.vendorId === vendorId ? { ...i, shortlisted: target } : i)),
                  }
                : l,
        ),
    });
}

export async function setListNotes(listId: string, notes: string): Promise<void> {
    await vendorApi(`/sourcing-lists/${encodeURIComponent(listId)}`, {
        method: "PATCH",
        body: JSON.stringify({ notes }),
    });
    commit({
        lists: state.lists.map((l) =>
            l.id === listId ? { ...l, notes, updatedAt: new Date().toISOString() } : l,
        ),
    });
}

export async function setListShared(listId: string, shared: boolean): Promise<void> {
    await vendorApi(`/sourcing-lists/${encodeURIComponent(listId)}`, {
        method: "PATCH",
        body: JSON.stringify({ shared }),
    });
    commit({
        lists: state.lists.map((l) =>
            l.id === listId ? { ...l, shared, updatedAt: new Date().toISOString() } : l,
        ),
    });
}

export async function deleteList(listId: string): Promise<void> {
    await vendorApi(`/sourcing-lists/${encodeURIComponent(listId)}`, { method: "DELETE" });
    commit({ lists: state.lists.filter((l) => l.id !== listId) });
}

export async function requestContactOtp(
    vendorId: string,
    method: OtpMethod,
): Promise<{ unlocked: true; contact: VendorContact } | { unlocked: false; challenge: ChallengeView }> {
    try {
        const res = await vendorApi<{
            unlocked?: boolean;
            contact?: VendorContact;
            challengeId?: string;
            method?: OtpMethod;
            destination?: string;
            expiresAt?: string;
            resendAt?: string;
            attemptsLeft?: number;
        }>(`/vendors/${encodeURIComponent(vendorId)}/contact-disclosures`, {
            method: "POST",
            body: JSON.stringify({ method }),
        });

        if (res.unlocked && res.contact) {
            commit({
                unlocked: state.unlocked.includes(vendorId) ? state.unlocked : [...state.unlocked, vendorId],
                unlockedContacts: { ...state.unlockedContacts, [vendorId]: res.contact },
            });
            return { unlocked: true, contact: res.contact };
        }

        return {
            unlocked: false,
            challenge: {
                id: String(res.challengeId),
                method: (res.method || method) as OtpMethod,
                destination: String(res.destination || state.currentUserMask.email),
                expiresAt: new Date(String(res.expiresAt)).getTime(),
                resendAt: new Date(String(res.resendAt)).getTime(),
                attemptsLeft: Number(res.attemptsLeft ?? OTP_RULES.maxAttempts),
            },
        };
    } catch (err) {
        const apiErr = err as Error & { status?: number; code?: string };
        if (apiErr.status === 402 || apiErr.code === "QUOTA_EXCEEDED") {
            throw new ContactAccessError("quota", apiErr.message);
        }
        if (apiErr.status === 429 || apiErr.code === "RATE_LIMITED") {
            throw new ContactAccessError("rate_limited", apiErr.message);
        }
        if (apiErr.status === 503 || apiErr.status === 404) {
            throw new ContactAccessError("unavailable", apiErr.message);
        }
        throw err;
    }
}

export async function resendContactOtp(challengeId: string): Promise<ChallengeView> {
    try {
        const res = await vendorApi<{
            challengeId: string;
            method: OtpMethod;
            destination: string;
            expiresAt: string;
            resendAt: string;
            attemptsLeft: number;
        }>(`/contact-disclosures/${encodeURIComponent(challengeId)}/resend`, {
            method: "POST",
        });
        return {
            id: res.challengeId,
            method: res.method,
            destination: res.destination,
            expiresAt: new Date(res.expiresAt).getTime(),
            resendAt: new Date(res.resendAt).getTime(),
            attemptsLeft: res.attemptsLeft,
        };
    } catch (err) {
        const apiErr = err as Error & { status?: number };
        if (apiErr.status === 429) throw new ContactAccessError("cooldown", apiErr.message);
        if (apiErr.status === 400) throw new ContactAccessError("expired", apiErr.message);
        throw err;
    }
}

export async function verifyContactOtp(
    challengeId: string,
    code: string,
    vendorId?: string,
): Promise<VendorContact> {
    try {
        const res = await vendorApi<{ verified: true; contact: VendorContact }>(
            `/contact-disclosures/${encodeURIComponent(challengeId)}/verify`,
            {
                method: "POST",
                body: JSON.stringify({ code }),
            },
        );
        if (vendorId) {
            commit({
                unlocked: state.unlocked.includes(vendorId) ? state.unlocked : [...state.unlocked, vendorId],
                unlockedContacts: { ...state.unlockedContacts, [vendorId]: res.contact },
            });
        }
        void hydrateVendorStore(true);
        return res.contact;
    } catch (err) {
        const apiErr = err as Error & { status?: number };
        if (apiErr.status === 401) {
            const leftMatch = apiErr.message.match(/(\d+)\s+attempt/);
            const attemptsLeft = leftMatch ? Number(leftMatch[1]) : 0;
            throw new ContactAccessError("invalid", apiErr.message, attemptsLeft);
        }
        if (apiErr.status === 429) {
            throw new ContactAccessError("locked", apiErr.message, 0);
        }
        if (apiErr.status === 400) {
            throw new ContactAccessError("expired", apiErr.message);
        }
        throw err;
    }
}

export function getUnlockedContact(vendorId: string): VendorContact | null {
    return state.unlockedContacts[vendorId] ?? null;
}

export function __resetVendorStore() {
    state = emptyState();
    inflightHydrate = null;
}
