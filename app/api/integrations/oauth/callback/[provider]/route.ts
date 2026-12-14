import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { encryptIntegrationSecret, exchangeGoogleCode, exchangeMetaCode, getStoredIntegrationCredentials, google } from "@/lib/integrations/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const provider = (await params).provider;
  const code = request.nextUrl.searchParams.get("code"); const state = request.nextUrl.searchParams.get("state"); const error = request.nextUrl.searchParams.get("error");
  if (error || !code || !state) return NextResponse.json({ error: error || "OAuth code and state are required." }, { status: 400 });
  const db = createSupabaseAdminClient(); const hash = createHash("sha256").update(state).digest("hex");
  const { data: oauth } = await db.from("integration_oauth_states").select("*").eq("state_hash", hash).eq("provider", provider).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (!oauth) return NextResponse.json({ error: "OAuth state is invalid or expired." }, { status: 400 });
  try {
    const credentials = await getStoredIntegrationCredentials(db, String(oauth.workspace_id || ""), String(oauth.created_by || ""));
    const token =
      provider === "meta_lead_ads"
        ? await exchangeMetaCode(code, oauth.redirect_uri, credentials)
        : await exchangeGoogleCode(code, oauth.redirect_uri, credentials);
    const config: Record<string, unknown> = { accessToken: encryptIntegrationSecret(String(token.access_token)), refreshToken: token.refresh_token ? encryptIntegrationSecret(String(token.refresh_token)) : undefined, expiresAt: token.expires_in ? Date.now() + Number(token.expires_in) * 1000 : null };
    if (provider === "email") { const profile = await google("/oauth2/v2/userinfo", String(token.access_token)); config.email = profile.email; config.displayName = profile.name || null; }
    if (provider === "google_ads") { config.customerId = request.nextUrl.searchParams.get("customerId") || process.env.GOOGLE_ADS_CUSTOMER_ID || null; }
    const providerName = provider === "email" ? "Gmail Automation" : provider === "meta_lead_ads" ? "Meta Lead Ads" : "Google Ads Lead Form Assets";
    const values = { provider, name: providerName, status: "connected", config, connected_at: new Date().toISOString(), updated_at: new Date().toISOString(), created_by: oauth.created_by };
    let saved = false;
    if (oauth.integration_id) { const result = await db.from("integrations").update(values).eq("id", oauth.integration_id).eq("workspace_id", oauth.workspace_id); saved = !result.error; }
    if (!saved) { const result = await db.from("integrations").upsert({ ...values, workspace_id: oauth.workspace_id }, { onConflict: "workspace_id,provider" }); saved = !result.error; }
    await db.from("integration_oauth_states").delete().eq("id", oauth.id);
    if (!saved) throw new Error("Could not save integration connection");
    const returnUrl = `${process.env.APP_URL || request.nextUrl.origin}/settings/integrations?connected=${encodeURIComponent(provider)}`;
    return NextResponse.redirect(returnUrl);
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "OAuth connection failed." }, { status: 502 }); }
}
