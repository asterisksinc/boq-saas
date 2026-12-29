import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { applyTheme, isLightOnly, readStoredPreference, resolveTheme, storePreference, THEME_HEAD_SCRIPT, THEME_STORAGE_KEY, watchTheme } from "@/lib/theme";

function fakeWindow({ stored, systemDark = false, storageThrows = false, pathname = "/dashboard" }: { pathname?: string; stored?: string; systemDark?: boolean; storageThrows?: boolean } = {}) {
  const attributes: Record<string, string> = {};
  const store = new Map(stored === undefined ? [] : [[THEME_STORAGE_KEY, stored]]);
  const metas: Array<{ name?: string; content?: string }> = [];
  const listeners: Record<string, (event?: unknown) => void> = {};
  const media = {
    matches: systemDark,
    addEventListener: (_: string, fn: () => void) => { listeners.media = fn; },
    removeEventListener: () => { delete listeners.media; },
  };
  const window = {
    location: { pathname },
    matchMedia: () => media,
    localStorage: {
      getItem: (key: string) => { if (storageThrows) throw new Error("blocked"); return store.get(key) ?? null; },
      setItem: (key: string, value: string) => { if (storageThrows) throw new Error("blocked"); store.set(key, value); },
    },
    document: {
      documentElement: { setAttribute: (name: string, value: string) => { attributes[name] = value; } },
      head: { appendChild: (node: { name?: string }) => { metas.push(node); } },
      createElement: () => ({}),
      querySelector: () => null,
    },
    addEventListener: (name: string, fn: (event?: unknown) => void) => { listeners[name] = fn; },
    removeEventListener: (name: string) => { delete listeners[name]; },
  };
  return { window: window as unknown as Window, attributes, metas, listeners, media, store };
}

function runHeadScript(options: Parameters<typeof fakeWindow>[0]) {
  const fake = fakeWindow(options);
  const w = fake.window as unknown as Record<string, unknown>;
  vm.runInNewContext(THEME_HEAD_SCRIPT, { localStorage: w.localStorage, matchMedia: w.matchMedia, document: w.document, location: w.location });
  return fake;
}

describe("theme resolution", () => {
  it.each([
    ["system", false, "light"], ["system", true, "dark"],
    ["light", false, "light"], ["light", true, "light"],
    ["dark", false, "dark"], ["dark", true, "dark"],
  ] as const)("%s with system dark=%s resolves to %s", (preference, systemDark, expected) => {
    expect(resolveTheme(preference, systemDark)).toBe(expected);
  });

  it("treats a missing, invalid or unreadable stored value as system", () => {
    expect(readStoredPreference(fakeWindow().window)).toBe("system");
    expect(readStoredPreference(fakeWindow({ stored: "purple" }).window)).toBe("system");
    expect(readStoredPreference(fakeWindow({ storageThrows: true }).window)).toBe("system");
    expect(() => storePreference(fakeWindow({ storageThrows: true }).window, "dark")).not.toThrow();
  });
});

describe("head script", () => {
  it.each([
    [{}, "light"], [{ systemDark: true }, "dark"],
    [{ stored: "light", systemDark: true }, "light"], [{ stored: "dark" }, "dark"],
    [{ stored: "system", systemDark: true }, "dark"], [{ stored: "purple" }, "light"],
    [{ storageThrows: true, systemDark: true }, "dark"],
  ])("sets the same theme as the app for %o", (options, expected) => {
    const fake = runHeadScript(options);
    expect(fake.attributes["data-theme"]).toBe(expected);
    expect(applyTheme(fake.window, readStoredPreference(fake.window))).toBe(expected);
    expect(fake.metas[0].name).toBe("theme-color");
  });
});

describe("watching for changes", () => {
  it("reacts to the system only while the preference is system", () => {
    const fake = fakeWindow();
    const seen: string[] = [];
    let preference: "system" | "light" = "system";
    watchTheme(fake.window, () => preference, (next) => seen.push(next));
    fake.listeners.media();
    preference = "light";
    fake.listeners.media();
    expect(seen).toEqual(["system"]);
  });

  it("follows another tab, ignores other keys, and stops when told", () => {
    const fake = fakeWindow();
    const seen: string[] = [];
    const stop = watchTheme(fake.window, () => "system", (next) => seen.push(next));
    fake.listeners.storage({ key: THEME_STORAGE_KEY, newValue: "dark" });
    fake.listeners.storage({ key: "something-else", newValue: "light" });
    fake.listeners.storage({ key: THEME_STORAGE_KEY, newValue: null });
    stop();
    expect(seen).toEqual(["dark"]);
    expect(fake.listeners.storage).toBeUndefined();
    expect(fake.listeners.media).toBeUndefined();
  });
});

describe("light-only pages", () => {
  it.each(["/", "/pricing", "/blog/a-post", "/admin", "/admin/users"])("%s stays light even when dark is chosen", (pathname) => {
    const fake = runHeadScript({ stored: "dark", systemDark: true, pathname });
    expect(fake.attributes["data-theme"]).toBe("light");
    expect(applyTheme(fake.window, "dark")).toBe("light");
  });

  it.each(["/projects", "/templates/boq", "/login", "/help", "/client/dashboard", "/integrations"])("%s follows the choice", (pathname) => {
    expect(isLightOnly(pathname)).toBe(false);
    expect(runHeadScript({ stored: "dark", pathname }).attributes["data-theme"]).toBe("dark");
  });
});
