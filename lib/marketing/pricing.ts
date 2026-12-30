// Plans shown on the home page and /pricing. Copy: "Landing Page Copy" doc, section 06.
// The Premium price is not decided (the doc says ₹[Price]), so `monthly: null` shows "Coming soon".
// To launch Premium: set `monthly` and `yearly`, and confirm its feature list.

export type Plan = { id: "free" | "premium"; title: string; copy: string; monthly: number | null; yearly: number | null; cta: string; items: string[] };

export const PLANS: Record<Plan["id"], Plan> = {
  free: {
    id: "free",
    title: "Start Free",
    copy: "Get organised and manage your first projects with confidence.",
    monthly: 0,
    yearly: 0,
    cta: "Start Free",
    items: [
      "Manage leads and enquiries",
      "Create projects and BOQs",
      "Track basic project costs",
      "Create and manage invoices",
      "Access core project workflows",
    ],
  },
  premium: {
    id: "premium",
    title: "RYVO Premium",
    copy: "Run a more organised, profitable, and scalable design business.",
    monthly: null,
    yearly: null,
    cta: "Start Premium",
    items: [
      "Everything in Start Free",
      "Mood boards",
      "Cost and margin tracking",
      "Client-ready BOQ sharing",
      "Integrations: WhatsApp, Email, Razorpay, ad forms",
    ],
  },
};

export type Billing = "monthly" | "yearly";

export function planPrice(plan: Plan, billing: Billing): string {
  const amount = plan[billing];
  return amount === null ? "Coming soon" : `₹${amount.toLocaleString("en-IN")}`;
}

/** Comparison rows, built from the two plan lists above so the table can never disagree with the cards. */
export const PLAN_COMPARISON: { feature: string; free: boolean; premium: boolean }[] = [
  ...PLANS.free.items.map((feature) => ({ feature, free: true, premium: true })),
  ...PLANS.premium.items.slice(1).map((feature) => ({ feature, free: false, premium: true })),
];
