import { describe, expect, it } from "vitest";
import { FEATURE_CARDS, featureHref } from "../lib/marketing/features";
import { RESOURCE_SECTIONS } from "../lib/marketing/resources";
import { SOLUTION_DETAILS, SOLUTION_SLUGS } from "../lib/marketing/solutions";
import { isMenu, NAVIGATION, type NavMenu } from "../lib/site/navigation";
import { SITE_ROUTES } from "../lib/site/routes";

const menus = NAVIGATION.filter(isMenu);
const hrefs = (menu: NavMenu) => [...menu.columns.flatMap((c) => c.items.map((i) => i.href)), menu.feature?.href, menu.footer?.href].filter(Boolean) as string[];
const byId = (id: NavMenu["id"]) => menus.find((menu) => menu.id === id)!;

describe("Header navigation", () => {
  it("links only to real pages", () => {
    for (const entry of NAVIGATION) for (const href of isMenu(entry) ? hrefs(entry) : [entry.href]) expect(SITE_ROUTES, href).toContain(href);
  });

  it("gives every link a one-line description", () => {
    for (const item of menus.flatMap((m) => m.columns.flatMap((c) => c.items))) {
      expect(item.text.length, item.label).toBeGreaterThan(5);
      expect(item.text.length, item.label).toBeLessThan(40);
    }
  });

  it("covers every feature, solution and resource page", () => {
    for (const card of FEATURE_CARDS) if (card.slug) expect(hrefs(byId("features")), card.name).toContain(featureHref(card.slug));
    for (const slug of SOLUTION_SLUGS) {
      const item = byId("solutions").columns[0].items.find((i) => i.href === `/solutions/${slug}`);
      expect(item?.label).toBe(SOLUTION_DETAILS[slug].name);
    }
    for (const section of RESOURCE_SECTIONS) expect(hrefs(byId("resources"))).toContain(section.href);
  });
});
