"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import Pick from "./Pick";
import ProductWindow from "./ProductWindow";
import { SWATCHES } from "./Scene";

const ROOMS = {
  "Living room": { wall: "#efe6da", floor: "#cdb394", main: "#bd7a5b", back: "#a9674b" },
  Bedroom: { wall: "#e3e7e0", floor: "#b99f83", main: "#7d8b73", back: "#66735d" },
  Study: { wall: "#e9e4dd", floor: "#8a6244", main: "#4c5d78", back: "#3a4860" },
} as const;
type Room = keyof typeof ROOMS;
const LAYOUTS = ["Feature", "Grid", "Strip"] as const;
type Layout = (typeof LAYOUTS)[number];

function Room({ room }: { room: Room }) {
  const c = ROOMS[room];
  return (
    <svg viewBox="0 0 264 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="264" height="200" fill={c.wall} />
      <rect y="150" width="264" height="50" fill={c.floor} />
      <rect x="24" y="18" width="70" height="88" rx="35" fill="#fbf8f3" />
      <path d="M59 18v88" stroke={c.floor} strokeWidth="2" />
      <path d="M200 0v44" stroke="#3f3a34" strokeWidth="2" />
      <path d="M178 66a22 22 0 0 1 44 0z" fill="#3f3a34" />
      {room === "Living room" ? (
        <>
          <rect x="42" y="102" width="180" height="44" rx="14" fill={c.back} />
          <rect x="30" y="124" width="204" height="36" rx="12" fill={c.main} />
          <rect x="58" y="108" width="46" height="28" rx="8" fill="#e9d3bd" />
        </>
      ) : room === "Bedroom" ? (
        <>
          <rect x="48" y="78" width="168" height="60" rx="10" fill={c.back} />
          <rect x="40" y="118" width="184" height="44" rx="10" fill="#fbf8f3" />
          <rect x="40" y="134" width="184" height="34" rx="8" fill={c.main} />
          <rect x="66" y="104" width="52" height="24" rx="8" fill="#ffffff" />
          <rect x="146" y="104" width="52" height="24" rx="8" fill="#ffffff" />
        </>
      ) : (
        <>
          <rect x="40" y="112" width="184" height="10" rx="3" fill={c.floor} />
          <path d="M52 122v44M212 122v44" stroke={c.floor} strokeWidth="6" />
          <rect x="108" y="96" width="48" height="58" rx="12" fill={c.main} />
          <path d="M132 154v18" stroke={c.back} strokeWidth="6" />
          <rect x="172" y="88" width="36" height="24" rx="3" fill="#ffffff" />
        </>
      )}
    </svg>
  );
}

/** Moodboard builder: pick a room, switch the layout template, and download-ready state. */
export default function BoardView({ room: startRoom = "Living room", layout: startLayout = "Feature" }: { room?: Room; layout?: Layout }) {
  const [room, setRoom] = useState<Room>(startRoom);
  const [layout, setLayout] = useState<Layout>(startLayout);
  return (
    <ProductWindow title="Moodboard · Mehta Residence" nav="boards" label="RYVO moodboard builder">
      <div className="pw-tools">
        <Pick label="Room" options={Object.keys(ROOMS) as Room[]} value={room} onChange={setRoom} />
        <Pick label="Layout template" options={LAYOUTS} value={layout} onChange={setLayout} />
        <span className="pw-ready"><Download aria-hidden="true" /> Ready to export</span>
      </div>
      <div className={`pw-board is-${layout.toLowerCase()}`} key={room + layout}>
        <span className="pw-board-room"><Room room={room} /></span>
        {SWATCHES.map(([name, color, ink]) => (
          <span key={name} style={{ background: color, color: ink }}>{name}</span>
        ))}
        <span className="pw-board-text"><b>{room}</b>Warm Contemporary. Natural wood, soft stone and one strong accent.</span>
      </div>
    </ProductWindow>
  );
}
