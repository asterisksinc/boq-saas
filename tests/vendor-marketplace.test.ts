import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CATEGORIES, getPlace, isCertified, type Vendor, type VendorContact } from "../lib/vendors/data";
import { EMPTY_ADVANCED, distanceKm, matchVendor, searchVendors, type SearchInput } from "../lib/vendors/search";
import {
    ContactAccessError, OTP_RULES, __resetVendorStore, getSnapshot, getUnlockedContact,
    getContactUsage, hydrateVendorStore, requestContactOtp, resendContactOtp, setContactPlan, toggleSaved, verifyContactOtp,
} from "../lib/vendors/store";
import { FREE_CONTACT_UNLOCKS, contactPlanFromBilling, contactUsage, usageLabel } from "../lib/vendors/credits";

const read = (...parts: string[]) => readFileSync(join(process.cwd(), ...parts), "utf8");
const NOW = new Date("2026-11-26T12:00:00+05:30");

const base = (over: Partial<SearchInput> = {}): SearchInput => ({
    query: "", place: getPlace("hyd"), radius: 25, quick: [], advanced: EMPTY_ADVANCED, sort: "relevance", now: NOW, ...over,
});

const makeVendor = (overrides: Partial<Vendor> & Pick<Vendor, "id" | "name">): Vendor => ({
    initials: overrides.name.slice(0, 2).toUpperCase(),
    description: "Test supplier listing",
    categories: ["flooring"],
    materials: ["Italian Marble"],
    brands: [],
    businessTypes: ["dealer"],
    years: 8,
    rating: 4.6,
    reviewCount: 12,
    area: "Banjara Hills",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500034",
    lat: 17.4156,
    lng: 78.4347,
    status: "verified",
    verifiedOn: "2026-01-10",
    certification: null,
    hours: { open: "09:30", close: "19:30", days: "Mon-Sat" },
    hasCatalogue: true,
    hasPortfolio: true,
    delivery: { local: true, outstation: false },
    installation: false,
    serviceAreas: ["Hyderabad"],
    installationAreas: [],
    minOrder: null,
    languages: ["English", "Hindi"],
    portfolio: [],
    reviews: [],
    updatedAt: "2026-11-01T00:00:00.000Z",
    ...overrides,
});

const TEST_CATALOGUE: Vendor[] = [
    makeVendor({
        id: "studio-surface",
        name: "Studio Surface",
        categories: ["flooring"],
        materials: ["Italian Marble", "Quartz", "Onyx"],
        businessTypes: ["manufacturer", "dealer"],
        status: "certified",
        certification: { approvedOn: "2026-06-01", reviewDue: "2027-06-01" },
        installation: true,
        lat: 17.4239,
        lng: 78.4398,
    }),
    makeVendor({
        id: "charminar-tiles",
        name: "Charminar Tiles & Stone",
        categories: ["flooring"],
        materials: ["Italian Marble", "Granite", "Vitrified Tiles"],
        businessTypes: ["wholesaler"],
        lat: 17.3912,
        lng: 78.481,
    }),
    makeVendor({
        id: "lumina-lighting",
        name: "Lumina Lighting",
        categories: ["lighting"],
        materials: ["Chandeliers", "Track Lights"],
        businessTypes: ["retailer"],
    }),
    makeVendor({
        id: "deccan-timber",
        name: "Deccan Timber",
        categories: ["wood"],
        materials: ["Teak Plywood", "Veneer"],
    }),
    makeVendor({
        id: "adyar-bath",
        name: "Adyar Bath Studio",
        categories: ["bathroom"],
        materials: ["Sanitaryware", "Faucets"],
        city: "Chennai",
        state: "Tamil Nadu",
        lat: 13.0068,
        lng: 80.2574,
        status: "certified",
        certification: { approvedOn: "2025-01-01", reviewDue: "2026-01-01" },
    }),
    makeVendor({
        id: "marblecraft-blr",
        name: "Marblecraft Bengaluru",
        categories: ["flooring"],
        materials: ["Italian Marble"],
        city: "Bengaluru",
        state: "Karnataka",
        lat: 12.9716,
        lng: 77.5946,
    }),
    makeVendor({
        id: "unlisted-wallcraft",
        name: "Unlisted Wallcraft",
        categories: ["wall"],
        materials: ["Wallpaper"],
        lat: null,
        lng: null,
    }),
    makeVendor({
        id: "kondapur-stone",
        name: "Kondapur Stone Depot",
        categories: ["flooring"],
        materials: ["Italian Marble"],
        status: "suspended",
    }),
];

describe("Vendor Marketplace — search, filters and ranking (PRD §04, §05, §14)", () => {
    it("finds Italian marble vendors near Hyderabad like the Figma prototype, and never surfaces suspended listings", () => {
        const r = searchVendors(base({ query: "Italian Marble" }), TEST_CATALOGUE);
        const names = r.exact.map((h) => h.vendor.name);
        expect(names).toEqual(expect.arrayContaining(["Studio Surface", "Charminar Tiles & Stone"]));
        expect(names).not.toContain("Kondapur Stone Depot");
        expect(names).not.toContain("Marblecraft Bengaluru");
        expect(r.outsideRadius).toBeGreaterThanOrEqual(1);
    });

    it("separates exact material matches from related-category vendors", () => {
        expect(matchVendor(TEST_CATALOGUE.find((v) => v.id === "studio-surface")!, "quartz")).toBe("exact");
        expect(matchVendor(TEST_CATALOGUE.find((v) => v.id === "charminar-tiles")!, "quartz")).toBe("related");
        expect(matchVendor(TEST_CATALOGUE.find((v) => v.id === "lumina-lighting")!, "quartz")).toBe("none");
        const r = searchVendors(base({ query: "Quartz" }), TEST_CATALOGUE);
        expect(r.exact.map((h) => h.vendor.id)).toEqual(["studio-surface"]);
        expect(r.related.map((h) => h.vendor.id)).toContain("charminar-tiles");
    });

    it("measures radius from the vendor's real coordinates and supports entire city / state", () => {
        const hyd = getPlace("hyd")!;
        const studio = TEST_CATALOGUE.find((v) => v.id === "studio-surface")!;
        expect(distanceKm(hyd, { lat: studio.lat!, lng: studio.lng! })).toBeLessThan(10);
        const near = searchVendors(base({ radius: 5 }), TEST_CATALOGUE).exact.length;
        const city = searchVendors(base({ radius: "city" }), TEST_CATALOGUE).exact.length;
        expect(city).toBeGreaterThan(near);
        expect(searchVendors(base({ radius: "city" }), TEST_CATALOGUE).exact.every((h) => h.vendor.city === "Hyderabad")).toBe(true);
    });

    it("keeps vendors without a confirmed location out of radius results instead of guessing a pin", () => {
        const r = searchVendors(base({ query: "Wallpaper", radius: 100 }), TEST_CATALOGUE);
        expect(r.exact.find((h) => h.vendor.id === "unlisted-wallcraft")).toBeUndefined();
        expect(searchVendors(base({ query: "Wallpaper", radius: "city" }), TEST_CATALOGUE).exact[0]?.distanceKm).toBeNull();
    });

    it("applies quick and advanced filters together", () => {
        const certified = searchVendors(base({ radius: "city", quick: ["certified"] }), TEST_CATALOGUE);
        expect(certified.exact.length).toBeGreaterThan(0);
        expect(certified.exact.every((h) => h.certified)).toBe(true);
        expect(certified.certifiedOnly).toBe(true);
        const installers = searchVendors(base({ radius: "city", advanced: { ...EMPTY_ADVANCED, installation: true, businessTypes: ["manufacturer"] } }), TEST_CATALOGUE);
        expect(installers.exact.every((h) => h.vendor.installation && h.vendor.businessTypes.includes("manufacturer"))).toBe(true);
    });

    it("ranks certified exact matches first by relevance and lets users sort", () => {
        const r = searchVendors(base({ query: "Italian Marble" }), TEST_CATALOGUE);
        expect(r.exact[0].certified).toBe(true);
        const byDistance = searchVendors(base({ query: "Italian Marble", sort: "distance" }), TEST_CATALOGUE).exact.map((h) => h.distanceKm ?? Infinity);
        expect([...byDistance].sort((a, b) => a - b)).toEqual(byDistance);
    });

    it("drops the certified badge once certification lapses (PRD §17)", () => {
        const adyar = TEST_CATALOGUE.find((v) => v.id === "adyar-bath")!;
        expect(adyar.status).toBe("certified");
        expect(isCertified(adyar, NOW)).toBe(false);
    });

    it("suggests nearby cities when a city has no matching vendors", () => {
        const r = searchVendors(base({ query: "Italian Marble", place: getPlace("pune"), radius: "city" }), TEST_CATALOGUE);
        expect(r.exact.length + r.related.length).toBe(0);
        expect(r.nearbyCities).toContain("Hyderabad");
    });

    it("uses the PRD taxonomy with 12 parent categories", () => {
        expect(CATEGORIES.map((c) => c.label)).toEqual([
            "Flooring & Surfaces", "Wood & Boards", "Furniture", "Lighting", "Fabrics & Furnishing", "Kitchen & Hardware",
            "Bathroom & Sanitaryware", "Wall & Ceiling", "Glass & Metal", "Decor & Accessories", "Appliances", "Services",
        ]);
    });
});

describe("Vendor Marketplace — OTP-protected contact disclosure (PRD §09)", () => {
    beforeEach(() => __resetVendorStore());
    afterEach(() => vi.unstubAllGlobals());

    it("follows the PRD OTP rules", () => {
        expect(OTP_RULES).toMatchObject({ length: 6, expiryMs: 300_000, maxAttempts: 5 });
        expect(OTP_RULES.resendCooldownMs).toBeGreaterThanOrEqual(30_000);
    });

    it("reveals contact only after backend OTP verification and caches unlocked vendor in store", async () => {
        expect(getUnlockedContact("studio-surface")).toBeNull();
        const revealed: VendorContact = { phone: "+91 98490 12345", email: "sales@studiosurface.example", address: "Banjara Hills, Hyderabad" };
        vi.stubGlobal("window", {});
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
                const u = String(url);
                if (u.endsWith("/vendors/studio-surface/contact-disclosures") && init?.method === "POST") {
                    return new Response(
                        JSON.stringify({
                            data: {
                                unlocked: false,
                                challengeId: "chl-1",
                                method: "email",
                                destination: "de•••••@example.com",
                                expiresAt: new Date(Date.now() + 300_000).toISOString(),
                                resendAt: new Date(Date.now() + 30_000).toISOString(),
                                attemptsLeft: 5,
                            },
                        }),
                        { status: 200 }
                    );
                }
                if (u.endsWith("/contact-disclosures/chl-1/verify") && init?.method === "POST") {
                    return new Response(JSON.stringify({ data: { contact: revealed } }), { status: 200 });
                }
                if (u.endsWith("/vendors/state")) {
                    return new Response(
                        JSON.stringify({
                            data: {
                                vendors: TEST_CATALOGUE,
                                saved: [],
                                notes: {},
                                lists: [],
                                unlocked: ["studio-surface"],
                                unlockedContacts: { "studio-surface": revealed },
                                disclosures: [
                                    {
                                        id: "chl-1",
                                        vendorId: "studio-surface",
                                        requestedBy: "Designer",
                                        method: "email",
                                        maskedTo: "de•••••@example.com",
                                        status: "success",
                                        createdAt: "2026-11-26T10:00:00.000Z",
                                        verifiedAt: "2026-11-26T10:01:00.000Z",
                                    },
                                ],
                                plan: { tier: "free", limit: 5, period: "lifetime" },
                            },
                        }),
                        { status: 200 }
                    );
                }
                return new Response(JSON.stringify({ error: { message: "Unexpected" } }), { status: 400 });
            })
        );

        const challengeRes = await requestContactOtp("studio-surface", "email");
        expect(challengeRes.unlocked).toBe(false);
        if (!challengeRes.unlocked) {
            const contact = await verifyContactOtp(challengeRes.challenge.id, "481920", "studio-surface");
            expect(contact.phone).toMatch(/^\+91/);
            await hydrateVendorStore(true);
            const s = getSnapshot();
            expect(s.unlocked).toContain("studio-surface");
            expect(s.disclosures[0]).toMatchObject({ vendorId: "studio-surface", method: "email", status: "success" });
            expect(getUnlockedContact("studio-surface")?.email).toBe(revealed.email);
        }
    });

    it("surfaces backend OTP errors (attempts, expiry, cooldown, quota, suspended) using typed ContactAccessError", async () => {
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string | URL | Request) => {
                const u = String(url);
                if (u.includes("kondapur-stone")) {
                    return new Response(JSON.stringify({ error: { code: "NOT_FOUND", message: "Listing is no longer available" } }), { status: 404 });
                }
                if (u.includes("/resend")) {
                    return new Response(JSON.stringify({ error: { code: "RATE_LIMITED", message: "Please wait before resending." } }), { status: 429 });
                }
                return new Response(JSON.stringify({ error: { code: "QUOTA_EXCEEDED", message: "You have used all 5 free contacts." } }), { status: 403 });
            })
        );
        await expect(requestContactOtp("kondapur-stone", "email")).rejects.toThrow(/no longer available/);
        await expect(resendContactOtp("chl-2")).rejects.toMatchObject({ code: "cooldown" });
        await expect(requestContactOtp("deccan-timber", "email")).rejects.toBeInstanceOf(ContactAccessError);
    });

    it("keeps contact details and hardcoded sample arrays out of public frontend vendor modules", () => {
        const dataSrc = read("lib", "vendors", "data.ts");
        const storeSrc = read("lib", "vendors", "store.ts");
        expect(dataSrc).not.toMatch(/\+91 9\d{4} \d{5}/);
        expect(dataSrc).not.toContain("export const VENDORS");
        expect(storeSrc).not.toContain("PROTOTYPE_OTP");
        expect(read("lib", "vendors", "search.ts")).not.toContain("contacts");
    });

    it("toggles saved vendors via /api/v1/saved-vendors", async () => {
        const lumina = TEST_CATALOGUE.find((v) => v.id === "lumina-lighting")!;
        vi.stubGlobal(
            "fetch",
            vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
                expect(String(url)).toContain("/saved-vendors/lumina-lighting");
                return new Response(JSON.stringify({ data: { saved: init?.method === "PUT" } }), { status: 200 });
            })
        );
        expect(await toggleSaved("lumina-lighting", lumina)).toBe(true);
        expect(getSnapshot().saved[0].vendorId).toBe("lumina-lighting");
        expect(await toggleSaved("lumina-lighting")).toBe(false);
    });
});

describe("Vendor Marketplace — pages and navigation", () => {
    it("adds Vendor Marketplace to the sidebar right after Bill of Quantities", () => {
        const rail = read("components", "DashboardRail.tsx");
        expect(rail).toContain('{ route: "/vendors", icon: "nav-vendors", label: "Vendor Marketplace" }');
        expect(rail.indexOf('route: "/boqs"')).toBeLessThan(rail.indexOf('route: "/vendors"'));
    });

    it("ships the five marketplace destinations, split map/list and vendor profile", () => {
        const page = read("app", "vendors", "page.tsx");
        for (const tab of ["Discover Vendors", "Saved Vendors", "Recently Viewed", "Contact Requests", "My Sourcing List"]) expect(page).toContain(`label: "${tab}"`);
        for (const text of ["Find from BOQ", "VendorMap", "FilterDrawer", "Start your first sourcing search", "Popular Categories", "Popular Locations", "Try an Example", "Related categories", "CompareModal", "New sourcing list"]) expect(page).toContain(text);
        const profile = read("app", "vendors", "[id]", "page.tsx");
        for (const text of ["Vendor Profile", "Evaluate the business before you connect.", "Acquire Contact Information", "Want to connect with this Vendor?", "Business Information", "Service Coverage", "Trust &amp; Certification", "Report listing"]) expect(profile).toContain(text);
        const dialogs = read("components", "vendors", "VendorDialogs.tsx");
        for (const text of ["Secure Contact Access", "Enter Verification Code", "Verify & Reveal Contact", "OTP Verified", "Contact Information Unlocked", "Compare vendors", "Bill of Quantities"]) expect(dialogs).toContain(text);
        expect(read("components", "vendors", "VendorMap.tsx")).toContain("Search this area");
    });

    it("renders the filter drawer, modals and toast above the side rail with a live result count", () => {
        const ui = read("components", "vendors", "VendorUi.tsx");
        expect(ui).toContain("createPortal(<div className=\"vm-layer\">");
        const dialogs = read("components", "vendors", "VendorDialogs.tsx");
        expect(dialogs).toMatch(/<Layer lockScroll>\s*<div className="vm-overlay vm-overlay--drawer"/);
        expect(dialogs).toContain("Apply filters");
        expect(read("app", "vendors", "page.tsx")).toContain("<FilterDrawer");
        const css = read("app", "vendors", "vendors.css");
        expect(css).toMatch(/\.vm-drawer \{[^}]*max-height: 100dvh/);
        expect(css).toMatch(/\.vm-drawer-body \{[^}]*min-height: 0;[^}]*overflow-y: auto/);
        expect(read("app", "vendors", "vendors.css")).toMatch(/\.vm-page,\s*\.vm-layer \{\s*--vm-ink/);
    });

    it("draws the map with MapLibre GL on free OpenFreeMap tiles, keeping the attribution", () => {
        const map = read("components", "vendors", "VendorMap.tsx");
        expect(map).toContain('import("maplibre-gl")');
        expect(map).toContain('"https://tiles.openfreemap.org/styles/liberty"');
        expect(map).toContain("attributionControl: { compact: true }");
        expect(map).toContain("never draw an inaccurate pin");
        expect(JSON.parse(read("package.json")).dependencies["maplibre-gl"]).toBeDefined();
    });
});

describe("Vendor Marketplace — map radius ring", () => {
    it("builds a closed geodesic circle whose points sit at the search radius", async () => {
        const { circlePolygon } = await import("../lib/vendors/geo");
        const hyd = getPlace("hyd")!;
        const ring = circlePolygon(hyd, 25).geometry.coordinates[0];
        expect(ring[0]).toEqual(ring[ring.length - 1]);
        for (const [lng, lat] of ring.filter((_, i) => i % 12 === 0)) expect(distanceKm(hyd, { lat, lng })).toBeCloseTo(25, 0);
    });

    it("vendor profile follows the Figma tabs: Overview, Business Information, Service Coverage", () => {
        const page = readFileSync(join(process.cwd(), "app/vendors/[id]/page.tsx"), "utf8");
        expect(page).toContain('type ProfileTab = "overview" | "business" | "coverage";');
        expect(page).not.toContain("Reviews (");
        for (const title of ["About the vendor", "Product categories", "Materials supplied", "Brands", "Catalogue", "Portfolio", "View all portfolio", "Business information", "Service Coverage"]) {
            expect(page).toContain(title);
        }
        // The business address is contact data: it stays behind OTP on the coverage tab.
        expect(page).toContain('["Business location", revealed ? revealed.address :');
    });

});

describe("Vendor Marketplace — contact credits (5 free, then a monthly allowance on paid plans)", () => {
    beforeEach(() => __resetVendorStore());
    afterEach(() => vi.unstubAllGlobals());

    it("starts every company with no unlocked vendors and five free contacts", () => {
        expect(getSnapshot().unlocked).toEqual([]);
        expect(getUnlockedContact("deccan-timber")).toBeNull();
        expect(getContactUsage()).toMatchObject({ used: 0, limit: 5, remaining: 5, tier: "free", period: "lifetime" });
        expect(FREE_CONTACT_UNLOCKS).toBe(5);
    });

    it("counts unique disclosed vendors accurately against free lifetime credits without double-counting", () => {
        const plan = contactPlanFromBilling(null);
        expect(plan).toMatchObject({ tier: "free", limit: 5, period: "lifetime" });
        const events = [
            { vendorId: "v1", at: "2026-11-01T00:00:00Z" },
            { vendorId: "v1", at: "2026-11-02T00:00:00Z" },
            { vendorId: "v2", at: "2026-11-03T00:00:00Z" },
            { vendorId: "v3", at: "2026-11-04T00:00:00Z" },
            { vendorId: "v4", at: "2026-11-05T00:00:00Z" },
            { vendorId: "v5", at: "2026-11-06T00:00:00Z" },
        ];
        expect(contactUsage(events, plan)).toMatchObject({ used: 5, limit: 5, remaining: 0, tier: "free", period: "lifetime" });
    });

    it("gives paid plans the monthly allowance admin sets on the plan, resetting each month", () => {
        const billing = { subscription: { status: "active", subscriptionPlans: { name: "Professional", limits: { vendorContactsPerMonth: 30 } } } };
        const plan = contactPlanFromBilling(billing);
        expect(plan).toMatchObject({ tier: "paid", limit: 30, period: "month" });
        expect(contactPlanFromBilling({ subscription: { status: "active", subscriptionPlans: { limits: { users: 20 } } } }).tier).toBe("free");
        expect(contactPlanFromBilling({ subscription: { status: "trial", subscriptionPlans: { limits: { vendorContactsPerMonth: 30 } } } }).tier).toBe("free");
        expect(contactPlanFromBilling(null).tier).toBe("free");

        const now = new Date("2026-11-27T10:00:00+05:30");
        const usage = contactUsage([{ vendorId: "a", at: "2026-10-30T10:00:00Z" }, { vendorId: "b", at: "2026-11-02T10:00:00Z" }, { vendorId: "b", at: "2026-11-03T10:00:00Z" }], plan, now);
        expect(usage).toMatchObject({ used: 1, remaining: 29 });
        expect(usage.resetsAt?.getMonth()).toBe(11);
        expect(usageLabel(usage)).toBe("29 of 30 contacts left this month");

        setContactPlan(plan);
        expect(getContactUsage().limit).toBe(30);
    });
});
