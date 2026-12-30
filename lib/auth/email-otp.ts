import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import nodemailer from "nodemailer";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const OTP_TTL_MS = 10 * 60_000;
const OTP_RESEND_MS = 60_000;
const OTP_MAX_ATTEMPTS = 5;

export type EmailOtpErrorCode = "RATE_LIMITED" | "INVALID_OTP" | "INTERNAL_ERROR";

export class EmailOtpError extends Error {
  constructor(public code: EmailOtpErrorCode, message: string) {
    super(message);
  }
}

function required(name: "AUTH_OTP_SECRET" | "GMAIL_SMTP_USER" | "GMAIL_SMTP_APP_PASSWORD") {
  const value = process.env[name]?.trim();
  if (!value) throw new EmailOtpError("INTERNAL_ERROR", `Missing ${name}`);
  return value;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function hashOtp(email: string, otp: string) {
  return createHmac("sha256", required("AUTH_OTP_SECRET"))
    .update(`${normalizeEmail(email)}:${otp}`)
    .digest("hex");
}

async function findUserId(email: string) {
  const { data, error } = await createSupabaseAdminClient().rpc("find_auth_user_id_by_email", { p_email: email });
  if (error) throw new EmailOtpError("INTERNAL_ERROR", "Unable to look up the authentication user.");
  return typeof data === "string" && data ? data : null;
}

async function sendGmail(to: string, message: { subject: string; text: string; html: string }) {
  const user = required("GMAIL_SMTP_USER");
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass: required("GMAIL_SMTP_APP_PASSWORD") },
  });
  await transporter.sendMail({ from: `"RYVO" <${user}>`, to, ...message });
}

function sendGmailOtp(email: string, otp: string) {
  return sendGmail(email, {
    subject: `${otp} is your RYVO code`,
    text: `Your RYVO code is ${otp}. It works for 10 minutes. If you did not ask for it, you can ignore this email. Never share this code with anyone.`,
    html: `<div style="font-family:Arial,sans-serif;color:#171717"><h2 style="font-size:20px">Your RYVO code</h2><p>Enter this code to continue:</p><p style="font-size:32px;font-weight:700;letter-spacing:8px">${otp}</p><p>It works for 10 minutes. If you did not ask for it, you can ignore this email. Never share this code with anyone.</p></div>`,
  });
}

/** Tells the owner of an existing account that someone tried to sign up with it. The sign-up screen itself never says so. */
export async function sendExistingAccountEmail(email: string, signInUrl: string) {
  await sendGmail(normalizeEmail(email), {
    subject: "You already have a RYVO account",
    text: `Someone, probably you, tried to create a RYVO account with this email. You already have one. Sign in here: ${signInUrl}\n\nIf this was not you, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;color:#171717"><h2 style="font-size:20px">You already have a RYVO account</h2><p>Someone, probably you, tried to create an account with this email.</p><p><a href="${signInUrl}">Sign in to RYVO</a></p><p>If this was not you, you can ignore this email.</p></div>`,
  });
}

/**
 * Sends a sign-in code. Without `knownUserId` the address is looked up first, and an unknown address is skipped
 * silently: the caller answers the same way in both cases, so nobody can test which emails have an account.
 */
export async function issueEmailOtp(emailInput: string, knownUserId?: string) {
  const email = normalizeEmail(emailInput);
  const admin = createSupabaseAdminClient();
  const { data: previous, error: readError } = await admin
    .from("email_login_otps")
    .select("last_sent_at")
    .eq("email", email)
    .maybeSingle();
  if (readError) throw new EmailOtpError("INTERNAL_ERROR", "Unable to access the OTP store.");
  if (previous && Date.now() - new Date(previous.last_sent_at).getTime() < OTP_RESEND_MS) {
    throw new EmailOtpError("RATE_LIMITED", "Please wait before requesting another OTP.");
  }

  const userId = knownUserId ?? await findUserId(email);
  if (!userId) return;
  const otp = randomInt(100000, 1000000).toString();
  const now = new Date();
  const { error: writeError } = await admin.from("email_login_otps").upsert({
    email,
    user_id: userId,
    code_hash: hashOtp(email, otp),
    expires_at: new Date(now.getTime() + OTP_TTL_MS).toISOString(),
    attempts: 0,
    last_sent_at: now.toISOString(),
  });
  if (writeError) throw new EmailOtpError("INTERNAL_ERROR", "Unable to save the OTP.");

  try {
    await sendGmailOtp(email, otp);
  } catch {
    await admin.from("email_login_otps").delete().eq("email", email);
    throw new EmailOtpError("INTERNAL_ERROR", "Gmail SMTP could not send the OTP.");
  }
}

export async function verifyEmailOtp(emailInput: string, otp: string) {
  const email = normalizeEmail(emailInput);
  const admin = createSupabaseAdminClient();
  const { data: record, error } = await admin
    .from("email_login_otps")
    .select("user_id,code_hash,expires_at,attempts")
    .eq("email", email)
    .maybeSingle();
  if (error) throw new EmailOtpError("INTERNAL_ERROR", "Unable to access the OTP store.");
  // The row stays after too many attempts, so the wait before a new code still applies.
  if (!record || new Date(record.expires_at).getTime() <= Date.now() || record.attempts >= OTP_MAX_ATTEMPTS) {
    throw new EmailOtpError("INVALID_OTP", "Invalid or expired OTP.");
  }

  // Use up the attempt before comparing. The match on `attempts` lets only one of several parallel requests through.
  const { data: claimed, error: claimError } = await admin
    .from("email_login_otps")
    .update({ attempts: record.attempts + 1 })
    .eq("email", email)
    .eq("code_hash", record.code_hash)
    .eq("attempts", record.attempts)
    .select("email");
  if (claimError) throw new EmailOtpError("INTERNAL_ERROR", "Unable to access the OTP store.");
  if (!claimed?.length) throw new EmailOtpError("INVALID_OTP", "Invalid or expired OTP.");

  const expected = Buffer.from(record.code_hash, "hex");
  const received = Buffer.from(hashOtp(email, otp), "hex");
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    throw new EmailOtpError("INVALID_OTP", "Invalid or expired OTP.");
  }

  await admin.from("email_login_otps").delete().eq("email", email);
  return record.user_id as string;
}
