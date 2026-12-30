"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { TABLES, type TableKey, type TableSpec } from "@/lib/illustrations/tables";
import Pick from "./Pick";
import ProductWindow from "./ProductWindow";
import { Pill } from "./Scene";
import { useCount } from "./useLive";

const rupees = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

function Total({ label, value }: { label: string; value: number }) {
  const shown = useCount(value);
  return (
    <p className="pw-total">
      {label} <b>{rupees(shown)}</b>
    </p>
  );
}

/** Interactive list screen: filter buttons, a total that follows the filter, and a selected record with one working action. */
export default function TableView({ view, select = 1, filter: initial = "All" }: { view: TableKey; select?: number; filter?: string }) {
  const spec: TableSpec = TABLES[view];
  const [filter, setFilter] = useState(initial);
  const [picked, setPicked] = useState(select);
  const [status, setStatus] = useState(() => spec.rows.map((r) => r.status));
  const [note, setNote] = useState("");

  const keyOf = (i: number) => (spec.filterBy === "group" ? spec.rows[i].group : status[i]);
  const options = ["All", ...new Set(spec.rows.map((r) => (spec.filterBy === "group" ? r.group : r.status)))];
  const shown = spec.rows.map((_, i) => i).filter((i) => filter === "All" || keyOf(i) === filter);
  const total = shown.reduce((sum, i) => sum + (spec.rows[i].amount ?? 0), 0);
  const row = spec.rows[picked];
  const cells = (i: number) => (spec.rows[i].amount === undefined ? spec.rows[i].cells : [...spec.rows[i].cells, rupees(spec.rows[i].amount!)]);
  const canAct = spec.action?.from.includes(status[picked]);

  return (
    <ProductWindow title={spec.title} nav={spec.nav} label={spec.label}>
      <div className="pw-tools">
        <Pick label={spec.filterLabel} options={options} value={filter} onChange={setFilter} />
        {spec.total ? <Total label={spec.total} value={total} /> : null}
      </div>
      <div className="pw-split">
        <div className="pw-card pw-tablewrap">
          <table className="pw-table">
            <thead>
              <tr>
                {spec.columns.map((c) => <th scope="col" key={c}>{c}</th>)}
                {spec.rows[0].status ? <th scope="col">Status</th> : null}
              </tr>
            </thead>
            <tbody>
              {shown.map((i) => (
                <tr key={spec.rows[i].cells[0]} className={i === picked ? "is-picked" : undefined}>
                  {cells(i).map((cell, c) =>
                    c ? (
                      <td key={c}>{cell}</td>
                    ) : (
                      <th scope="row" key={c}>
                        <button type="button" aria-pressed={i === picked} onClick={() => { setPicked(i); setNote(""); }}>{cell}</button>
                      </th>
                    ),
                  )}
                  {status[i] ? <td><Pill>{status[i]}</Pill></td> : null}
                </tr>
              ))}
              {shown.length ? null : (
                <tr><td colSpan={spec.columns.length + 1} className="pw-empty">Nothing here with this status any more.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pw-card pw-detail" key={picked}>
          <small>Selected</small>
          <p className="pw-title">{row.cells[0]}</p>
          <dl>
            {cells(picked).slice(1).map((cell, i) => (
              <div key={spec.columns[i + 1]}>
                <dt>{spec.columns[i + 1]}</dt>
                <dd>{cell}</dd>
              </div>
            ))}
          </dl>
          {status[picked] ? <Pill>{status[picked]}</Pill> : null}
          {spec.action && canAct ? (
            <button
              type="button"
              className="pw-btn"
              onClick={() => {
                setStatus((all) => all.map((s, i) => (i === picked ? spec.action!.to : s)));
                setNote(spec.note);
              }}
            >
              {spec.action.label}
            </button>
          ) : null}
          <p className="pw-note" role="status">{note ? <><Check aria-hidden="true" /> {note}</> : null}</p>
        </div>
      </div>
    </ProductWindow>
  );
}
