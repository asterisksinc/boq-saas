import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FEATURE_CARDS } from "../lib/marketing/features";
import { ABOUT_FEATURES, MODULE_PAGES, modulePath } from "../lib/marketing/modules";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const routeFile = (path: string) => join("app", path, "page.tsx");

describe("Module pages (Moodboards, Vendor Marketplace, Client Portal)", () => {
  it("has a route for every module page", () => {
    for (const page of Object.values(MODULE_PAGES)) {
      expect(page.path).toBe(modulePath[page.slug]);
      expect(existsSync(join(process.cwd(), routeFile(page.path)))).toBe(true);
      expect(read(routeFile(page.path))).toContain(`MODULE_PAGES["${page.slug}"]`);
    }
  });

  it("keeps the copy structure from the doc", () => {
    for (const page of Object.values(MODULE_PAGES)) {
      expect(page.problem.cards).toHaveLength(3);
      expect(page.bento.cards).toHaveLength(page.slug === "vendor-marketplace" ? 4 : 5);
      expect(page.showcase.points).toHaveLength(3);
      expect(page.faq.items).toHaveLength(page.slug === "vendor-marketplace" ? 7 : 8);
    }
    expect(MODULE_PAGES["client-portal"].steps?.steps).toHaveLength(7);
    expect(MODULE_PAGES["client-portal"].flow?.steps).toHaveLength(5);
    expect(MODULE_PAGES["client-portal"].audience.cards).toHaveLength(6);
    expect(MODULE_PAGES["vendor-marketplace"].integrations?.items).toHaveLength(6);
  });

  it("links the Mood Boards card on the Features page", () => {
    expect(FEATURE_CARDS.find((c) => c.name === "Mood Boards")?.href).toBe(modulePath["mood-boards"]);
  });

  it("is public and in the footer", () => {
    const middleware = read("middleware.ts");
    for (const path of ["/about", "/vendor-marketplace", "/client-portal"]) expect(middleware).toContain(`"${path}"`);
    const footer = read("components/home/MarketingBlocks.tsx");
    for (const item of ["Vendor Marketplace", "Mood Board Generator", "Client Portal", "About RVYO"]) expect(footer).toContain(`"${item}"`);
  });
});

describe("About page", () => {
  it("uses the About copy and leaves out placeholder metrics", () => {
    const page = read("app/about/page.tsx");
    expect(page).toContain("Built to help design businesses run with clarity.");
    expect(page).toContain("Run your design business with clarity.");
    expect(page).not.toContain("X,XXX");
    expect(ABOUT_FEATURES).toHaveLength(5);
  });
});
