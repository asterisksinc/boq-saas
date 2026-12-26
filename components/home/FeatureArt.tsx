// Illustrations for the home page "Everything Connected" cards. Sample data only; decorative.

const BLUE = "#043ebf";
const TINT = "#e8eefc";
const LINE = "#e3e3e3";
const INK = "#171717";
const MUTED = "#6d717c";
const GREEN = "#12805c";
const GREEN_TINT = "#e3f4ec";

type TextProps = { x: number; y: number; size?: number; fill?: string; weight?: number; anchor?: "start" | "middle" | "end"; children: string };

function T({ x, y, size = 12, fill = INK, weight = 400, anchor = "start", children }: TextProps) {
  return (
    <text x={x} y={y} fontSize={size} fill={fill} fontWeight={weight} textAnchor={anchor}>
      {children}
    </text>
  );
}

function Panel({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <rect x={x} y={y + 6} width={w} height={h} rx={10} fill={BLUE} opacity={0.06} />
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#fff" stroke={LINE} />
    </>
  );
}

function Pill({ x, y, w, label, fill = TINT, color = BLUE }: { x: number; y: number; w: number; label: string; fill?: string; color?: string }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={20} rx={10} fill={fill} />
      <T x={x + w / 2} y={y + 14} size={10} fill={color} weight={600} anchor="middle">{label}</T>
    </>
  );
}

function Art({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return (
    <svg className="rv-feature-art" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      {children}
    </svg>
  );
}

function Leads() {
  const rows = [
    { initials: "RM", name: "Rohan Mehta", source: "Referral", stage: "Qualified", y: 22 },
    { initials: "PS", name: "Priya Shah", source: "Website", stage: "Contacted", y: 92 },
    { initials: "AB", name: "Ananya Bose", source: "Meta Ads", stage: "Won", y: 162 },
  ];
  return (
    <Art w={320} h={240}>
      {rows.map((row) => (
        <g key={row.name}>
          <Panel x={12} y={row.y} w={296} h={56} />
          <circle cx={42} cy={row.y + 28} r={15} fill={TINT} />
          <T x={42} y={row.y + 32} size={10} fill={BLUE} weight={600} anchor="middle">{row.initials}</T>
          <T x={68} y={row.y + 25} weight={600}>{row.name}</T>
          <T x={68} y={row.y + 41} size={10} fill={MUTED}>{row.source}</T>
          <Pill x={222} y={row.y + 18} w={72} label={row.stage} fill={row.stage === "Won" ? GREEN_TINT : TINT} color={row.stage === "Won" ? GREEN : BLUE} />
        </g>
      ))}
    </Art>
  );
}

function Boq() {
  const rows = [
    ["Modular kitchen", "1 set", "₹4,20,000"],
    ["Wardrobe shutters", "86 sqft", "₹1,37,600"],
    ["False ceiling", "420 sqft", "₹52,500"],
    ["Wall panelling", "140 sqft", "₹63,000"],
  ];
  return (
    <Art w={420} h={240}>
      <Panel x={12} y={14} w={396} h={212} />
      <T x={30} y={42} size={13} weight={600}>Living + Kitchen</T>
      <Pill x={334} y={28} w={56} label="v2" />
      <rect x={13} y={58} width={394} height={28} fill="#f6f8fd" />
      <T x={30} y={76} size={10} fill={MUTED}>ITEM</T>
      <T x={232} y={76} size={10} fill={MUTED}>QTY</T>
      <T x={390} y={76} size={10} fill={MUTED} anchor="end">AMOUNT</T>
      {rows.map(([item, qty, amount], i) => (
        <g key={item}>
          <T x={30} y={106 + i * 26}>{item}</T>
          <T x={232} y={106 + i * 26} fill={MUTED}>{qty}</T>
          <T x={390} y={106 + i * 26} anchor="end">{amount}</T>
          <line x1={30} x2={390} y1={115 + i * 26} y2={115 + i * 26} stroke={LINE} />
        </g>
      ))}
      <T x={30} y={212} weight={600}>Total</T>
      <T x={390} y={212} size={15} fill={BLUE} weight={700} anchor="end">₹6,73,100</T>
    </Art>
  );
}

function Costs() {
  const bars = [
    ["Wood", 92, 70],
    ["Stone", 64, 52],
    ["Lights", 48, 30],
    ["Labour", 80, 66],
  ] as const;
  return (
    <Art w={320} h={240}>
      <Panel x={12} y={14} w={296} h={212} />
      <T x={30} y={40} size={10} fill={MUTED}>GROSS MARGIN</T>
      <T x={30} y={66} size={24} weight={700}>24%</T>
      <Pill x={90} y={48} w={54} label="+1.2%" fill={GREEN_TINT} color={GREEN} />
      <line x1={30} x2={290} y1={188} y2={188} stroke={LINE} />
      {bars.map(([label, price, cost], i) => (
        <g key={label}>
          <rect x={42 + i * 64} y={188 - price} width={18} height={price} rx={3} fill={TINT} />
          <rect x={62 + i * 64} y={188 - cost} width={18} height={cost} rx={3} fill={BLUE} />
          <T x={61 + i * 64} y={208} size={10} fill={MUTED} anchor="middle">{label}</T>
        </g>
      ))}
      <rect x={214} y={34} width={8} height={8} rx={2} fill={TINT} />
      <T x={227} y={42} size={10} fill={MUTED}>Selling</T>
      <rect x={214} y={50} width={8} height={8} rx={2} fill={BLUE} />
      <T x={227} y={58} size={10} fill={MUTED}>Cost</T>
    </Art>
  );
}

function Invoicing() {
  const steps = [
    ["Advance · 30%", "Paid"],
    ["BOQ approval · 40%", "Sent"],
    ["Handover · 30%", "Draft"],
  ];
  return (
    <Art w={470} h={400}>
      <Panel x={50} y={20} w={320} h={360} />
      <T x={74} y={56} size={15} weight={700}>Invoice INV-014</T>
      <T x={74} y={76} size={11} fill={MUTED}>Oberoi Residence, Bandra West</T>
      <line x1={74} x2={346} y1={96} y2={96} stroke={LINE} />
      <T x={74} y={124} size={11} fill={MUTED}>Amount due</T>
      <T x={74} y={156} size={28} weight={700}>₹3,07,000</T>
      {steps.map(([label, status], i) => (
        <g key={label}>
          <rect x={74} y={178 + i * 46} width={272} height={36} rx={8} fill="#f6f8fd" />
          <T x={88} y={200 + i * 46}>{label}</T>
          <Pill
            x={276}
            y={186 + i * 46}
            w={58}
            label={status}
            fill={status === "Paid" ? GREEN_TINT : status === "Sent" ? TINT : "#eeeeee"}
            color={status === "Paid" ? GREEN : status === "Sent" ? BLUE : MUTED}
          />
        </g>
      ))}
      <rect x={74} y={326} width={272} height={36} rx={8} fill={BLUE} />
      <T x={210} y={349} fill="#fff" weight={600} anchor="middle">Send to client</T>
      <Panel x={278} y={108} w={176} h={52} />
      <circle cx={304} cy={134} r={13} fill={GREEN_TINT} />
      <path d="M298 134l4 4 8-8" fill="none" stroke={GREEN} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      <T x={326} y={130} size={11} weight={600}>Payment received</T>
      <T x={326} y={147} size={10} fill={MUTED}>₹1,00,000</T>
    </Art>
  );
}

function MoodBoards() {
  return (
    <Art w={600} h={400}>
      <Panel x={24} y={20} w={552} h={360} />
      <T x={48} y={54} size={15} weight={700}>Warm Contemporary</T>
      <T x={48} y={73} size={11} fill={MUTED}>Living room · Mehta Residence</T>
      <Pill x={470} y={44} w={82} label="Shared" />

      {/* Room sketch */}
      <rect x={48} y={92} width={264} height={264} rx={10} fill="#efe6da" />
      <rect x={48} y={286} width={264} height={70} fill="#cdb394" />
      <rect x={72} y={116} width={86} height={104} rx={43} fill="#fbf8f3" />
      <line x1={115} x2={115} y1={116} y2={220} stroke="#cdb394" strokeWidth={2} />
      <line x1={246} x2={246} y1={92} y2={146} stroke="#3f3a34" strokeWidth={2} />
      <path d="M224 168a22 22 0 0 1 44 0z" fill="#3f3a34" />
      <rect x={88} y={232} width={184} height={46} rx={14} fill="#a9674b" />
      <rect x={76} y={256} width={208} height={40} rx={12} fill="#bd7a5b" />
      <rect x={104} y={240} width={48} height={30} rx={8} fill="#e9d3bd" />
      <rect x={92} y={296} width={8} height={16} fill="#3f3a34" />
      <rect x={260} y={296} width={8} height={16} fill="#3f3a34" />
      <ellipse cx={180} cy={332} rx={78} ry={10} fill="#e9ddcb" />

      {/* Material swatches */}
      <rect x={324} y={92} width={108} height={126} rx={10} fill="#8a6244" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${338 + i * 20} 92c-8 40 8 80 0 126`} fill="none" stroke="#6f4c33" strokeWidth={2} />
      ))}
      <rect x={444} y={92} width={108} height={126} rx={10} fill="#e7e3de" />
      <path d="M444 130c30 8 40 34 70 30s24 24 38 30M470 92c4 24 30 30 36 54" fill="none" stroke="#b9b2a9" strokeWidth={2} />
      <rect x={324} y={230} width={108} height={126} rx={10} fill="#7d8b73" />
      <rect x={444} y={230} width={108} height={126} rx={10} fill="#bd7a5b" />
      <T x={336} y={206} size={10} fill="#fff" weight={600}>Walnut</T>
      <T x={456} y={206} size={10} fill="#4f4a44" weight={600}>Marble</T>
      <T x={336} y={344} size={10} fill="#fff" weight={600}>Sage paint</T>
      <T x={456} y={344} size={10} fill="#fff" weight={600}>Terracotta</T>
    </Art>
  );
}

export const FEATURE_ART: Record<string, React.ReactNode> = {
  "Lead Management": <Leads />,
  "BOQ Builder": <Boq />,
  "Cost Control": <Costs />,
  Invoicing: <Invoicing />,
  "Mood Boards": <MoodBoards />,
};
