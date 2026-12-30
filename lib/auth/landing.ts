import { safeNextPath } from "@/lib/auth/next-path";

export type LandingInput = {
  role?: string | null;
  next?: string | null;
  onboardingComplete?: boolean;
  /** The person's own choice in Settings, such as "dashboard" or "/projects". */
  preferred?: string | null;
};

const under = (path: string | null, root: string) => Boolean(path && (path === root || path.startsWith(`${root}/`)));

/** Where a person goes after signing in. Clients and platform admins never enter the studio onboarding. */
export function landingPath({ role, next, onboardingComplete, preferred }: LandingInput): string {
  const path = safeNextPath(next);
  if (role === "client") return path && under(path, "/client") ? path : "/client/dashboard";
  if (role === "platform_admin") return path && under(path, "/admin") ? path : "/admin";
  if (!onboardingComplete) return "/onboarding";
  if (path && !under(path, "/admin") && !under(path, "/client")) return path;
  if (!preferred) return "/dashboard";
  return safeNextPath(preferred.startsWith("/") ? preferred : `/${preferred.toLowerCase()}`) ?? "/dashboard";
}
