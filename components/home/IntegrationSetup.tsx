"use client";

import { useEffect, useState } from "react";
import { Check, CircleCheck, Search } from "lucide-react";

// "Live in three steps" card from Figma › Integration - Detail page: step list on the left (active step expanded
// with a progress bar, auto-advancing), a mock of the matching RVYO screen on the right.

type Step = { title: string; text: string };

const STEP_MS = 6000;

export default function IntegrationSetup({ name, icon, steps }: { name: string; icon: string; steps: Step[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % steps.length), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [active, paused, steps.length]);

  return (
    <div className="ix-setup-card" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <ol className="ix-setup-steps">
        {steps.map((step, i) => (
          <li key={step.title} className={i === active ? "is-active" : ""}>
            <button type="button" onClick={() => setActive(i)} aria-expanded={i === active}>
              <span className="ix-setup-num">{i + 1}</span>
              <span className="ix-setup-title">{step.title}</span>
            </button>
            <div className="ix-setup-body" hidden={i !== active}>
              <p>{step.text}</p>
              <span className="ix-setup-bar" aria-hidden="true">
                <span key={`${active}-${paused}`} className={paused ? "is-paused" : ""} style={{ animationDuration: `${STEP_MS}ms` }} />
              </span>
            </div>
          </li>
        ))}
      </ol>

      <div className="ix-setup-visual" aria-hidden="true">
        {active === 0 ? (
          <div className="ix-mock">
            <div className="ix-mock-search">
              <Search /> Integrations
            </div>
            {["Lead Source", "Automation", "Payment"].map((group, g) => (
              <div className={`ix-mock-row ${g === 0 ? "is-hit" : ""}`} key={group}>
                {g === 0 ? <img src={icon} alt="" /> : <span className="ix-mock-dot" />}
                <span>{g === 0 ? name : group}</span>
                <em>{g === 0 ? "Connect" : ""}</em>
              </div>
            ))}
          </div>
        ) : null}
        {active === 1 ? (
          <div className="ix-mock">
            <div className="ix-mock-pair">
              <img src="/assets/home/rvyo-logo.png" alt="" className="is-rvyo" />
              <span />
              <img src={icon} alt="" />
            </div>
            <strong>RVYO wants to connect to {name}</strong>
            <small>Review and authorise access</small>
            <ul>
              <li>
                <Check /> Secure, authorised connection
              </li>
              <li>
                <Check /> Sync activity into your RVYO workflow
              </li>
              <li>
                <Check /> Disconnect anytime from Integrations
              </li>
            </ul>
            <div className="ix-mock-actions">
              <span>Cancel</span>
              <span className="is-primary">Allow</span>
            </div>
          </div>
        ) : null}
        {active === 2 ? (
          <div className="ix-mock ix-mock--done">
            <CircleCheck />
            <strong>{name} connected</strong>
            <small>You&apos;re ready to go. Manage it anytime from the Integrations module.</small>
            <div className="ix-mock-row is-hit">
              <img src={icon} alt="" />
              <span>{name}</span>
              <em className="is-on">Connected</em>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
