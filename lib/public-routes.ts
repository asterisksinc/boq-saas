// Public marketing pages that anyone can open without signing in. Used by the client-side auth checks
// (components/AuthProvider.tsx and lib/api/client.ts). middleware.ts keeps its own server-side list; keep them in sync.

export const PUBLIC_PREFIXES = [
    "/about",
    "/acceptable-use-policy",
    "/auth/",
    "/book-a-demo",
    "/client",
    "/client-portal",
    "/connect",
    "/contact",
    "/cookie-policy",
    "/data-processing",
    "/features",
    "/forgot-password",
    "/invite/",
    "/pricing",
    "/privacy-policy",
    "/product",
    "/refund-policy",
    "/reset-password",
    "/security",
    "/solutions",
    "/terms-of-service",
    "/vendor-marketplace",
    // Resources
    "/resources",
    "/blog",
    "/guides",
    "/boq-templates",
    "/costing-templates",
    "/product-updates",
    "/help-center",
    "/faqs",
];

/** True for the home page and any page under a public prefix (the prefix itself or its sub-paths). */
export function isPublicPage(pathname: string): boolean {
    if (pathname === "/") return true;
    return PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`) || (prefix.endsWith("/") && pathname.startsWith(prefix)));
}

/** Public pages that still belong to an account: sign-in helpers, invitations and the client area. */
const ACCOUNT_PREFIXES = ["/auth", "/client", "/forgot-password", "/invite", "/reset-password"];

/** True for public website pages, which never read the signed-in user. AuthProvider skips its session request there. */
export function isWebsitePage(pathname: string): boolean {
    return isPublicPage(pathname) && !ACCOUNT_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
