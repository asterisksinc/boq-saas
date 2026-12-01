import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null, origin: string) {
  if (!value?.startsWith("/") || value.startsWith("//") || value.includes("\\")) return null;
  try {
    const parsed = new URL(value, origin);
    return parsed.origin === origin ? `${parsed.pathname}${parsed.search}${parsed.hash}` : null;
  } catch {
    return null;
  }
}

function isConfiguredPlatformAdmin(email: string | undefined) {
  if (!email) return false;
  return (process.env.PLATFORM_ADMIN_EMAILS || "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

export async function GET(request: NextRequest) {
  const source = request.nextUrl.searchParams.get("source") === "signup" ? "signup" : "login";
  const nextPath = safeNextPath(request.nextUrl.searchParams.get("next"), request.nextUrl.origin);
  const errorUrl = new URL(source === "signup" ? "/register" : "/login", request.nextUrl.origin);
  errorUrl.searchParams.set("authError", "google");

  const code = request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(errorUrl);

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    const user = data.user;
    if (error || !user) return NextResponse.redirect(errorUrl);

    const appRole = typeof user.app_metadata?.role === "string" ? user.app_metadata.role : "";
    const userRole = typeof user.user_metadata?.role === "string" ? user.user_metadata.role : "";
    const email = user.email || undefined;
    const isAdmin = [appRole, userRole].some((role) => role === "admin" || role === "platform_admin")
      || isConfiguredPlatformAdmin(email);
    const isClient = appRole === "client" || userRole === "client";

    // Google supplies profile fields under its own metadata keys. Copy them into
    // the app profile only when it has no name/avatar yet.
    const metadata = user.user_metadata || {};
    const googleName = [metadata.display_name, metadata.full_name, metadata.name]
      .find((value): value is string => typeof value === "string" && value.trim().length > 0)?.trim();
    const googleAvatar = [metadata.avatar_url, metadata.picture]
      .find((value): value is string => typeof value === "string" && value.trim().length > 0)?.trim();
    if (googleName || googleAvatar) {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("display_name, avatar_url")
        .eq("user_id", user.id)
        .maybeSingle();
      const updates: { display_name?: string; avatar_url?: string } = {};
      if (!profile?.display_name && googleName) updates.display_name = googleName.slice(0, 120);
      if (!profile?.avatar_url && googleAvatar) updates.avatar_url = googleAvatar;
      if (Object.keys(updates).length) {
        await supabase.from("user_profiles").update(updates).eq("user_id", user.id);
      }
    }

    let destination: string;
    if (isClient) {
      destination = nextPath?.startsWith("/client/") ? nextPath : "/client/dashboard";
    } else if (isAdmin) {
      destination = nextPath?.startsWith("/admin/") ? nextPath : "/admin";
    } else {
      const { data: context } = await supabase.rpc("get_current_context");
      const onboarding = (context as { onboarding?: Record<string, unknown> } | null)?.onboarding;
      const onboardingComplete = onboarding?.status === "completed"
        || onboarding?.is_completed === true
        || onboarding?.isCompleted === true
        || onboarding?.current_step === "complete";
      if (!onboardingComplete) {
        destination = "/onboarding";
      } else {
        destination = nextPath && !nextPath.startsWith("/admin/") && !nextPath.startsWith("/client/")
          ? nextPath
          : "/dashboard";
      }
    }

    if (!isClient && !isAdmin) {
      await supabase.rpc("write_audit", { p_action: "auth.google.succeeded" });
    }

    return NextResponse.redirect(new URL(destination, request.nextUrl.origin));
  } catch {
    return NextResponse.redirect(errorUrl);
  }
}
