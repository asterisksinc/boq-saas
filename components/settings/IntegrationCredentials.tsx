"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2, Save } from "lucide-react";

type CredentialKey = "googleClientId" | "googleClientSecret" | "googleAdsDeveloperToken" | "googleAdsLoginCustomerId" | "metaAppId" | "metaAppSecret" | "metaWebhookVerifyToken" | "whatsappGraphVersion";
type CredentialState = Record<CredentialKey, string>;

const fields: { key: CredentialKey; label: string; placeholder: string; secret?: boolean }[] = [
  { key: "googleClientId", label: "Google Client ID", placeholder: "Enter your Google OAuth client ID" },
  { key: "googleClientSecret", label: "Google Client Secret", placeholder: "Enter your Google OAuth client secret", secret: true },
  { key: "googleAdsDeveloperToken", label: "Google Ads Developer Token", placeholder: "Enter your Google Ads developer token", secret: true },
  { key: "googleAdsLoginCustomerId", label: "Google Ads Login Customer ID", placeholder: "e.g. 123-456-7890" },
  { key: "metaAppId", label: "Meta App ID", placeholder: "Enter your Meta app ID" },
  { key: "metaAppSecret", label: "Meta App Secret", placeholder: "Enter your Meta app secret", secret: true },
  { key: "metaWebhookVerifyToken", label: "Meta Webhook Verify Token", placeholder: "Enter your webhook verify token", secret: true },
  { key: "whatsappGraphVersion", label: "WhatsApp Graph API Version", placeholder: "v22.0" },
];

const empty: CredentialState = { googleClientId: "", googleClientSecret: "", googleAdsDeveloperToken: "", googleAdsLoginCustomerId: "", metaAppId: "", metaAppSecret: "", metaWebhookVerifyToken: "", whatsappGraphVersion: "v22.0" };

export default function IntegrationCredentials({ showNotice }: { showNotice?: (message: string, type?: "success" | "error") => void }) {
  const [values, setValues] = useState<CredentialState>(empty);
  const [configured, setConfigured] = useState<Partial<Record<CredentialKey, boolean>>>({});
  const [visible, setVisible] = useState<Partial<Record<CredentialKey, boolean>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/v1/integration-credentials", { credentials: "include" })
      .then(async (res) => { if (!res.ok) throw new Error("Unable to load credentials."); return res.json(); })
      .then((payload) => { const data = payload.data || payload; setValues({ ...empty, ...(data.values || {}) }); setConfigured(data.configured || {}); })
      .catch((error) => showNotice?.(error instanceof Error ? error.message : "Unable to load credentials.", "error"))
      .finally(() => setLoading(false));
  }, [showNotice]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true);
    try {
      const response = await fetch("/api/v1/integration-credentials", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(values) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error?.message || payload.message || "Unable to save credentials.");
      const data = payload.data || payload; setValues({ ...empty, ...(data.values || {}) }); setConfigured(data.configured || {});
      showNotice?.("Your integration credentials were saved securely.", "success");
    } catch (error) { showNotice?.(error instanceof Error ? error.message : "Unable to save credentials.", "error"); }
    finally { setSaving(false); }
  };

  return <section className="intg-credentials-card" aria-labelledby="integration-credentials-title">
    <div className="intg-credentials-header"><div className="intg-credentials-icon"><KeyRound size={20} /></div><div><h2 id="integration-credentials-title">Your integration credentials</h2><p>Use your own Google, Meta, and WhatsApp keys. They are encrypted before being stored and are never shared with other workspace users.</p></div></div>
    {loading ? <div className="intg-credentials-loading"><Loader2 size={18} className="animate-spin" /> Loading your credentials…</div> : <form onSubmit={save}>
      <div className="intg-credentials-grid">{fields.map((field) => <div className="intg-form-group" key={field.key}><label className="intg-form-label" htmlFor={`credential-${field.key}`}>{field.label}</label><div className="intg-credential-input"><input id={`credential-${field.key}`} className="intg-form-input" type={field.secret && !visible[field.key] ? "password" : "text"} placeholder={configured[field.key] ? "Saved — enter a new value to replace it" : field.placeholder} value={values[field.key]} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} autoComplete="new-password" />{field.secret && <button type="button" className="intg-credential-toggle" aria-label={visible[field.key] ? `Hide ${field.label}` : `Show ${field.label}`} onClick={() => setVisible((current) => ({ ...current, [field.key]: !current[field.key] }))}>{visible[field.key] ? <EyeOff size={16} /> : <Eye size={16} />}</button>}</div></div>)}</div>
      <div className="intg-credentials-footer"><span>Leave a saved field blank to keep its current value.</span><button type="submit" className="intg-btn intg-btn-primary" disabled={saving}><Save size={16} />{saving ? "Saving…" : "Save credentials"}</button></div>
    </form>}
  </section>;
}
