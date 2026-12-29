// Theme preference and how it becomes light or dark. Rules are documented in docs/dark-mode/ENGINE.md.
export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

/** Dark stays off until every screen is converted. */
export const DARK_ENABLED = process.env.NEXT_PUBLIC_DARK_MODE === "1";
export const THEME_STORAGE_KEY = "rvyo-theme";
export const DEFAULT_PREFERENCE: ThemePreference = DARK_ENABLED ? "system" : "light";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const CHROME_COLOUR: Record<ResolvedTheme, string> = { light: "#ffffff", dark: "#0a1220" };

/** Public website and admin pages are designed for light only. */
const LIGHT_ONLY = "^/($|(about|acceptable-use-policy|admin|blog|book-a-demo|boq-templates|case-studies|connect|contact|cookie-policy|costing-templates|data-processing|faqs|features|guides|help-center|pricing|privacy-policy|product|product-updates|refund-policy|resources|security|solutions|terms-of-service|vendor-marketplace)(/|$))";
const LIGHT_ONLY_PATTERN = new RegExp(LIGHT_ONLY);
export const isLightOnly = (pathname: string) => LIGHT_ONLY_PATTERN.test(pathname);

export const isPreference = (value: unknown): value is ThemePreference =>
    value === "light" || value === "dark" || value === "system";

export const resolveTheme = (preference: ThemePreference, systemDark: boolean): ResolvedTheme =>
    preference === "system" ? (systemDark ? "dark" : "light") : preference;

/** Storage can throw (private mode, blocked cookies); the theme must still work. */
export function readStoredPreference(win: Window): ThemePreference {
    try {
        const value = win.localStorage.getItem(THEME_STORAGE_KEY);
        return isPreference(value) ? value : "system";
    } catch {
        return "system";
    }
}

export function storePreference(win: Window, preference: ThemePreference) {
    try {
        win.localStorage.setItem(THEME_STORAGE_KEY, preference);
    } catch {
        // The account copy still applies after sign-in.
    }
}

export function applyTheme(win: Window, preference: ThemePreference): ResolvedTheme {
    const resolved = isLightOnly(win.location.pathname) ? "light" : resolveTheme(preference, win.matchMedia(DARK_QUERY).matches);
    win.document.documentElement.setAttribute("data-theme", resolved);
    win.document.querySelector('meta[name="theme-color"]')?.setAttribute("content", CHROME_COLOUR[resolved]);
    return resolved;
}

/** Follows the system setting and other tabs. Returns a function that stops listening. */
export function watchTheme(win: Window, preference: () => ThemePreference, onChange: (next: ThemePreference) => void) {
    const media = win.matchMedia(DARK_QUERY);
    const onSystem = () => {
        if (preference() === "system") onChange("system");
    };
    const onStorage = (event: StorageEvent) => {
        if (event.key === THEME_STORAGE_KEY && isPreference(event.newValue)) onChange(event.newValue);
    };
    media.addEventListener("change", onSystem);
    win.addEventListener("storage", onStorage);
    return () => {
        media.removeEventListener("change", onSystem);
        win.removeEventListener("storage", onStorage);
    };
}

/** Runs in <head> before first paint, so it repeats readStoredPreference and applyTheme in plain script. */
export const THEME_HEAD_SCRIPT = `(function(){var p="system";try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");if(s==="light"||s==="dark")p=s}catch(e){}var d=p==="dark"||(p==="system"&&matchMedia("${DARK_QUERY}").matches);if(new RegExp(${JSON.stringify(LIGHT_ONLY)}).test(location.pathname))d=false;var t=d?"dark":"light";document.documentElement.setAttribute("data-theme",t);var m=document.createElement("meta");m.name="theme-color";m.content=d?"${CHROME_COLOUR.dark}":"${CHROME_COLOUR.light}";document.head.appendChild(m)})()`;
