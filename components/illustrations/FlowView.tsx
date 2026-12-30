"use client";

import { useState } from "react";

/** One project moving through every stage: choose a stage to see its screen. Scenes are rendered on the server and passed in. */
export default function FlowView({ steps }: { steps: { label: string; scene: React.ReactNode }[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className="pf">
      <div className="pf-track" role="group" aria-label="Project stage">
        <span className="il-progress" aria-hidden="true"><i className="il-fill" style={{ "--to": at / (steps.length - 1) } as React.CSSProperties} /></span>
        {steps.map((s, i) => (
          <button key={s.label} type="button" aria-pressed={i === at} className={i < at ? "is-done" : undefined} onClick={() => setAt(i)}>
            <i aria-hidden="true">{i + 1}</i>
            {s.label}
          </button>
        ))}
      </div>
      <div className="pf-stage">
        {steps.map((s, i) => (
          <div key={s.label} className={i === at ? "is-on" : i < at ? "is-past" : undefined}>{s.scene}</div>
        ))}
      </div>
    </div>
  );
}
