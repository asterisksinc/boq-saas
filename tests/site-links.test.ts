import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SITE_ROUTES } from "../lib/site/routes";
import { isPublicPage } from "../lib/public-routes";

const root = process.cwd();
const walk = (dir: string): string[] =>
  readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    return statSync(join(root, path)).isDirectory() ? walk(path) : /\.tsx?$/.test(name) ? [path] : [];
  });

describe("Public website routes", () => {
  it("lists each public page once, and each is open without signing in", () => {
    expect(new Set(SITE_ROUTES).size).toBe(SITE_ROUTES.length);
    for (const route of SITE_ROUTES) expect(isPublicPage(route), route).toBe(true);
  });

  it("has a page file for every listed route", () => {
    const dynamic = ["/features/", "/solutions/", "/connect/", "/blog/", "/guides/"];
    for (const route of SITE_ROUTES) {
      const parent = dynamic.find((prefix) => route.startsWith(prefix));
      const file = join(root, "app", route, "page.tsx");
      expect(existsSync(file) || (parent !== undefined && existsSync(join(root, "app", parent, "[slug]", "page.tsx"))), route).toBe(true);
    }
  });

  it("only links to pages that exist", () => {
    const known = new Set([...SITE_ROUTES, "/login", "/register"]);
    const files = [...walk("components/home"), ...walk("components/site"), ...walk("lib/marketing"), "app/page.tsx", ...["product", "about", "pricing", "features", "solutions", "connect", "contact"].flatMap((d) => walk(join("app", d)))];
    for (const file of files) {
      for (const [, href] of readFileSync(join(root, file), "utf8").matchAll(/(?:href=|href: |Href: )"([^"]*)"/g)) {
        expect(href, `${file} has an empty link`).not.toBe("#");
        const path = href.split("#")[0];
        if (path.startsWith("/")) expect(known.has(path), `${file} links to ${href}`).toBe(true);
      }
    }
  });
});
