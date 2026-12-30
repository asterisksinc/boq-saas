import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { REMEMBER_COOKIE, sessionCookieOptions } from "@/lib/auth/remember";
import { isClientPortalUser, isPlatformAdminUser } from "@/lib/auth/roles";

const publicPaths = new Set([
    "/",
    "/login",
    "/register",
    "/verify-email",
    "/auth/callback",
    "/forgot-password",
    "/reset-password",
    "/pricing",
    "/acceptable-use-policy",
    "/cookie-policy",
    "/data-processing",
    "/privacy-policy",
    "/refund-policy",
    "/security",
    "/features",
    "/product",
    "/about",
    "/vendor-marketplace",
    "/client-portal",
    "/book-a-demo",
    "/contact",
    "/terms-of-service",
    "/resources",
    "/blog",
    "/guides",
    "/boq-templates",
    "/costing-templates",
    "/product-updates",
    "/help-center",
    "/faqs",
]);

function isPublicPath(pathname: string) {
    return (
        publicPaths.has(pathname) ||
        pathname === "/connect" ||
        pathname.startsWith("/connect/") ||
        pathname.startsWith("/features/") ||
        pathname.startsWith("/solutions/") ||
        pathname.startsWith("/blog/") ||
        pathname.startsWith("/guides/") ||
        pathname.startsWith("/invite/") ||
        pathname.startsWith("/client/invitation") ||
        pathname.startsWith("/client/create-account")
    );
}

function isPlatformAdmin(user: { email?: string | null; app_metadata?: Record<string, unknown> }) {
    return isPlatformAdminUser(user);
}

function isClientUser(user: { app_metadata?: Record<string, unknown> }) {
    return isClientPortalUser(user);
}

function isPublicClientPath(pathname: string) {
    return pathname.startsWith("/client/invitation") || pathname.startsWith("/client/create-account");
}

export async function middleware(request: NextRequest) {
    let response = NextResponse.next({ request });
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookies: {
                getAll: () => request.cookies.getAll(),
                setAll: (cookies) => {
                    cookies.forEach(({ name, value, options }) => request.cookies.set(name, value));
                    response = NextResponse.next({ request });
                    cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, sessionCookieOptions(options, request.cookies.get(REMEMBER_COOKIE)?.value)));
                },
            },
        },
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user && !isPublicPath(request.nextUrl.pathname)) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = "/login";
        loginUrl.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
        return NextResponse.redirect(loginUrl);
    }

    if (user && request.nextUrl.pathname.startsWith("/client/") && !isPublicClientPath(request.nextUrl.pathname)) {
        if (!isClientUser(user)) {
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }
    }

    const pathname = request.nextUrl.pathname;
    const isWorkspaceRoute = [
        "/dashboard",
        "/onboarding",
        "/projects",
        "/boqs",
        "/costs",
        "/proposals",
        "/documents",
        "/invoices",
        "/payments",
        "/expenses",
        "/activities",
        "/analytics",
        "/leads",
        "/mood-boards",
        "/vendors",
        "/templates",
        "/integrations",
        "/billing",
        "/settings",
        "/help",
    ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

    if (user && isWorkspaceRoute && isClientUser(user)) {
        return NextResponse.redirect(new URL("/client/dashboard", request.url));
    }

    if (user && (pathname === "/admin" || pathname.startsWith("/admin/"))) {
        if (isClientUser(user)) {
            return NextResponse.redirect(new URL("/client/dashboard", request.url));
        }
        if (!isPlatformAdmin(user)) {
            return NextResponse.redirect(new URL("/dashboard", request.url));
        }
    }

    if (user && (request.nextUrl.pathname === "/dashboard" || request.nextUrl.pathname.startsWith("/dashboard/")) && isPlatformAdmin(user)) {
        return NextResponse.redirect(new URL("/admin", request.url));
    }

    if (user && (request.nextUrl.pathname === "/login" || request.nextUrl.pathname === "/register")) {
        const redirectPath = isClientUser(user) ? "/client/dashboard" : isPlatformAdmin(user) ? "/admin" : "/dashboard";
        return NextResponse.redirect(new URL(redirectPath, request.url));
    }

    return response;
}

export const config = {
    matcher: [
        "/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|assets|figma).*)",
    ],
};
