export const DRAFT_STORAGE_KEY = "boq-saas:mood-boards:draft:v1";

let inMemoryDraft: unknown = null;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function saveDraftMoodBoard(data: unknown): void {
  if (!isBrowser()) {
    inMemoryDraft = data;
    return;
  }
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("Failed to save mood board draft:", err);
  }
}

export function loadDraftMoodBoard<T = any>(): T | null {
  if (!isBrowser()) {
    return (inMemoryDraft as T) ?? null;
  }
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function clearDraftMoodBoard(): void {
  if (!isBrowser()) {
    inMemoryDraft = null;
    return;
  }
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}
