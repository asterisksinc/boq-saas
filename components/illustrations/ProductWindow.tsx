import { Bell, FileText, FolderKanban, Gauge, Image as ImageIcon, Library, Receipt, Search, Store, Table2, UserPlus } from "lucide-react";

const NAV = {
  overview: Gauge,
  leads: UserPlus,
  projects: FolderKanban,
  boqs: Table2,
  boards: ImageIcon,
  library: Library,
  invoices: Receipt,
  documents: FileText,
  vendors: Store,
} as const;
export type NavKey = keyof typeof NAV;

/** RYVO app frame around an interactive preview: icon rail, title bar, and a visible "Sample data" note. */
export default function ProductWindow({ title, nav, label, client = false, children }: { title: string; nav?: NavKey; label: string; client?: boolean; children: React.ReactNode }) {
  return (
    <div className={`pw ${client ? "pw--client" : ""}`.trim()} role="group" aria-label={`${label}. Interactive preview with sample data.`}>
      <div className="pw-bar">
        <span className="pw-logo" aria-hidden="true">
          <img src="/assets/home/rvyo-mark.svg" alt="" width={22} height={14} />
        </span>
        <strong>{title}</strong>
        <span className="pw-sample">Sample data</span>
        <span className="pw-search" aria-hidden="true"><Search /> Search</span>
        <span className="pw-bell" aria-hidden="true"><Bell /></span>
      </div>
      {client ? null : (
        <div className="pw-rail" aria-hidden="true">
          {Object.entries(NAV).map(([key, Icon]) => (
            <span key={key} className={key === nav ? "is-active" : undefined}><Icon /></span>
          ))}
        </div>
      )}
      <div className="pw-main">{children}</div>
    </div>
  );
}
