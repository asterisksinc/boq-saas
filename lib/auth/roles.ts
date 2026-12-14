export interface RoleBearingUser {
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
}

/**
 * Platform-wide admin verification.
 * Only server-controlled `app_metadata.role` and the explicit `PLATFORM_ADMIN_EMAILS`
 * allowlist are trusted — never client-writable `user_metadata.role`.
 */
export function isPlatformAdminUser(user: RoleBearingUser | null | undefined): boolean {
  if (!user) return false;
  const configuredEmails = (process.env.PLATFORM_ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const email = user.email?.toLowerCase();
  const appRole = user.app_metadata?.role;
  return (
    appRole === "admin" ||
    appRole === "platform_admin" ||
    (Boolean(email) && configuredEmails.includes(email!))
  );
}

/**
 * Client portal persona verification.
 * Only server-controlled `app_metadata.role` is trusted.
 */
export function isClientPortalUser(user: RoleBearingUser | null | undefined): boolean {
  return user?.app_metadata?.role === "client";
}
