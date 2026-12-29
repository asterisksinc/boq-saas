"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useOptionalAuth } from "@/components/AuthProvider";
import { getUserPreferences } from "@/lib/api/auth";
import {
    applyTheme,
    DARK_ENABLED,
    isPreference,
    readStoredPreference,
    ResolvedTheme,
    storePreference,
    ThemePreference,
    watchTheme,
} from "@/lib/theme";

type ThemeState = {
    preference: ThemePreference;
    resolved: ResolvedTheme;
    /** Applies and remembers on this device. Saving to the account is the caller's job. */
    setPreference: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeState>({ preference: "light", resolved: "light", setPreference: () => {} });

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const userId = useOptionalAuth()?.user?.id;
    const pathname = usePathname();
    const [preference, setState] = useState<ThemePreference>("system");
    const [resolved, setResolved] = useState<ResolvedTheme>("light");
    const current = useRef<ThemePreference>("system");
    const changes = useRef(0);

    const apply = useCallback((next: ThemePreference) => {
        current.current = next;
        setState(next);
        setResolved(applyTheme(window, next));
    }, []);

    const setPreference = useCallback((next: ThemePreference) => {
        changes.current += 1;
        // Transition only for a change the person makes, never on load.
        const root = document.documentElement;
        root.classList.add("theme-changing");
        window.setTimeout(() => root.classList.remove("theme-changing"), 200);
        storePreference(window, next);
        apply(next);
    }, [apply]);

    useEffect(() => {
        if (!DARK_ENABLED) return;
        apply(readStoredPreference(window));
        return watchTheme(window, () => current.current, apply);
    }, [apply]);

    // Moving between the light-only website and the app can change the theme without a reload.
    useEffect(() => {
        if (DARK_ENABLED) apply(current.current);
    }, [pathname, apply]);

    // The account wins over this device, unless the person changes the theme while it is loading.
    useEffect(() => {
        if (!DARK_ENABLED || !userId) return;
        const before = changes.current;
        let cancelled = false;
        getUserPreferences()
            .then(({ theme }) => {
                if (cancelled || changes.current !== before || !isPreference(theme)) return;
                storePreference(window, theme);
                apply(theme);
            })
            .catch(() => {
                // Offline or signed out: keep what this device has.
            });
        return () => {
            cancelled = true;
        };
    }, [userId, apply]);

    const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference]);
    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
