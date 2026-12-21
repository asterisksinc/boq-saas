import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BLOG_CATEGORIES, BLOG_POSTS, GUIDES, readMinutes } from "../lib/marketing/articles";
import { isPublicPage } from "../lib/public-routes";
import { BOQ_TEMPLATES, BOQ_TEMPLATE_TYPES, CASE_STUDIES, FAQ_GROUPS, HELP_TOPICS, PRODUCT_UPDATES, RESOURCE_SECTIONS } from "../lib/marketing/resources";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

const PAGES = ["/resources", "/blog", "/guides", "/boq-templates", "/costing-templates", "/case-studies", "/product-updates", "/help-center", "/faqs"];

describe("Resources pages", () => {
  it("has a route for every page in the footer's Resources column", () => {
    for (const path of PAGES) expect(existsSync(join(process.cwd(), "app", path, "page.tsx"))).toBe(true);
    expect(existsSync(join(process.cwd(), "app/blog/[slug]/page.tsx"))).toBe(true);
    expect(existsSync(join(process.cwd(), "app/guides/[slug]/page.tsx"))).toBe(true);
  });

  it("is public on the server and in the browser", () => {
    const middleware = read("middleware.ts");
    for (const path of PAGES) {
      expect(middleware).toContain(`"${path}"`);
      expect(isPublicPage(path)).toBe(true);
    }
    expect(middleware).toContain('pathname.startsWith("/blog/")');
    expect(middleware).toContain('pathname.startsWith("/guides/")');
    expect(isPublicPage(`/blog/${BLOG_POSTS[0].slug}`)).toBe(true);
    expect(isPublicPage(`/guides/${GUIDES[0].slug}`)).toBe(true);
  });

  it("keeps app pages private", () => {
    for (const path of ["/dashboard", "/leads", "/projects/1", "/help", "/templates", "/settings"]) expect(isPublicPage(path)).toBe(false);
  });

  it("links every footer Resources item", () => {
    const footer = read("components/home/MarketingBlocks.tsx");
    for (const path of PAGES) expect(footer).toContain(`"${path}"`);
  });

  it("has well-formed articles", () => {
    for (const article of [...BLOG_POSTS, ...GUIDES]) {
      expect(article.slug).toMatch(/^[a-z0-9-]+$/);
      expect(article.body.some((block) => "h2" in block)).toBe(true);
      expect(readMinutes(article)).toBeGreaterThanOrEqual(2);
    }
    for (const post of BLOG_POSTS) expect(BLOG_CATEGORIES).toContain(post.category);
    expect(new Set([...BLOG_POSTS, ...GUIDES].map((a) => a.slug)).size).toBe(BLOG_POSTS.length + GUIDES.length);
  });

  it("covers every section on the hub and keeps template data complete", () => {
    expect(RESOURCE_SECTIONS.map((s) => s.href).sort()).toEqual(PAGES.filter((p) => p !== "/resources").sort());
    for (const template of BOQ_TEMPLATES) {
      expect(BOQ_TEMPLATE_TYPES).toContain(template.type);
      expect(template.sections.length).toBeGreaterThan(0);
      expect(template.sample.length).toBeGreaterThan(0);
    }
    expect(HELP_TOPICS.every((t) => t.articles.length > 0)).toBe(true);
    expect(FAQ_GROUPS.every((g) => g.items.length > 0)).toBe(true);
    expect(PRODUCT_UPDATES.length).toBeGreaterThan(0);
  });

  it("shows no placeholder customer stories", () => {
    // Case studies stay empty until real, approved stories exist; the page shows a "coming soon" state instead.
    expect(CASE_STUDIES).toEqual([]);
    expect(read("app/case-studies/page.tsx")).toContain("CASE_STUDIES.length");
  });
});
