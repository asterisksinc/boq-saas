"use client";

import { useState } from "react";
import { Check, FileText } from "lucide-react";
import Pick from "./Pick";
import ProductWindow from "./ProductWindow";
import { Pill } from "./Scene";

const TABS = ["Overview", "Approvals", "Documents", "Payments"] as const;
type Tab = (typeof TABS)[number];
const STAGES = ["Design", "BOQ", "Execution", "Handover"];

/** What a client sees: progress, approvals they can answer, shared documents and a payment they can make. */
export default function PortalView({ tab: start = "Overview" }: { tab?: Tab }) {
  const [tab, setTab] = useState<Tab>(start);
  const [answer, setAnswer] = useState("Pending");
  const [paid, setPaid] = useState(false);
  return (
    <ProductWindow title="Mehta Residence" label="RYVO client portal" client>
      <div className="pw-tools"><Pick label="Portal section" options={TABS} value={tab} onChange={setTab} /></div>
      <div className="pw-portal" key={tab}>
        {tab === "Overview" ? (
          <section className="pw-card">
            <p className="pw-title">Your project is in execution</p>
            <ol className="pw-stages">
              {STAGES.map((s, i) => <li key={s} className={i < 2 ? "is-done" : i === 2 ? "is-now" : undefined}><i aria-hidden="true">{i < 2 ? <Check /> : i + 1}</i>{s}</li>)}
            </ol>
            <span className="il-progress"><i className="il-fill" style={{ "--to": 0.64 } as React.CSSProperties} /></span>
            <p>Kitchen carcass installed. Wall panelling starts next.</p>
          </section>
        ) : null}
        {tab === "Overview" || tab === "Approvals" ? (
          <section className="pw-card">
            <div className="pw-cardhead"><p className="pw-title">Kitchen layout, option B</p><Pill>{answer}</Pill></div>
            <p>Your designer needs your decision on the island size.</p>
            {answer === "Pending" ? (
              <div className="pw-actions">
                <button type="button" className="pw-btn" onClick={() => setAnswer("Approved")}>Approve</button>
                <button type="button" className="pw-btn is-quiet" onClick={() => setAnswer("Changes asked")}>Ask for changes</button>
              </div>
            ) : (
              <p className="pw-note" role="status"><Check aria-hidden="true" /> Your answer is saved on the project record.</p>
            )}
          </section>
        ) : null}
        {tab === "Overview" || tab === "Documents" ? (
          <section className="pw-card">
            <p className="pw-title">Shared with you</p>
            <ul>{["BOQ v2 signed.pdf", "Kitchen elevation.pdf", "Site photo 06.jpg"].map((f) => <li key={f}><span className="pw-file"><FileText aria-hidden="true" /> {f}</span></li>)}</ul>
          </section>
        ) : null}
        {tab === "Overview" || tab === "Payments" ? (
          <section className="pw-card">
            <div className="pw-cardhead"><p className="pw-title">BOQ approval · 40%</p><Pill>{paid ? "Paid" : "Due soon"}</Pill></div>
            <p className="pw-amount">₹3,17,703</p>
            {paid ? (
              <p className="pw-note" role="status"><Check aria-hidden="true" /> Payment received. Thank you.</p>
            ) : (
              <button type="button" className="pw-btn" onClick={() => setPaid(true)}>Pay with Razorpay</button>
            )}
          </section>
        ) : null}
      </div>
    </ProductWindow>
  );
}
