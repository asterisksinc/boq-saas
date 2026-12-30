"use client";

import { useState } from "react";
import { PLANS, planPrice, type Billing, type Plan } from "@/lib/marketing/pricing";

function PlanContent({ plan, billing }: { plan: Plan; billing: Billing }) {
  return (
    <div className="rv-plan-content">
      <div>
        <h3>{plan.title}</h3>
        <p className="rv-lead">{plan.copy}</p>
      </div>
      <div className="rv-plan-price">
        <div>
          <p className="rv-lead">Starting at</p>
          <div className="rv-plan-amount">
            <strong>{planPrice(plan, billing)}</strong>
            {plan[billing] === null ? null : <span>/{billing === "monthly" ? "month" : "year"}</span>}
          </div>
        </div>
        <a className="rv-btn rv-btn-dark" href="/register">
          {plan.cta}
        </a>
      </div>
      <div className="rv-plan-list">
        <p className="rv-lead">What includes:</p>
        <ul>
          {plan.items.map((item) => (
            <li key={item}>
              <img src="/assets/home/plan-icon.svg" alt="" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function HomePricing() {
  const [billing, setBilling] = useState<Billing>("monthly");

  return (
    <div className="rv-pricing-body">
      <div className="rv-toggle" role="group" aria-label="Billing period">
        <button type="button" aria-pressed={billing === "monthly"} onClick={() => setBilling("monthly")}>
          Monthly
        </button>
        <button type="button" aria-pressed={billing === "yearly"} onClick={() => setBilling("yearly")}>
          Yearly
        </button>
      </div>

      <div className="rv-plans">
        <article className="rv-plan is-standard">
          <PlanContent plan={PLANS.free} billing={billing} />
        </article>
        <article className="rv-plan is-premium">
          <PlanContent plan={PLANS.premium} billing={billing} />
          <div className="rv-plan-photo">
            <img src="/assets/home/pricing-photo.webp" alt="Designer working on a laptop" loading="lazy" />
          </div>
        </article>
      </div>
    </div>
  );
}
