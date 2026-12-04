// Book a Demo and Contact forms: shared field options and validation, used by
// components/home/LeadForm.tsx (browser) and app/api/marketing/lead/route.ts (server).

export const DEMO_HREF = "/book-a-demo";
export const CONTACT_HREF = "/contact";

export type LeadKind = "demo" | "contact";

export const BUSINESS_TYPES = [
  "Interior Designer",
  "Interior Design Studio",
  "Architecture Firm",
  "Turnkey Contractor",
  "Design-Build Firm",
  "Modular Furniture Company",
  "Interior Contractor",
  "Other",
] as const;

export const TEAM_SIZES = ["Just me", "2–10", "11–50", "51–200", "200+"] as const;

export const CONTACT_SUBJECTS = ["General question", "Pricing", "Moving my data", "Partnerships", "Support", "Other"] as const;

export type LeadInput = {
  kind: LeadKind;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  teamSize?: string;
  businessType?: string;
  preferredTime?: string;
  subject?: string;
  message?: string;
  /** Honeypot: real visitors never see or fill this. */
  website?: string;
};

const MAX = { name: 120, email: 200, phone: 40, company: 160, preferredTime: 120, message: 4000 } as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export type LeadValidation = { ok: true; lead: LeadInput } | { ok: false; errors: Partial<Record<keyof LeadInput, string>> };

export function validateLead(raw: Record<string, unknown>): LeadValidation {
  const kind: LeadKind = raw.kind === "contact" ? "contact" : "demo";
  const lead: LeadInput = {
    kind,
    name: clean(raw.name, MAX.name),
    email: clean(raw.email, MAX.email).toLowerCase(),
    phone: clean(raw.phone, MAX.phone),
    company: clean(raw.company, MAX.company),
    teamSize: clean(raw.teamSize, 40),
    businessType: clean(raw.businessType, 60),
    preferredTime: clean(raw.preferredTime, MAX.preferredTime),
    subject: clean(raw.subject, 60),
    message: clean(raw.message, MAX.message),
    website: clean(raw.website, 200),
  };

  const errors: Partial<Record<keyof LeadInput, string>> = {};
  if (!lead.name) errors.name = "Please enter your name.";
  if (!EMAIL_RE.test(lead.email)) errors.email = "Please enter a valid email address.";
  if (lead.phone && !/^[+()\d\s-]{6,}$/.test(lead.phone)) errors.phone = "Please enter a valid phone number.";
  if (kind === "demo") {
    if (!lead.company) errors.company = "Please enter your company name.";
    if (lead.businessType && !(BUSINESS_TYPES as readonly string[]).includes(lead.businessType)) errors.businessType = "Please choose a business type.";
    if (lead.teamSize && !(TEAM_SIZES as readonly string[]).includes(lead.teamSize)) errors.teamSize = "Please choose a team size.";
  } else {
    if (!lead.message) errors.message = "Please enter a message.";
    if (lead.subject && !(CONTACT_SUBJECTS as readonly string[]).includes(lead.subject)) errors.subject = "Please choose a subject.";
  }

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, lead };
}
