export const DRAFT_STORAGE_KEY = "boq-saas:mood-boards:draft:v1";

const inMemoryDrafts: Record<string, unknown> = {};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/** Drafts are kept per workspace and user; no scope means the older shared key. */
function draftKey(scope?: string): string {
  return scope ? `${DRAFT_STORAGE_KEY}:${scope}` : DRAFT_STORAGE_KEY;
}

/** Returns false when the browser refused to store the draft (for example, storage full). */
export function saveDraftMoodBoard(data: unknown, scope?: string): boolean {
  if (!isBrowser()) {
    inMemoryDrafts[draftKey(scope)] = data;
    return true;
  }
  try {
    window.localStorage.setItem(draftKey(scope), JSON.stringify(data));
    return true;
  } catch (err) {
    console.error("Failed to save mood board draft:", err);
    return false;
  }
}

export function loadDraftMoodBoard<T = any>(scope?: string): T | null {
  if (!isBrowser()) {
    return (inMemoryDrafts[draftKey(scope)] as T) ?? null;
  }
  try {
    const raw = window.localStorage.getItem(draftKey(scope));
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function clearDraftMoodBoard(scope?: string): void {
  if (!isBrowser()) {
    delete inMemoryDrafts[draftKey(scope)];
    return;
  }
  try {
    window.localStorage.removeItem(draftKey(scope));
  } catch {
    // ignore
  }
}
