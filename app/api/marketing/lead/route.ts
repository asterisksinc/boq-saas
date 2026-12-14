import nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import { validateLead, type LeadInput } from "@/lib/marketing/lead-form";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Book a Demo and Contact form submissions from the public site.
// Emails the request to SALES_INBOX_EMAIL (falls back to the sending Gmail account),
// using the same Gmail SMTP credentials as the login codes (lib/auth/email-otp.ts).
// Reply-To is the visitor, so the team can answer straight from the inbox.

export const runtime = "nodejs";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function rows(lead: LeadInput): [string, string][] {
  const all: [string, string | undefined][] = [
    ["Name", lead.name],
    ["Email", lead.email],
    ["Phone", lead.phone],
    ["Company", lead.company],
    ["Business type", lead.businessType],
    ["Team size", lead.teamSize],
    ["Preferred time", lead.preferredTime],
    ["Subject", lead.subject],
    ["Message", lead.message],
  ];
  return all.filter((row): row is [string, string] => Boolean(row[1]));
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = validateLead(body);
  if (!result.ok) return NextResponse.json({ error: "Please check the highlighted fields.", errors: result.errors }, { status: 422 });
  const { lead } = result;

  // Bots fill the hidden field: pretend it worked and drop it.
  if (lead.website) return NextResponse.json({ ok: true });

  // Persist submission in Postgres so /admin/contact-submissions has an audit record.
  try {
    const admin = createSupabaseAdminClient();
    await admin.from("contact_submissions").insert({
      kind: lead.kind,
      name: lead.name,
      email: lead.email,
      phone: lead.phone ?? null,
      company: lead.company ?? null,
      business_type: lead.businessType ?? null,
      team_size: lead.teamSize ?? null,
      preferred_time: lead.preferredTime ?? null,
      subject: lead.subject ?? null,
      message: lead.message ?? null,
      status: "new",
    });
  } catch (dbErr) {
    console.warn("[marketing/lead] Failed to persist submission record", dbErr);
  }

  const user = process.env.GMAIL_SMTP_USER?.trim();
  const pass = process.env.GMAIL_SMTP_APP_PASSWORD?.trim();
  if (!user || !pass) {
    console.error("[marketing/lead] Missing GMAIL_SMTP_USER or GMAIL_SMTP_APP_PASSWORD");
    return NextResponse.json({ error: "We couldn't send your request right now. Please try again later." }, { status: 500 });
  }
  const to = process.env.SALES_INBOX_EMAIL?.trim() || user;

  const label = lead.kind === "demo" ? "Demo request" : "Contact message";
  const subject = `${label}: ${lead.name}${lead.company ? ` (${lead.company})` : ""}`;
  const lines = rows(lead);

  try {
    await nodemailer
      .createTransport({ service: "gmail", auth: { user, pass } })
      .sendMail({
        from: `"RVYO Website" <${user}>`,
        to,
        replyTo: `"${lead.name.replace(/"/g, "")}" <${lead.email}>`,
        subject,
        text: `${label} from the RVYO website\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}`,
        html: `<h2>${label} from the RVYO website</h2><table cellpadding="6">${lines
          .map(([k, v]) => `<tr><td valign="top"><strong>${k}</strong></td><td style="white-space:pre-wrap">${escapeHtml(v)}</td></tr>`)
          .join("")}</table>`,
      });
  } catch (error) {
    console.error("[marketing/lead] sendMail failed", error);
    return NextResponse.json({ error: "We couldn't send your request right now. Please try again later." }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
