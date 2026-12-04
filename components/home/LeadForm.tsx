"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { BUSINESS_TYPES, CONTACT_SUBJECTS, TEAM_SIZES, validateLead, type LeadInput, type LeadKind } from "@/lib/marketing/lead-form";

// Book a Demo / Contact form. Posts to /api/marketing/lead, which emails the team. Styles: app/lead-page.css.

type Errors = Partial<Record<keyof LeadInput, string>>;

function Field({
  name,
  label,
  error,
  required,
  children,
  wide,
}: {
  name: string;
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`lf-field ${wide ? "lf-field--wide" : ""} ${error ? "has-error" : ""}`.trim()} htmlFor={`lf-${name}`}>
      <span>
        {label}
        {required ? <em aria-hidden="true"> *</em> : null}
      </span>
      {children}
      {error ? (
        <small id={`lf-${name}-error`} role="alert">
          {error}
        </small>
      ) : null}
    </label>
  );
}

export default function LeadForm({ kind }: { kind: LeadKind }) {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const payload = { ...data, kind };
    const check = validateLead(payload);
    if (!check.ok) {
      setErrors(check.errors);
      setStatus("idle");
      return;
    }
    setErrors({});
    setStatus("sending");
    try {
      const response = await fetch("/api/marketing/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await response.json().catch(() => ({}))) as { error?: string; errors?: Errors };
      if (!response.ok) {
        setErrors(json.errors ?? {});
        setMessage(json.error ?? "Something went wrong. Please try again.");
        setStatus("failed");
        return;
      }
      setStatus("sent");
    } catch {
      setMessage("We couldn't reach the server. Check your connection and try again.");
      setStatus("failed");
    }
  }

  if (status === "sent") {
    return (
      <div className="lf-done" role="status">
        <CircleCheck aria-hidden="true" />
        <h2>{kind === "demo" ? "Thanks, your demo request is in." : "Thanks, your message has been sent."}</h2>
        <p>Our team will get in touch with you soon.</p>
      </div>
    );
  }

  const describedBy = (name: keyof LeadInput) => (errors[name] ? `lf-${name}-error` : undefined);

  return (
    <form className="lf-form" onSubmit={onSubmit} noValidate>
      <div className="lf-grid">
        <Field name="name" label="Full name" required error={errors.name}>
          <input id="lf-name" name="name" autoComplete="name" aria-invalid={!!errors.name} aria-describedby={describedBy("name")} />
        </Field>
        <Field name="email" label={kind === "demo" ? "Work email" : "Email"} required error={errors.email}>
          <input id="lf-email" name="email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("email")} />
        </Field>
        <Field name="phone" label="Phone" error={errors.phone}>
          <input id="lf-phone" name="phone" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} aria-describedby={describedBy("phone")} />
        </Field>

        {kind === "demo" ? (
          <>
            <Field name="company" label="Company" required error={errors.company}>
              <input id="lf-company" name="company" autoComplete="organization" aria-invalid={!!errors.company} aria-describedby={describedBy("company")} />
            </Field>
            <Field name="businessType" label="Business type" error={errors.businessType}>
              <select id="lf-businessType" name="businessType" defaultValue="">
                <option value="">Select…</option>
                {BUSINESS_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </Field>
            <Field name="teamSize" label="Team size" error={errors.teamSize}>
              <select id="lf-teamSize" name="teamSize" defaultValue="">
                <option value="">Select…</option>
                {TEAM_SIZES.map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </Field>
            <Field name="preferredTime" label="Preferred date and time" wide error={errors.preferredTime}>
              <input id="lf-preferredTime" name="preferredTime" placeholder="e.g. Tuesday afternoon" />
            </Field>
          </>
        ) : (
          <Field name="subject" label="Subject" error={errors.subject}>
            <select id="lf-subject" name="subject" defaultValue="">
              <option value="">Select…</option>
              {CONTACT_SUBJECTS.map((subject) => (
                <option key={subject}>{subject}</option>
              ))}
            </select>
          </Field>
        )}

        <Field name="message" label={kind === "demo" ? "What would you like to see?" : "Message"} required={kind === "contact"} wide error={errors.message}>
          <textarea id="lf-message" name="message" rows={5} aria-invalid={!!errors.message} aria-describedby={describedBy("message")} />
        </Field>

        {/* Honeypot for bots; hidden from people and screen readers. */}
        <input className="lf-hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      </div>

      {status === "failed" ? (
        <p className="lf-error" role="alert">
          {message}
        </p>
      ) : null}

      <div className="lf-actions">
        <button className="rv-btn rv-btn-brand" type="submit" disabled={status === "sending"}>
          <span className="rv-btn-dot" aria-hidden="true" />
          {status === "sending" ? "Sending…" : kind === "demo" ? "Book a Demo" : "Send Message"}
        </button>
        <p>By submitting, you agree to our <a href="/privacy-policy">Privacy Policy</a>.</p>
      </div>
    </form>
  );
}
