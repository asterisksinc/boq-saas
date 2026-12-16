"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthContext, AuthUser, getCurrentUser } from "@/lib/api/auth";
import { registerAuthFailureHandler } from "@/lib/api/client";
import { permissionsFor } from "@/lib/domain/permissions";

export type AuthState = {
    user: (AuthUser & { emailVerified?: boolean; status?: string }) | null;
    context: AuthContext | null;
    role: string | null;
    permissions: Record<string, boolean>;
    onboardingCompleted: boolean;
    loading: boolean;
    error: string | null;
    refreshAuth: () => Promise<AuthContext | null>;
    clearAuth: () => void;
};

const AuthReactContext = createContext<AuthState | null>(null);

const PUBLIC_PREFIXES = [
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
];

const AUTH_ENTRY_PATHS = ["/login", "/register"];

function isPublicOrSpecialRoute(pathname: string): boolean {
    if (pathname === "/") return true;
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return true;
    return PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`) || (prefix.endsWith("/") && pathname.startsWith(prefix)));
}

function isOnboardingComplete(ctx: AuthContext | null): boolean {
    if (!ctx?.onboarding || typeof ctx.onboarding !== "object") return false;
    const ob = ctx.onboarding as Record<string, unknown>;
    return (
        ob.status === "completed" ||
        ob.current_step === "complete" ||
        ob.current_step === "dashboard" ||
        ob.isCompleted === true
    );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const pathname = usePathname() || "/";
    const router = useRouter();
    const [context, setContext] = useState<AuthContext | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const clearAuth = useCallback(() => {
        setContext(null);
        setLoading(false);
    }, []);

    const refreshAuth = useCallback(async (): Promise<AuthContext | null> => {
        setLoading(true);
        try {
            const payload = await getCurrentUser();
            const ctx = (payload && typeof payload === "object" && "context" in payload && payload.context
                ? payload.context
                : payload) as unknown as AuthContext;
            setContext(ctx);
            setError(null);
            return ctx;
        } catch (err) {
            setContext(null);
            setError(err instanceof Error ? err.message : null);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refreshAuth();
    }, [refreshAuth]);

    useEffect(() => {
        return registerAuthFailureHandler(clearAuth);
    }, [clearAuth]);

    const user = useMemo(() => {
        const rawUser = (context?.user as (AuthUser & { emailVerified?: boolean; status?: string }) | undefined) ?? null;
        return rawUser && rawUser.id ? rawUser : null;
    }, [context]);

    const role = useMemo(() => {
        const membership = context?.membership as { role?: string } | undefined;
        return membership?.role ?? user?.role ?? null;
    }, [context, user]);

    const permissions = useMemo<Record<string, boolean>>(() => {
        const fromCtx = (context?.permissions as Record<string, boolean | undefined> | undefined) ?? {};
        const fallback = permissionsFor(role ?? "viewer");
        const merged: Record<string, boolean> = { ...fallback };
        for (const [k, v] of Object.entries(fromCtx)) {
            if (typeof v === "boolean") merged[k] = v;
        }
        return merged;
    }, [context, role]);

    const onboardingCompleted = useMemo(() => isOnboardingComplete(context), [context]);

    // Bootstrap routing after GET /api/v1/auth/me resolves
    useEffect(() => {
        if (loading || !user) return;
        if (role === "client" || role === "platform_admin") return;

        const isAuthEntry = AUTH_ENTRY_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
        const isVerifyPage = pathname === "/verify-email" || pathname.startsWith("/verify-email/");
        const isOnboardingPage = pathname === "/onboarding" || pathname.startsWith("/onboarding/");
        const isSpecialOrPublic = isPublicOrSpecialRoute(pathname);

        if (user.emailVerified === false) {
            if (!isVerifyPage && !isSpecialOrPublic) {
                const emailParam = user.email ? `?email=${encodeURIComponent(user.email)}` : "";
                router.replace(`/verify-email${emailParam}`);
            }
            return;
        }

        const isDeferred =
            typeof window !== "undefined" &&
            window.sessionStorage.getItem("onboarding_deferred") === "true";

        if (isAuthEntry) {
            router.replace(!onboardingCompleted && !isDeferred ? "/onboarding" : "/dashboard");
            return;
        }

        if (!isSpecialOrPublic && !isVerifyPage) {
            if (!onboardingCompleted && !isDeferred && pathname === "/dashboard") {
                router.replace("/onboarding");
            } else if (onboardingCompleted && isOnboardingPage) {
                router.replace("/dashboard");
            }
        }
    }, [loading, user, role, onboardingCompleted, pathname, router]);

    const value = useMemo<AuthState>(
        () => ({
            user,
            context,
            role,
            permissions,
            onboardingCompleted,
            loading,
            error,
            refreshAuth,
            clearAuth,
        }),
        [user, context, role, permissions, onboardingCompleted, loading, error, refreshAuth, clearAuth]
    );

    return <AuthReactContext.Provider value={value}>{children}</AuthReactContext.Provider>;
}

export function useOptionalAuth(): AuthState | null {
    return useContext(AuthReactContext);
}

export function useAuth(): AuthState {
    const ctx = useContext(AuthReactContext);
    if (!ctx) {
        throw new Error("useAuth must be used within AuthProvider.");
    }
    return ctx;
}
