/** Set to "0" when the person unticks "Keep me signed in". It is a session cookie, so it ends together with the sign-in. */
export const REMEMBER_COOKIE = "ryvo-remember";

/** Without "Keep me signed in", drops the lifetime from session cookies so they end when the browser closes. */
export function sessionCookieOptions<T extends { maxAge?: number; expires?: unknown }>(options: T, remember: string | undefined): T {
  if (remember !== "0" || !options?.maxAge) return options;
  const { maxAge: _maxAge, expires: _expires, ...rest } = options;
  return rest as T;
}

export function saveRememberChoice(remember: boolean) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${REMEMBER_COOKIE}=${remember ? "1" : "0"}; Path=/; SameSite=Lax${secure}`;
}
