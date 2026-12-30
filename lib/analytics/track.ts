/** Funnel events. Names and meaning: docs/entry-journey/EVENTS.md. Never pass names, emails or anything typed by the person. */
export type FunnelEvent =
  | "signup_started" | "signup_completed" | "login_completed" | "otp_verified" | "otp_failed"
  | "onboarding_step_viewed" | "onboarding_step_completed" | "onboarding_step_skipped" | "onboarding_completed"
  | "plan_viewed" | "plan_selected" | "checkout_started" | "payment_success" | "payment_failed" | "activation";

type Props = Record<string, string | number | boolean>;

/** Hands the event to a tag manager if one is installed, and announces it on the window for any other tool. */
export function track(event: FunnelEvent, props: Props = {}) {
  if (typeof window === "undefined") return;
  const layer = (window as unknown as { dataLayer?: unknown[] }).dataLayer;
  layer?.push({ event, ...props });
  window.dispatchEvent(new CustomEvent("ryvo:track", { detail: { event, ...props } }));
}
