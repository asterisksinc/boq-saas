"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getDashboardOverview } from "@/lib/api/auth";
import { useOptionalAuth } from "./AuthProvider";

type PermissionMap = Record<string, boolean>;

type PermissionsContextValue = {
    permissions: PermissionMap;
    loading: boolean;
    error: string | null;
    can: (permission: string) => boolean;
    refresh: () => Promise<void>;
};

const PermissionsContext = createContext<PermissionsContextValue | null>(null);

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
    const auth = useOptionalAuth();
    const [fallbackPermissions, setFallbackPermissions] = useState<PermissionMap>({});
    const [fallbackLoading, setFallbackLoading] = useState(!auth);
    const [fallbackError, setFallbackError] = useState<string | null>(null);

    const refresh = async () => {
        if (auth) {
            await auth.refreshAuth();
            return;
        }
        setFallbackLoading(true);
        try {
            const overview = await getDashboardOverview();
            const nextPermissions = Object.entries(overview.permissions ?? {}).reduce<PermissionMap>((result, [key, enabled]) => {
                if (enabled !== undefined) result[key] = enabled;
                return result;
            }, {});
            setFallbackPermissions(nextPermissions);
            setFallbackError(null);
        } catch (reason) {
            setFallbackPermissions({});
            setFallbackError(reason instanceof Error ? reason.message : "Permissions could not be loaded.");
        } finally {
            setFallbackLoading(false);
        }
    };

    useEffect(() => {
        if (!auth) {
            void refresh();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [Boolean(auth)]);

    const value = useMemo<PermissionsContextValue>(() => {
        const permissions = auth ? auth.permissions : fallbackPermissions;
        const loading = auth ? auth.loading : fallbackLoading;
        const error = auth ? auth.error : fallbackError;
        return {
            permissions,
            loading,
            error,
            can: (permission) => permissions[permission] === true,
            refresh,
        };
    }, [auth, fallbackPermissions, fallbackLoading, fallbackError]);

    return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>;
}

export function usePermissions() {
    const context = useContext(PermissionsContext);
    if (!context) {
        throw new Error("usePermissions must be used within PermissionsProvider.");
    }
    return context;
}
