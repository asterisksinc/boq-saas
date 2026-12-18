import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

const secret = () => {
  const configured =
    process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY?.trim() ||
    process.env.AUTH_OTP_SECRET?.trim();
  if (!configured) {
    if (process.env.VITEST || process.env.NODE_ENV === "test") {
      return createHash("sha256").update("vitest-ephemeral-integration-key").digest();
    }
    throw new Error(
      "INTEGRATION_TOKEN_ENCRYPTION_KEY (or AUTH_OTP_SECRET) environment variable is required to encrypt or decrypt integration credentials."
    );
  }
  return createHash("sha256").update(configured).digest();
};
export function encryptIntegrationSecret(value: string) {
  const iv = randomBytes(12); const cipher = createCipheriv("aes-256-gcm", secret(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}
export function decryptIntegrationSecret(value: string) {
  const [iv, tag, encrypted] = value.split("."); if (!iv || !tag || !encrypted) throw new Error("Invalid encrypted integration secret");
  const decipher = createDecipheriv("aes-256-gcm", secret(), Buffer.from(iv, "base64url")); decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(encrypted, "base64url")), decipher.final()]).toString("utf8");
}

export type Provider = "whatsapp" | "email" | "meta_lead_ads" | "google_ads";
export type IntegrationCredentials = Partial<Record<"googleClientId" | "googleClientSecret" | "googleAdsDeveloperToken" | "googleAdsLoginCustomerId" | "metaAppId" | "metaAppSecret" | "metaWebhookVerifyToken" | "whatsappGraphVersion", string>>;

export async function getStoredIntegrationCredentials(
  db: SupabaseClient,
  workspaceId: string,
  userId: string
): Promise<IntegrationCredentials> {
  if (!workspaceId || !userId) return {};
  const { data } = await db
    .from("user_integration_credentials")
    .select("encrypted_config")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!data?.encrypted_config) return {};
  try {
    return JSON.parse(decryptIntegrationSecret(String(data.encrypted_config))) as IntegrationCredentials;
  } catch {
    return {};
  }
}
export function oauthUrl(provider: Provider, state: string, redirectUri: string, credentials: IntegrationCredentials = {}) {
  const url = new URL(provider === "meta_lead_ads" ? "https://www.facebook.com/v22.0/dialog/oauth" : "https://accounts.google.com/o/oauth2/v2/auth");
  if (provider === "meta_lead_ads") {
    url.searchParams.set("client_id", credentials.metaAppId || ""); url.searchParams.set("redirect_uri", redirectUri); url.searchParams.set("state", state); url.searchParams.set("scope", "leads_retrieval,ads_read,business_management");
  } else {
    url.searchParams.set("client_id", credentials.googleClientId || ""); url.searchParams.set("redirect_uri", redirectUri); url.searchParams.set("response_type", "code"); url.searchParams.set("access_type", "offline"); url.searchParams.set("prompt", "consent"); url.searchParams.set("state", state);
    url.searchParams.set("scope", provider === "email" ? "https://www.googleapis.com/auth/gmail.send https://www.googleapis.com/auth/userinfo.email" : "https://www.googleapis.com/auth/adwords https://www.googleapis.com/auth/userinfo.email");
  }
  return url.toString();
}

export async function exchangeGoogleCode(code: string, redirectUri: string, credentials: IntegrationCredentials = {}) {
  const res = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ code, client_id: credentials.googleClientId || "", client_secret: credentials.googleClientSecret || "", redirect_uri: redirectUri, grant_type: "authorization_code" }) });
  if (!res.ok) throw new Error(`Google token exchange failed: ${res.status}`); return res.json();
}
export async function exchangeMetaCode(code: string, redirectUri: string, credentials: IntegrationCredentials = {}) {
  const url = new URL("https://graph.facebook.com/v22.0/oauth/access_token"); url.searchParams.set("client_id", credentials.metaAppId || ""); url.searchParams.set("client_secret", credentials.metaAppSecret || ""); url.searchParams.set("redirect_uri", redirectUri); url.searchParams.set("code", code);
  const res = await fetch(url); if (!res.ok) throw new Error(`Meta token exchange failed: ${res.status}`); return res.json();
}
export async function graph(path: string, token: string, init: RequestInit = {}) { const url = new URL(`https://graph.facebook.com/v22.0${path}`); url.searchParams.set("access_token", token); const res = await fetch(url, init); if (!res.ok) throw new Error(`Meta API ${res.status}: ${await res.text()}`); return res.json(); }
export async function google(path: string, token: string, init: RequestInit = {}) { const res = await fetch(`https://www.googleapis.com${path}`, { ...init, headers: { authorization: `Bearer ${token}`, ...(init.headers || {}) } }); if (!res.ok) throw new Error(`Google API ${res.status}: ${await res.text()}`); return res.json(); }

export function encodeMime(from: string, to: string, subject: string, text: string) {
  return Buffer.from([`From: ${from}`, `To: ${to}`, `Subject: ${subject}`, "Content-Type: text/plain; charset=utf-8", "", text].join("\r\n")).toString("base64url");
}
export function normalizeLead(payload: Record<string, unknown>, source: string) {
  const pick = (...keys: string[]) => keys.map(k => payload[k]).find(v => v != null && String(v).trim()) ?? null;
  return { name: String(pick("name", "full_name", "fullName", "lead_name") || "Imported lead").slice(0, 160), email: pick("email", "email_address")?.toString().slice(0, 254) || null, phone: pick("phone", "phone_number", "mobile")?.toString().slice(0, 40) || null, location: pick("location", "city", "address")?.toString().slice(0, 240) || null, source };
}
