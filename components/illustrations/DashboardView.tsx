"use client";

import { useRef, useState } from "react";
import { areaPath } from "./Scene";
import Pick from "./Pick";
import ProductWindow from "./ProductWindow";
import { useCount, useSteps } from "./useLive";

// Live RYVO overview: the layout of the dashboard in the designs, rebuilt as working HTML and SVG.
// Period tabs change the chart and figures, the chart has a pointer and keyboard tooltip, and recent activity updates a few times.

type Series = { ticks: string[]; actual: number[]; estimated: number[]; kpis: [number, number, number, number]; trend: [number, number, number, number] };

// Values are ₹ lakh. kpis: projects, active projects, estimated value (₹ lakh), gross margin (%).
const PERIODS = {
  Week: { ticks: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], actual: [6, 9, 8, 12, 15, 11], estimated: [8, 10, 11, 12, 14, 13], kpis: [48, 9, 61, 23], trend: [2, 1, 4, 0.4] },
  Month: { ticks: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], actual: [37, 51, 57, 46, 54, 74], estimated: [37, 62, 71, 46, 58, 82], kpis: [48, 12, 240, 24], trend: [12, -3, 6, 1.2] },
  Quarter: { ticks: ["Q3 25", "Q4 25", "Q1 26", "Q2 26", "Q3 26", "Q4 26"], actual: [96, 118, 124, 139, 145, 174], estimated: [104, 121, 138, 146, 170, 186], kpis: [48, 21, 796, 25], trend: [18, 5, 14, 2.1] },
} satisfies Record<string, Series>;
type Period = keyof typeof PERIODS;
const PERIOD_NAMES = Object.keys(PERIODS) as Period[];

const money = (lakh: number) => (lakh >= 100 ? `₹${(lakh / 100).toFixed(1)}Cr` : `₹${lakh.toFixed(0)}L`);
const whole = (n: number) => n.toFixed(0);

function Kpi({ label, value, trend, format }: { label: string; value: number; trend: number; format: (n: number) => string }) {
  const shown = useCount(value);
  return (
    <div className="pw-kpi">
      <b>{format(shown)}</b>
      <span className={trend < 0 ? "is-down" : "is-up"}>
        <span aria-hidden="true">{trend < 0 ? "▾" : "▴"}</span> {Math.abs(trend)}%<span className="rv-sr">{trend < 0 ? " down" : " up"}</span>
      </span>
      <small>{label}</small>
    </div>
  );
}

const PROJECTS = [
  ["Mehta Residence", "Execution", 64],
  ["Cafe, Indiranagar", "BOQ", 38],
  ["Clinic fit-out", "Design", 22],
] as const;

// Newest first. The last three are already listed; the others arrive while the window is on screen.
const ACTIVITY = [
  ["Advance received", "Mehta Residence", "₹2,38,277"],
  ["BOQ v2 approved", "Mehta Residence", "₹6,73,100"],
  ["New lead from Meta Ads", "Cafe, Indiranagar", "₹11.2L"],
  ["Proposal viewed", "Clinic fit-out", "₹5.4L"],
  ["Expense added", "Mehta Residence", "₹84,200"],
  ["Site visit logged", "3 BHK, Whitefield", ""],
] as const;

export default function DashboardView({ title = "Overview" }: { title?: string }) {
  const [period, setPeriod] = useState<Period>("Month");
  const [at, setAt] = useState<number | null>(null);
  const plot = useRef<HTMLDivElement>(null);
  const { ref, step } = useSteps(3, 2600);

  const { ticks, actual, estimated, kpis, trend } = PERIODS[period];
  const max = Math.ceil((Math.max(...estimated, ...actual) * 1.15) / 20) * 20;
  const scale = (values: number[]) => values.map((v) => (v / max) * 100);
  const a = areaPath(scale(actual));
  const e = areaPath(scale(estimated));
  const last = ticks.length - 1;

  const point = (clientX: number) => {
    const r = plot.current!.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.round(((clientX - r.left) / r.width) * last))));
  };

  return (
    <ProductWindow title={title} nav="overview" label="RYVO overview dashboard">
      <div className="pw-dash" ref={ref}>
        <section className="pw-card pw-dash-chart">
          <div className="pw-kpis">
            <Kpi label="Total projects" value={kpis[0]} trend={trend[0]} format={whole} />
            <Kpi label="Active projects" value={kpis[1]} trend={trend[1]} format={whole} />
            <Kpi label="Estimated value" value={kpis[2]} trend={trend[2]} format={money} />
            <Kpi label="Gross margin" value={kpis[3]} trend={trend[3]} format={(n) => `${n.toFixed(0)}%`} />
          </div>
          <div className="pw-tools">
            <Pick label="Period" options={PERIOD_NAMES} value={period} onChange={(p) => { setPeriod(p); setAt(null); }} />
            <span className="pw-key"><span className="is-actual">Actual</span><span className="is-est">Estimated</span></span>
          </div>
          <div className="pw-chart">
            <div className="pw-axis" aria-hidden="true">{[1, 0.75, 0.5, 0.25, 0].map((f) => <span key={f}>₹{Math.round(max * f)}L</span>)}</div>
            <div
              className="pw-plot"
              ref={plot}
              role="slider"
              tabIndex={0}
              aria-label="Actual and estimated value by period"
              aria-valuemin={0}
              aria-valuemax={last}
              aria-valuenow={at ?? last}
              aria-valuetext={`${ticks[at ?? last]}: actual ₹${actual[at ?? last]} lakh, estimated ₹${estimated[at ?? last]} lakh`}
              onPointerMove={(ev) => point(ev.clientX)}
              onPointerDown={(ev) => point(ev.clientX)}
              onPointerLeave={() => setAt(null)}
              onFocus={() => setAt((i) => i ?? last)}
              onBlur={() => setAt(null)}
              onKeyDown={(ev) => {
                const move = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[ev.key];
                if (!move) return;
                ev.preventDefault();
                setAt((i) => Math.max(0, Math.min(last, (i ?? last) + move)));
              }}
            >
              <svg viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true" key={period}>
                {[0, 27.5, 55, 82.5, 110].map((y) => <line key={y} x2="300" y1={y} y2={y} vectorEffect="non-scaling-stroke" />)}
                <path d={a.area} className="pw-fill" />
                <path d={e.line} className="pw-line is-est" vectorEffect="non-scaling-stroke" />
                <path d={a.line} className="pw-line" vectorEffect="non-scaling-stroke" />
              </svg>
              <i className="pw-wipe" key={`${period}-wipe`} aria-hidden="true" />
              {at !== null ? (
                <>
                  <i className="pw-cross" style={{ left: `${(at / last) * 100}%` }} aria-hidden="true" />
                  <i className="pw-mark" style={{ left: `${(at / last) * 100}%`, top: `${100 - (actual[at] / max) * 100}%` }} aria-hidden="true" />
                  <span className={`pw-tip ${at > last / 2 ? "is-left" : ""}`} style={{ left: `${(at / last) * 100}%` }} aria-hidden="true">
                    <small>{ticks[at]}</small>
                    <span><i className="is-actual" />Actual <b>₹{actual[at]}L</b></span>
                    <span><i className="is-est" />Estimated <b>₹{estimated[at]}L</b></span>
                  </span>
                </>
              ) : null}
            </div>
            <div className="pw-ticks" aria-hidden="true">{ticks.map((t) => <span key={t}>{t}</span>)}</div>
          </div>
        </section>
        <section className="pw-card pw-dash-side">
          <p className="pw-title">Recent activity</p>
          <ul>
            {ACTIVITY.slice(3 - step, 6 - step).map(([what, where, value]) => (
              <li key={what}>
                <span><b>{what}</b><small>{where}</small></span>
                <span>{value}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="pw-card pw-dash-side">
          <p className="pw-title">Active projects</p>
          <ul className="pw-projects">
            {PROJECTS.map(([name, stage, done]) => (
              <li key={name}>
                <span><b>{name}</b><small>{stage}</small></span>
                <span>{done}%</span>
                <span className="il-progress"><i className="il-fill" style={{ "--to": done / 100 } as React.CSSProperties} /></span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </ProductWindow>
  );
}
