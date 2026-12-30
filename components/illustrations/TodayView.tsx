"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import ProductWindow from "./ProductWindow";
import { Pill } from "./Scene";
import { useCount } from "./useLive";

const TASKS = [
  ["Send kitchen elevation for approval", "Mehta Residence", "Today"],
  ["Order counter stone", "Cafe, Indiranagar", "Today"],
  ["Confirm electrical points", "Clinic fit-out", "Tomorrow"],
  ["Upload week 6 site photos", "Mehta Residence", "Tomorrow"],
  ["Review plywood quote", "Villa, Sarjapur", "Friday"],
] as const;
const APPROVALS = [["Kitchen layout, option B", "Mehta Residence"], ["Counter stone", "Cafe, Indiranagar"]] as const;

/** "Today" screen: tasks that can be ticked off, approvals that can be recorded, and the money summary. */
export default function TodayView() {
  const [done, setDone] = useState([true, false, false, false, false]);
  const [ok, setOk] = useState([false, false]);
  const share = useCount((done.filter(Boolean).length / TASKS.length) * 100);
  return (
    <ProductWindow title="Today" nav="projects" label="RYVO daily view with tasks, approvals and finances">
      <div className="pw-today">
        <section className="pw-card">
          <div className="pw-cardhead"><p className="pw-title">Priority tasks</p><small>{Math.round(share)}% done</small></div>
          <span className="il-progress"><i className="il-fill" style={{ "--to": done.filter(Boolean).length / TASKS.length } as React.CSSProperties} /></span>
          <ul>
            {TASKS.map(([task, project, due], i) => (
              <li key={task}>
                <label className="pw-check">
                  <input type="checkbox" checked={done[i]} onChange={() => setDone((d) => d.map((v, k) => (k === i ? !v : v)))} />
                  <span className="pw-box" aria-hidden="true"><Check /></span>
                  <span><b>{task}</b><small>{project}</small></span>
                </label>
                <small>{due}</small>
              </li>
            ))}
          </ul>
        </section>
        <section className="pw-card">
          <div className="pw-cardhead"><p className="pw-title">Waiting on clients</p><small>{ok.filter((v) => !v).length} open</small></div>
          <ul>
            {APPROVALS.map(([what, where], i) => (
              <li key={what}>
                <span><b>{what}</b><small>{where}</small></span>
                {ok[i] ? <Pill>Approved</Pill> : (
                  <button type="button" className="pw-btn is-quiet" aria-label={`Record approval for ${what}`} onClick={() => setOk((v) => v.map((x, k) => (k === i ? true : x)))}>Record approval</button>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className="pw-card">
          <div className="pw-cardhead"><p className="pw-title">Money this month</p><small>December</small></div>
          <ul className="pw-money">
            <li><span>Received</span><b>₹2,38,277</b></li>
            <li><span>Expenses</span><b>₹1,74,400</b></li>
            <li><span>Due soon</span><b>₹3,17,703</b></li>
          </ul>
        </section>
      </div>
    </ProductWindow>
  );
}
