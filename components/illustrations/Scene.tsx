import { Check, CloudUpload, Folder, MapPin, Search } from "lucide-react";
import { toneOf, type SceneSpec } from "@/lib/illustrations/types";

// Small product scenes for marketing cards, drawn from data in lib/illustrations. Server-rendered HTML and SVG.
// The markup is the finished picture; MotionController plays the entrance when a scene scrolls into view.
// Decorative: the card's own heading and text carry the meaning. Styles: app/illustrations.css.

const step = (i: number) => ({ "--i": i }) as React.CSSProperties;
const initials = (text: string) => text.replace(/[^\w ]/g, "").split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export function Pill({ children }: { children: string }) {
  return <span className={`il-pill is-${toneOf(children)}`}>{children}</span>;
}

function Head({ title, badge }: { title: string; badge?: string }) {
  return (
    <div className="il-head">
      <strong>{title}</strong>
      {badge ? <span className="il-pill is-brand">{badge}</span> : null}
    </div>
  );
}

function Rows({ rows, from = 0 }: { rows: [string, string, string?][]; from?: number }) {
  return rows.map(([title, sub, pill], i) => (
    <div className="il-row il-rise" key={title + sub} style={step(from + i)}>
      <span className="il-avatar">{initials(title)}</span>
      <span className="il-two">
        <b>{title}</b>
        <small>{sub}</small>
      </span>
      {pill ? <Pill>{pill}</Pill> : null}
    </div>
  ));
}

/** Line and area for a series of 0 to 100 values in a 300 × 110 box. */
export function areaPath(points: number[], w = 300, h = 110) {
  const at = points.map((p, i) => [(i * w) / (points.length - 1), h - (p / 100) * h] as const);
  const line = at.reduce((d, [x, y], i) => {
    if (!i) return `M${x} ${y}`;
    const [px, py] = at[i - 1];
    const mid = (px + x) / 2;
    return `${d} C${mid} ${py} ${mid} ${y} ${x} ${y}`;
  }, "");
  return { line, area: `${line} L${w} ${h} L0 ${h} Z`, at };
}

function RoomSketch() {
  return (
    <svg viewBox="0 0 264 200" preserveAspectRatio="xMidYMid slice" className="il-room">
      <rect width="264" height="200" fill="#efe6da" />
      <rect y="150" width="264" height="50" fill="#cdb394" />
      <rect x="24" y="18" width="70" height="88" rx="35" fill="#fbf8f3" />
      <path d="M59 18v88" stroke="#cdb394" strokeWidth="2" />
      <path d="M200 0v44M178 66a22 22 0 0 1 44 0z" stroke="#3f3a34" strokeWidth="2" fill="#3f3a34" />
      <rect x="42" y="102" width="180" height="44" rx="14" fill="#a9674b" />
      <rect x="30" y="124" width="204" height="36" rx="12" fill="#bd7a5b" />
      <rect x="58" y="108" width="46" height="28" rx="8" fill="#e9d3bd" />
      <ellipse cx="134" cy="184" rx="78" ry="8" fill="#e9ddcb" />
    </svg>
  );
}

/** Material samples used by the moodboard scenes. These are product content (paint and wood), not interface colours. */
export const SWATCHES = [
  ["Walnut", "#8a6244", "#ffffff"],
  ["Marble", "#e7e3de", "#4f4a44"],
  ["Sage paint", "#5f6d55", "#ffffff"],
  ["Terracotta", "#a05f42", "#ffffff"],
] as const;

export function BoardArt({ edit = false }: { edit?: boolean }) {
  return (
    <div className={`il-board ${edit ? "is-edit" : ""}`.trim()}>
      <div className="il-board-main il-pop" style={step(1)}>
        <RoomSketch />
      </div>
      {SWATCHES.map(([name, color, ink], i) => (
        <span className="il-swatch il-pop" key={name} style={{ ...step(i + 2), background: color, color: ink }}>
          {name}
        </span>
      ))}
    </div>
  );
}

function body(scene: SceneSpec) {
  switch (scene.kind) {
    case "table":
      return (
        <>
          <Head title={scene.title} badge={scene.badge} />
          <div className="il-table" style={{ "--cols": scene.head.length } as React.CSSProperties}>
            <div className="il-tr is-head">{scene.head.map((h, i) => <span key={i}>{h}</span>)}</div>
            {scene.rows.map((row, i) => (
              <div className="il-tr il-rise" key={row[0]} style={step(i + 1)}>
                {row.map((cell, c) => <span key={c}>{cell}</span>)}
              </div>
            ))}
          </div>
          {scene.total ? (
            <div className="il-total il-pop" style={step(scene.rows.length + 2)}>
              <span>{scene.total[0]}</span>
              <b>{scene.total[1]}</b>
            </div>
          ) : null}
        </>
      );
    case "list":
      return (
        <>
          <Head title={scene.title} badge={scene.badge} />
          <Rows rows={scene.rows} from={1} />
        </>
      );
    case "form":
      return (
        <>
          <Head title={scene.title} />
          {scene.fields.map(([label, value], i) => (
            <div className="il-field" key={label}>
              <small>{label}</small>
              <span>
                <b className="il-slide" style={step(i * 2 + 1)}>{value}</b>
              </span>
            </div>
          ))}
          <span className="il-btn il-press" style={step(scene.fields.length * 2 + 2)}>{scene.button}</span>
        </>
      );
    case "flow":
      return (
        <>
          <Head title={scene.title} />
          <div className="il-flow">
            {scene.nodes.map((node, i) => (
              <span className="il-flow-step" key={node}>
                {i ? <i className="il-link" style={step(i * 3)}><i className="il-dot" /></i> : null}
                <b className="il-node il-pop" style={step(i * 3 + 1)}>{node}</b>
              </span>
            ))}
          </div>
          <span className="il-note il-rise" style={step(scene.nodes.length * 3)}><Check /> {scene.note}</span>
        </>
      );
    case "bars":
      return (
        <>
          <div className="il-stat">
            <small>{scene.title}</small>
            <b>{scene.value}</b>
            {scene.delta ? <span className="il-pill is-good">{scene.delta}</span> : null}
          </div>
          <div className="il-bars">
            {scene.bars.map(([label, a, b], i) => (
              <span key={label}>
                <span className="il-bar-pair">
                  <i className="il-bar is-a il-grow" style={{ ...step(i), height: `${a}%` }} />
                  <i className="il-bar il-grow" style={{ ...step(i + 1), height: `${b}%` }} />
                </span>
                <small>{label}</small>
              </span>
            ))}
          </div>
          <div className="il-legend"><span className="is-a">{scene.legend[0]}</span><span>{scene.legend[1]}</span></div>
        </>
      );
    case "area": {
      const { line, area } = areaPath(scene.points);
      return (
        <>
          <div className="il-stat">
            <small>{scene.title}</small>
            <b>{scene.value}</b>
            {scene.delta ? <span className="il-pill is-good">{scene.delta}</span> : null}
          </div>
          <div className="il-area">
            <svg viewBox="0 0 300 112" preserveAspectRatio="none">
              <path d={area} className="il-area-fill" />
              <path d={line} className="il-area-line" vectorEffect="non-scaling-stroke" />
            </svg>
            <i className="il-cover" />
          </div>
          <div className="il-ticks">{scene.ticks.map((t) => <small key={t}>{t}</small>)}</div>
        </>
      );
    }
    case "doc":
      return (
        <>
          <div className="il-head">
            <strong>{scene.title}</strong>
            {scene.stamp ? <span className="il-stamp il-stamp-in" style={step(scene.rows.length + 4)}><Check /> {scene.stamp}</span> : null}
          </div>
          <small className="il-sub">{scene.sub}</small>
          {scene.rows.map(([label, value], i) => (
            <div className="il-line il-rise" key={label} style={step(i + 1)}>
              <span>{label}</span>
              <span>{value}</span>
            </div>
          ))}
          <div className="il-total il-rise" style={step(scene.rows.length + 1)}>
            <span>{scene.total[0]}</span>
            <b>{scene.total[1]}</b>
          </div>
        </>
      );
    case "chat":
      return (
        <>
          <Head title={scene.title} />
          {scene.rows.map(([side, text], i) => (
            <span className={`il-bubble is-${side} il-pop`} key={text} style={step(i * 4 + 1)}>{text}</span>
          ))}
          {scene.button ? <span className="il-btn il-press" style={step(scene.rows.length * 4)}>{scene.button}</span> : null}
        </>
      );
    case "tasks": {
      const done = scene.items.filter(([, ok]) => ok).length;
      return (
        <>
          <Head title={scene.title} badge={`${done} of ${scene.items.length}`} />
          <span className="il-progress"><i className="il-fill" style={{ "--to": done / scene.items.length } as React.CSSProperties} /></span>
          {scene.items.map(([label, ok], i) => (
            <div className="il-task" key={label}>
              <span className={`il-check ${ok ? "is-done" : ""}`}>{ok ? <Check className="il-pop" style={step(i * 2 + 2)} /> : null}</span>
              <span>{label}</span>
            </div>
          ))}
        </>
      );
    }
    case "stages":
      return (
        <>
          <Head title={scene.title} badge={scene.steps[scene.active]} />
          <div className="il-stages">
            <span className="il-progress"><i className="il-fill" style={{ "--to": scene.active / (scene.steps.length - 1) } as React.CSSProperties} /></span>
            {scene.steps.map((label, i) => (
              <span className={i < scene.active ? "is-done" : i === scene.active ? "is-now" : ""} key={label}>
                <i className="il-pop" style={step(i * 3 + 1)}>{i < scene.active ? <Check /> : i + 1}</i>
                <small>{label}</small>
              </span>
            ))}
          </div>
          <span className="il-note il-rise" style={step(scene.steps.length * 3)}><Check /> {scene.note}</span>
        </>
      );
    case "files":
      return (
        <>
          <Head title={scene.title} badge={scene.badge} />
          <div className="il-files">
            {scene.items.map(([name, type], i) => (
              <span className="il-file il-pop" key={name + type} style={step(i + 1)}>
                <i className={type === "folder" ? "is-folder" : ""}>{type === "folder" ? <Folder /> : type}</i>
                <b>{name}</b>
              </span>
            ))}
          </div>
        </>
      );
    case "search":
      return (
        <>
          <div className="il-search"><Search /> <b className="il-slide" style={step(1)}>{scene.query}</b></div>
          <div className="il-chips">{scene.chips.map((c, i) => <span className="il-pill is-brand il-pop" key={c} style={step(i + 3)}>{c}</span>)}</div>
          <Rows rows={scene.rows} from={5} />
        </>
      );
    case "code":
      return (
        <>
          <Head title={scene.title} />
          <small className="il-sub">{scene.sub}</small>
          <div className="il-code">{scene.code.split("").map((n, i) => <b className="il-pop" key={i} style={step(i * 2 + 1)}>{n}</b>)}</div>
          <span className="il-note il-rise" style={step(14)}><Check /> {scene.done}</span>
        </>
      );
    case "upload":
      return (
        <>
          <Head title={scene.title} badge={scene.note} />
          <div className="il-drop">
            <CloudUpload />
            <span className="il-two">
              <b>{scene.file}</b>
              <span className="il-progress"><i className="il-fill" style={{ "--to": 1 } as React.CSSProperties} /></span>
            </span>
          </div>
          {scene.rows.map(([label, pill], i) => (
            <div className="il-line il-rise" key={label} style={step(i * 2 + 5)}>
              <span>{label}</span>
              <Pill>{pill}</Pill>
            </div>
          ))}
        </>
      );
    case "map":
      return (
        <>
          <Head title={scene.title} />
          <div className="il-map">
            <svg viewBox="0 0 300 160" preserveAspectRatio="xMidYMid slice">
              <path d="M-10 60C60 40 90 90 160 70S260 20 320 50M60-10c10 60-10 110 20 180M200-10c-20 70 30 100 10 180M-10 130c90-20 200 20 330-10" />
            </svg>
            {scene.pins.map(([label, x, y], i) => (
              <span className="il-pin il-drop-in" key={i} style={{ ...step(i * 3 + 1), left: `${x}%`, top: `${y}%` }}>
                {label === "?" ? "?" : <MapPin />}
              </span>
            ))}
          </div>
        </>
      );
    case "board":
      return (
        <>
          <Head title={scene.title} badge="Shared" />
          <small className="il-sub">{scene.sub}</small>
          <BoardArt edit={scene.mode === "edit"} />
        </>
      );
    case "scatter":
      return (
        <>
          {scene.items.map(([label, x, y], i) => (
            <span className="il-loose il-pop" key={label} style={{ ...step(i * 2), left: `${x}%`, top: `${y}%` }}>{label}</span>
          ))}
          <span className="il-missing il-rise" style={step(9)}>{scene.missing}</span>
        </>
      );
  }
}

/** A product scene filling its parent art panel. `size="sm"` is for short panels. */
export default function Scene({ scene, size = "md" }: { scene: SceneSpec; size?: "sm" | "md" }) {
  return (
    <div className={`il il--${size} il--${scene.kind}`} data-scene aria-hidden="true">
      <div className="il-panel">{body(scene)}</div>
    </div>
  );
}
