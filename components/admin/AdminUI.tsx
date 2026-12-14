"use client";

import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ChevronDown,
  CircleHelp,
  Contact,
  Download,
  FileText,
  Gauge,
  ImageIcon,
  LifeBuoy,
  MoreHorizontal,
  Percent,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useCallback, useEffect, useMemo, useState } from "react";

type BadgeTone = "green" | "blue" | "orange" | "red" | "gray" | "purple";
type AdminTableColumn<T> = { key: string; label: string; width?: string; render: (row: T) => ReactNode };

const navItems = [
  { href: "/admin", label: "Overview", icon: Gauge },
  { href: "/admin/organizations", label: "Organizations", icon: Building2 },
  { href: "/admin/users", label: "Users", icon: UserCircle },
  { href: "/admin/roles", label: "Roles", icon: ShieldCheck },
  { href: "/admin/plans", label: "Plans", icon: Percent },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/templates", label: "Templates", icon: FileText },
  { href: "/admin/cms", label: "Content & CMS", icon: ImageIcon },
  { href: "/admin/blogs", label: "Blogs & Resources", icon: BookOpen },
  { href: "/admin/contact-submissions", label: "Contact Submissions", icon: Contact },
  { href: "/admin/offers", label: "Offers & Coupons", icon: Percent },
  { href: "/admin/support", label: "Support & Operations", icon: LifeBuoy },
  { href: "/admin/analytics?tab=events", label: "Activity Search", icon: Activity },
];

async function adminApi<T>(resource: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/v1/admin/${resource}`, {
    credentials: "include",
    cache: "no-store",
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload?.error?.message || `Admin request failed (${response.status}).`);
  }
  return payload.data as T;
}

function useAdminResource<T>(resource: string, query = "") {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const sep = resource.includes("?") ? "&" : "?";
    const qs = query.trim() ? `${sep}search=${encodeURIComponent(query.trim())}` : "";
    adminApi<T>(`${resource}${qs}`)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load admin data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [resource, query, tick]);

  return { data, loading, error, refresh };
}

function fmtMoney(value: number, currency = "INR") {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(
      Number(value || 0),
    );
  } catch {
    return `${currency} ${Number(value || 0).toFixed(0)}`;
  }
}

function fmtDate(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function AdminShell({
  title,
  children,
  actionLabel = "New",
  onAction,
  searchValue,
  onSearchChange,
}: {
  title: string;
  children: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
}) {
  return (
    <main className="admin-fig">
      <div className="admin-fig-glow" />
      <aside className="admin-rail" aria-label="Admin navigation">
        <Link className="admin-logo" href="/admin" aria-label="BOQ admin dashboard">
          <img src="/assets/boq-logo-small.svg" alt="" />
        </Link>
        <nav className="admin-nav">
          {navItems.map(({ href, label, icon: Icon }) => (
            <AdminNavItem key={href} href={href} label={label} Icon={Icon} />
          ))}
        </nav>
        <div className="admin-nav admin-nav-bottom">
          <Link href="/help" title="Help" aria-label="Help">
            <CircleHelp size={20} />
          </Link>
          <Link href="/settings" title="Settings" aria-label="Settings">
            <Settings size={20} />
          </Link>
        </div>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar">
          <h1>{title}</h1>
          <div className="admin-top-actions">
            <label className="admin-search">
              <Search size={16} />
              <input
                placeholder="Search..."
                aria-label="Search"
                value={searchValue ?? ""}
                onChange={(e) => onSearchChange?.(e.target.value)}
                readOnly={!onSearchChange}
              />
            </label>
            {onAction ? (
              <button type="button" className="admin-primary" onClick={onAction}>
                <Plus size={18} />
                <span>{actionLabel}</span>
                <i />
                <ChevronDown size={18} />
              </button>
            ) : null}
            <Link href="/admin/support" className="admin-icon-button" aria-label="Support alerts">
              <Bell size={19} />
            </Link>
            <div className="admin-avatar">AD</div>
          </div>
        </header>
        {children}
      </section>
    </main>
  );
}

function AdminNavItem({ href, label, Icon }: { href: string; label: string; Icon: typeof Gauge }) {
  const pathname = usePathname();
  const path = href.split("?")[0];
  const active = pathname === path || (path !== "/admin" && Boolean(pathname?.startsWith(`${path}/`)));
  return (
    <Link className={active ? "active" : ""} href={href} title={label} aria-label={label}>
      <Icon size={20} />
    </Link>
  );
}

function AdminErrorBox({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <Panel>
      <div style={{ padding: 28, textAlign: "center" }} role="alert">
        <AlertTriangle size={22} color="#DC2626" style={{ marginBottom: 8 }} />
        <p style={{ fontWeight: 600, color: "#991B1B", margin: "0 0 6px" }}>Unable to load platform data</p>
        <p style={{ color: "#64748B", fontSize: 13, margin: "0 0 14px" }}>{error}</p>
        <button type="button" className="admin-secondary" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    </Panel>
  );
}

interface OverviewPayload {
  kpis: {
    mrr: number;
    activeSubscriptions: number;
    organizations: number;
    users: number;
    projects: number;
    boqs: number;
    proposals: number;
    invoices: number;
    openTickets: number;
    contactSubmissions: number;
  };
  planDistribution: Array<{ plan: string; count: number }>;
  recentOrganizations: Array<{ id: string; name: string; status: string; created_at: string }>;
  recentTickets: Array<{ id: string; subject: string; status: string; priority: string; created_at: string }>;
  recentContacts: Array<{ id: string; kind: string; name: string; email: string; status: string; created_at: string }>;
}

export function AdminOverviewPage() {
  const { data, loading, error, refresh } = useAdminResource<OverviewPayload>("overview");
  const kpis = data?.kpis;
  const openTickets = (data?.recentTickets || []).slice(0, 4);
  const recentOrgs = (data?.recentOrganizations || []).slice(0, 5);
  const planDist = data?.planDistribution || [];

  return (
    <AdminShell title="Overview">
      {error ? (
        <AdminErrorBox error={error} onRetry={refresh} />
      ) : (
        <section className="admin-overview-grid">
          <Panel className="admin-business-health">
            <SectionTitle title="Business Health" detail="Live commercial & tenant totals from Supabase" />
            <div className="admin-metric-strip">
              <Metric value={loading ? "…" : fmtMoney(kpis?.mrr ?? 0)} label="MRR (INR)" />
              <Metric value={loading ? "…" : String(kpis?.organizations ?? 0)} label="Organizations" />
              <Metric value={loading ? "…" : String(kpis?.activeSubscriptions ?? 0)} label="Active Subscriptions" />
              <Metric value={loading ? "…" : String(kpis?.contactSubmissions ?? 0)} label="Web Enquiries" />
            </div>
            <ChartTabs legend={["Subscriptions", "Organizations"]} />
            <LineChart series={(data?.planDistribution || []).map((p) => p.count)} labels={planDist.map((p) => p.plan)} />
          </Panel>

          <Panel className="admin-blue-panel">
            <SectionTitle title="Platform Counts" />
            <MetricRow icon={Building2} value={String(kpis?.organizations ?? 0)} label="Organizations" />
            <MetricRow icon={FileText} value={String(kpis?.activeSubscriptions ?? 0)} label="Active Subscriptions" />
            <MetricRow icon={Gauge} value={String(kpis?.openTickets ?? 0)} label="Open Support Tickets" />
            <MetricRow icon={Users} value={String(kpis?.users ?? 0)} label="Registered Profiles" />
          </Panel>

          <Panel className="admin-product-health">
            <SectionTitle title="Product Health" />
            <div className="admin-mini-grid">
              <Metric value={String(kpis?.users ?? 0)} label="Users" />
              <Metric value={String(kpis?.projects ?? 0)} label="Projects Created" />
              <Metric value={String(kpis?.boqs ?? 0)} label="BOQs" />
              <Metric value={String(kpis?.proposals ?? 0)} label="Proposals Generated" />
              <Metric value={String(kpis?.invoices ?? 0)} label="Invoices Generated" />
              <Metric value={String(kpis?.openTickets ?? 0)} label="Open Tickets" />
            </div>
          </Panel>

          <Panel className="admin-operational-health">
            <SectionTitle title="Operational Health" />
            {openTickets.length ? (
              openTickets.map((t) => (
                <OpsRow key={t.id} title={t.subject} label={t.status} value={t.priority.toUpperCase()} />
              ))
            ) : (
              <p style={{ color: "#64748B", fontSize: 13 }}>No active support tickets.</p>
            )}
          </Panel>

          <Panel className="admin-subscription-status">
            <SectionTitle title="Plan Distribution" />
            <Donut
              value={String(kpis?.organizations ?? 0)}
              label="Organizations"
              items={planDist.map((p) => ({ label: p.plan, count: p.count }))}
            />
          </Panel>

          <Panel className="admin-recent-activity">
            <SectionTitle title="Recent Organizations" />
            {recentOrgs.length ? (
              recentOrgs.map((org) => (
                <ActivityRow key={org.id} title={org.name} detail={`${org.status} · ${fmtDate(org.created_at)}`} />
              ))
            ) : (
              <p style={{ color: "#64748B", fontSize: 13 }}>No organizations created yet.</p>
            )}
          </Panel>
        </section>
      )}
    </AdminShell>
  );
}

interface AdminOrgRow {
  id: string;
  name: string;
  status: string;
  currency: string;
  users: number;
  projects: number;
  plan: string;
  monthlyPrice: number;
  subscriptionStatus: string;
  createdAt: string;
}

export function OrganizationsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data, loading, error, refresh } = useAdminResource<{ items: AdminOrgRow[]; total: number }>(
    "organizations",
    search,
  );

  const items = useMemo(() => {
    const raw = data?.items || [];
    if (statusFilter === "ALL") return raw;
    return raw.filter((r) => String(r.status).toLowerCase() === statusFilter.toLowerCase());
  }, [data?.items, statusFilter]);

  const toggleStatus = async (row: AdminOrgRow) => {
    const nextStatus = row.status === "suspended" ? "active" : "suspended";
    setBusyId(row.id);
    setActionError(null);
    try {
      await adminApi("organizations", {
        method: "PATCH",
        body: JSON.stringify({ id: row.id, status: nextStatus }),
      });
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update organization.");
    } finally {
      setBusyId(null);
    }
  };

  const columns: AdminTableColumn<AdminOrgRow>[] = [
    { key: "organization", label: "Organization", width: "220px", render: (row) => <TwoLine title={row.name} detail={`ORG-${row.id.slice(0, 8).toUpperCase()}`} /> },
    { key: "plan", label: "Plan", width: "130px", render: (row) => <Badge tone="gray">{row.plan}</Badge> },
    { key: "status", label: "Status", width: "110px", render: (row) => <Badge tone={row.status === "suspended" ? "orange" : row.status === "archived" ? "gray" : "green"}>{row.status.toUpperCase()}</Badge> },
    { key: "sub", label: "Subscription", width: "120px", render: (row) => <Badge tone={row.subscriptionStatus === "active" ? "blue" : "gray"}>{row.subscriptionStatus}</Badge> },
    { key: "users", label: "Users", width: "80px", render: (row) => row.users },
    { key: "projects", label: "Projects", width: "86px", render: (row) => row.projects },
    { key: "mrr", label: "Monthly Price", width: "120px", render: (row) => fmtMoney(row.monthlyPrice, row.currency || "INR") },
    { key: "created", label: "Created", width: "120px", render: (row) => fmtDate(row.createdAt) },
  ];

  const allItems = data?.items || [];
  return (
    <ListPage
      title="Organizations"
      heading="Organizations"
      detail="Manage every subscribed company and workspace across the platform."
      searchValue={search}
      onSearchChange={setSearch}
      tabs={["ALL", "active", "suspended", "archived"]}
      activeTab={statusFilter}
      onTabChange={setStatusFilter}
      loading={loading}
      error={error || actionError}
      onRefresh={refresh}
      stats={[
        ["Total Organizations", String(data?.total ?? 0)],
        ["Active", String(allItems.filter((r) => r.status === "active").length), "green"],
        ["Suspended", String(allItems.filter((r) => r.status === "suspended").length), "orange"],
        ["Active Subscriptions", String(allItems.filter((r) => r.subscriptionStatus === "active").length), "blue"],
      ]}
      search="Search organization name or plan..."
      hideAction
      table={
        <AdminTable
          rows={items}
          columns={columns}
          emptyText="No organizations found."
          renderMenu={(row) => (
            <div className="admin-row-menu">
              <button type="button" disabled={busyId === row.id} onClick={() => void toggleStatus(row)}>
                {row.status === "suspended" ? "Activate Workspace" : "Suspend Workspace"}
              </button>
            </div>
          )}
        />
      }
    />
  );
}

interface AdminUserRow {
  id: string;
  userId: string;
  name: string;
  jobTitle: string | null;
  workspaceId: string;
  workspaceName: string;
  role: string;
  status: string;
  joinedAt: string;
}

export function UsersPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const { data, loading, error, refresh } = useAdminResource<{ items: AdminUserRow[]; total: number }>(
    "users",
    search,
  );

  const allItems = data?.items || [];
  const items = useMemo(() => {
    if (statusFilter === "ALL") return allItems;
    return allItems.filter((u) => u.status.toLowerCase() === statusFilter.toLowerCase());
  }, [allItems, statusFilter]);

  const columns: AdminTableColumn<AdminUserRow>[] = [
    { key: "user", label: "User", render: (row) => <TwoLine title={row.name} detail={row.jobTitle || row.userId.slice(0, 8)} /> },
    { key: "organization", label: "Organization", width: "220px", render: (row) => <TwoLine title={row.workspaceName} detail={row.workspaceId.slice(0, 8).toUpperCase()} /> },
    { key: "role", label: "Role", width: "140px", render: (row) => row.role },
    { key: "status", label: "Status", width: "110px", render: (row) => <Badge tone={row.status === "suspended" ? "red" : row.status === "invited" ? "orange" : "green"}>{row.status.toUpperCase()}</Badge> },
    { key: "joined", label: "Joined", width: "120px", render: (row) => fmtDate(row.joinedAt) },
  ];

  return (
    <ListPage
      title="Users & Access"
      heading="Users & Access"
      detail="Platform workspace memberships, roles, and access statuses."
      searchValue={search}
      onSearchChange={setSearch}
      tabs={["ALL", "active", "invited", "suspended"]}
      activeTab={statusFilter}
      onTabChange={setStatusFilter}
      loading={loading}
      error={error}
      onRefresh={refresh}
      hideAction
      stats={[
        ["Total Memberships", String(data?.total ?? 0)],
        ["Active", String(allItems.filter((r) => r.status === "active").length), "green"],
        ["Invited", String(allItems.filter((r) => r.status === "invited").length), "orange"],
        ["Suspended", String(allItems.filter((r) => r.status === "suspended").length), "red"],
      ]}
      search="Search member name, workspace, or role..."
      table={<AdminTable rows={items} columns={columns} emptyText="No users found." />}
    />
  );
}

interface AdminRoleRow {
  id: string;
  workspaceName: string;
  name: string;
  description: string | null;
  is_system: boolean;
  users: number;
  created_at: string;
}

export function RolesPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error, refresh } = useAdminResource<{ items: AdminRoleRow[]; total: number }>(
    "roles",
    search,
  );
  const columns: AdminTableColumn<AdminRoleRow>[] = [
    { key: "name", label: "Role Name", width: "180px", render: (row) => row.name },
    { key: "type", label: "Type", width: "100px", render: (row) => <Badge tone={row.is_system ? "blue" : "purple"}>{row.is_system ? "SYSTEM" : "CUSTOM"}</Badge> },
    { key: "workspace", label: "Workspace", width: "180px", render: (row) => row.workspaceName },
    { key: "description", label: "Description", render: (row) => row.description || "—" },
    { key: "users", label: "Assigned Users", width: "120px", render: (row) => row.users },
    { key: "created", label: "Created", width: "120px", render: (row) => fmtDate(row.created_at) },
  ];
  return (
    <ListPage
      title="Roles"
      heading="Roles"
      detail="Workspace roles defined across organizations."
      searchValue={search}
      onSearchChange={setSearch}
      loading={loading}
      error={error}
      onRefresh={refresh}
      hideAction
      search="Search role name or workspace..."
      table={<AdminTable rows={data?.items || []} columns={columns} emptyText="No workspace roles found." />}
    />
  );
}

interface AdminPlanRow {
  code: string;
  name: string;
  description: string | null;
  monthly_price: number | null;
  currency: string | null;
  limits: Record<string, unknown> | null;
  features: Record<string, unknown> | null;
  active: boolean;
  subscribers: number;
}

export function PlansPage() {
  const [search, setSearch] = useState("");
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data, loading, error, refresh } = useAdminResource<{ items: AdminPlanRow[]; total: number }>(
    "plans",
    search,
  );

  const toggleActive = async (row: AdminPlanRow) => {
    setBusyCode(row.code);
    setActionError(null);
    try {
      await adminApi("plans", {
        method: "PATCH",
        body: JSON.stringify({ code: row.code, active: !row.active }),
      });
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not update plan.");
    } finally {
      setBusyCode(null);
    }
  };

  const rows = (data?.items || []).filter((p) =>
    !search.trim() ? true : `${p.name} ${p.code}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const columns: AdminTableColumn<AdminPlanRow>[] = [
    { key: "name", label: "Plan", render: (row) => <TwoLine title={row.name} detail={row.code} /> },
    { key: "price", label: "Monthly Price", width: "140px", render: (row) => (row.monthly_price == null ? "Custom" : fmtMoney(row.monthly_price, row.currency || "INR")) },
    { key: "subscribers", label: "Active Subscribers", width: "140px", render: (row) => row.subscribers },
    { key: "limits", label: "Limits", width: "90px", render: (row) => Object.keys(row.limits || {}).length },
    { key: "status", label: "Status", width: "100px", render: (row) => <Badge tone={row.active ? "green" : "orange"}>{row.active ? "Active" : "Paused"}</Badge> },
  ];

  return (
    <ListPage
      title="Plans"
      heading="Plans"
      detail="Manage subscription plans, pricing, and availability."
      searchValue={search}
      onSearchChange={setSearch}
      loading={loading}
      error={error || actionError}
      onRefresh={refresh}
      hideAction
      stats={[
        ["Total Plans", String(data?.total ?? 0)],
        ["Active Plans", String((data?.items || []).filter((r) => r.active).length), "green"],
      ]}
      search="Search plans..."
      table={
        <AdminTable
          rows={rows}
          columns={columns}
          emptyText="No subscription plans found."
          renderMenu={(row) => (
            <div className="admin-row-menu">
              <button type="button" disabled={busyCode === row.code} onClick={() => void toggleActive(row)}>
                {row.active ? "Pause Plan" : "Activate Plan"}
              </button>
            </div>
          )}
        />
      }
    />
  );
}

interface AnalyticsPayload {
  totals: {
    organizations: number;
    projects: number;
    boqs: number;
    invoicedVolume: number;
    collectedVolume: number;
  };
  series: Array<{ month: string; organizations: number; projects: number; boqs: number; revenue: number }>;
}

export function AnalyticsPage() {
  const { data, loading, error, refresh } = useAdminResource<AnalyticsPayload>("analytics");
  const totals = data?.totals;
  const series = data?.series || [];

  const handleExport = () => {
    const header = "Month,Organizations,Projects,BOQs,CollectedRevenue";
    const lines = series.map((s) => `${s.month},${s.organizations},${s.projects},${s.boqs},${s.revenue}`);
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "platform-analytics.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  return (
    <AdminShell title="Analytics">
      <section className="admin-page-stack">
        <PageHeading
          title="Admin Analytics"
          detail="Track platform growth, BOQ adoption, and invoice volume from live records."
          actions={
            <>
              <button type="button" className="admin-secondary" onClick={handleExport} disabled={!series.length}>
                <Download size={16} />
                Export CSV
              </button>
              <button type="button" className="admin-secondary square" aria-label="Refresh" onClick={refresh}>
                <RefreshCw size={16} />
              </button>
            </>
          }
        />
        {error ? (
          <AdminErrorBox error={error} onRetry={refresh} />
        ) : (
          <>
            <div className="admin-kpi-row">
              <MetricCard label="Organizations" value={loading ? "…" : String(totals?.organizations ?? 0)} sub="All workspaces" />
              <MetricCard label="Projects" value={loading ? "…" : String(totals?.projects ?? 0)} sub="Total created" />
              <MetricCard label="BOQs" value={loading ? "…" : String(totals?.boqs ?? 0)} sub="Active bills of quantities" />
              <MetricCard label="Invoiced Volume" value={loading ? "…" : fmtMoney(totals?.invoicedVolume ?? 0)} sub="Gross invoiced" />
              <MetricCard label="Collected Volume" value={loading ? "…" : fmtMoney(totals?.collectedVolume ?? 0)} sub="Verified payments" />
            </div>
            <div className="admin-chart-row">
              <Panel>
                <SectionTitle title="Monthly Revenue Collected" />
                <LineChart series={series.map((s) => s.revenue)} labels={series.map((s) => s.month)} />
              </Panel>
              <Panel>
                <SectionTitle title="Monthly BOQs Created" />
                <LineChart series={series.map((s) => s.boqs)} labels={series.map((s) => s.month)} />
              </Panel>
              <Panel>
                <SectionTitle title="Monthly Projects Created" />
                <LineChart series={series.map((s) => s.projects)} labels={series.map((s) => s.month)} />
              </Panel>
            </div>
          </>
        )}
      </section>
    </AdminShell>
  );
}

interface AdminTemplateRow {
  id: string;
  name: string;
  description: string | null;
  kind: "boq_template" | "project_template";
  status: string;
  use_count: number;
  created_at: string;
}

export function TemplatesAdminPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All Templates");
  const { data, loading, error, refresh } = useAdminResource<{ items: AdminTemplateRow[]; total: number }>(
    "templates",
    search,
  );
  const all = data?.items || [];
  const items = useMemo(() => {
    if (tab === "BOQ") return all.filter((t) => t.kind === "boq_template");
    if (tab === "Project") return all.filter((t) => t.kind === "project_template");
    return all;
  }, [all, tab]);

  const columns: AdminTableColumn<AdminTemplateRow>[] = [
    { key: "template", label: "Template", render: (row) => <div className="admin-template-cell"><span className="admin-thumb" /><TwoLine title={row.name} detail={row.description || row.id.slice(0, 8)} /></div> },
    { key: "kind", label: "Category", width: "160px", render: (row) => (row.kind === "boq_template" ? "BOQ Template" : "Project Template") },
    { key: "uses", label: "Total Uses", width: "120px", render: (row) => row.use_count ?? 0 },
    { key: "status", label: "Status", width: "120px", render: (row) => <Badge tone={row.status === "paused" ? "orange" : "green"}>{row.status.toUpperCase()}</Badge> },
    { key: "created", label: "Created", width: "130px", render: (row) => fmtDate(row.created_at) },
  ];

  return (
    <ListPage
      title="Template"
      heading="Templates"
      detail="Monitor BOQ and Project templates used across workspaces."
      searchValue={search}
      onSearchChange={setSearch}
      loading={loading}
      error={error}
      onRefresh={refresh}
      hideAction
      stats={[
        ["Total Templates", String(all.length)],
        ["BOQ Templates", String(all.filter((t) => t.kind === "boq_template").length)],
        ["Project Templates", String(all.filter((t) => t.kind === "project_template").length)],
        ["Total Uses", String(all.reduce((s, t) => s + Number(t.use_count || 0), 0))],
      ]}
      tabs={["All Templates", "BOQ", "Project"]}
      activeTab={tab}
      onTabChange={setTab}
      search="Search by template name or description..."
      table={<AdminTable rows={items} columns={columns} emptyText="No templates found." />}
    />
  );
}

export function ModulePage({ kind }: { kind: "blogs" | "offers" | "support" | "contacts" | "cms" }) {
  if (kind === "cms") return <CmsAdminPage />;
  if (kind === "blogs") return <BlogsAdminPage />;
  if (kind === "offers") return <OffersAdminPage />;
  if (kind === "support") return <SupportAdminPage />;
  return <ContactsAdminPage />;
}

interface CmsPageRow {
  id: string;
  slug: string;
  title: string;
  section: string;
  content: Record<string, unknown>;
  status: "draft" | "published" | "archived";
  updated_at: string;
}

function CmsAdminPage() {
  const [search, setSearch] = useState("");
  const { data, loading, error, refresh } = useAdminResource<{ items: CmsPageRow[]; total: number }>("cms", search);
  const items = data?.items || [];
  const [selectedId, setSelectedId] = useState<string>("");
  const selected = items.find((i) => i.id === selectedId) || items[0] || null;

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [section, setSection] = useState("marketing");
  const [status, setStatus] = useState<"draft" | "published" | "archived">("draft");
  const [heading, setHeading] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (selected) {
      setSelectedId(selected.id);
      setTitle(selected.title);
      setSlug(selected.slug);
      setSection(selected.section);
      setStatus(selected.status);
      setHeading(String(selected.content?.heading ?? ""));
      setDescription(String(selected.content?.description ?? ""));
    }
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSave = async (asNew = false) => {
    if (!title.trim() || !slug.trim()) {
      setFeedback("Title and slug are required.");
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const payload = {
        ...(selected && !asNew ? { id: selected.id } : {}),
        title: title.trim(),
        slug: slug.trim(),
        section: section.trim() || "marketing",
        status,
        content: { heading, description },
      };
      const saved = await adminApi<CmsPageRow>("cms", {
        method: selected && !asNew ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      setSelectedId(saved.id);
      setFeedback(asNew ? "CMS section created." : "CMS section updated.");
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Could not save CMS entry.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setBusy(true);
    setFeedback(null);
    try {
      await adminApi("cms", { method: "DELETE", body: JSON.stringify({ id: selected.id }) });
      setSelectedId("");
      setTitle("");
      setSlug("");
      setHeading("");
      setDescription("");
      setFeedback("CMS entry deleted.");
      refresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell title="Content & CMS" searchValue={search} onSearchChange={setSearch}>
      <section className="admin-page-stack">
        <PageHeading
          title="Content Management System"
          detail="Manage public pages and structured CMS content stored in PostgreSQL."
          actions={
            <>
              <button
                type="button"
                className="admin-secondary"
                disabled={busy}
                onClick={() => {
                  setSelectedId("__new__");
                  setTitle("New Section");
                  setSlug(`section-${Date.now().toString().slice(-5)}`);
                  setSection("marketing");
                  setStatus("draft");
                  setHeading("");
                  setDescription("");
                }}
              >
                <Plus size={16} /> New Entry
              </button>
              <button
                type="button"
                className="admin-primary single"
                disabled={busy}
                onClick={() => void handleSave(!selected || selectedId === "__new__")}
              >
                {busy ? "Saving…" : selected && selectedId !== "__new__" ? "Update CMS" : "Create CMS"}
              </button>
              <button type="button" className="admin-secondary square" aria-label="Refresh" onClick={refresh}>
                <RefreshCw size={16} />
              </button>
            </>
          }
        />
        {error ? (
          <AdminErrorBox error={error} onRetry={refresh} />
        ) : (
          <div className="admin-cms-layout">
            <Panel className="admin-cms-sidebar">
              <div className="admin-cms-sidebar-head">
                <div>
                  <b>CMS ENTRIES</b>
                  <span>{loading ? "Loading…" : `${items.length} Entries`}</span>
                </div>
              </div>
              <div className="admin-rule" />
              <div className="admin-cms-section-list">
                {items.length ? (
                  items.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className={selected?.id === item.id && selectedId !== "__new__" ? "active" : ""}
                      onClick={() => setSelectedId(item.id)}
                    >
                      <span>{item.section}</span>
                      {item.title}
                    </button>
                  ))
                ) : (
                  <p style={{ padding: 12, color: "#64748B", fontSize: 13 }}>No CMS pages created yet.</p>
                )}
              </div>
            </Panel>
            <Panel className="admin-cms-editor">
              <div className="admin-cms-card">
                <label className="admin-field">
                  <span>Page Title <i>*</i></span>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Home hero" />
                </label>
                <label className="admin-field">
                  <span>Slug <i>*</i></span>
                  <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="home-hero" />
                </label>
                <label className="admin-field">
                  <span>Section</span>
                  <input value={section} onChange={(e) => setSection(e.target.value)} placeholder="marketing" />
                </label>
                <label className="admin-field">
                  <span>Status</span>
                  <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published" | "archived")} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
                <label className="admin-field">
                  <span>Section Heading</span>
                  <input value={heading} onChange={(e) => setHeading(e.target.value)} placeholder="Enter Section Heading" />
                </label>
                <label className="admin-field">
                  <span>Description</span>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="CMS copy / content..." />
                </label>
                {feedback ? <p style={{ fontSize: 13, color: "#2563EB", margin: "4px 0" }}>{feedback}</p> : null}
                {selected && selectedId !== "__new__" ? (
                  <button type="button" className="admin-secondary" style={{ color: "#DC2626" }} disabled={busy} onClick={() => void handleDelete()}>
                    <Trash2 size={14} /> Delete Entry
                  </button>
                ) : null}
              </div>
            </Panel>
          </div>
        )}
      </section>
    </AdminShell>
  );
}

interface BlogRow {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  category: string | null;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  updated_at: string;
}

function BlogsAdminPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Blog");
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<"draft" | "published">("published");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data, loading, error, refresh } = useAdminResource<{ items: BlogRow[]; total: number }>("blogs", search);

  const all = data?.items || [];
  const rows = useMemo(() => {
    if (tab === "All") return all;
    return all.filter((r) => (r.category || r.status).toLowerCase() === tab.toLowerCase());
  }, [all, tab]);

  const handleCreate = async () => {
    if (!title.trim() || !slug.trim()) return setActionError("Title and slug are required.");
    setBusy(true);
    setActionError(null);
    try {
      await adminApi("blogs", {
        method: "POST",
        body: JSON.stringify({ title: title.trim(), slug: slug.trim(), category, summary, content: summary, status }),
      });
      setModalOpen(false);
      setTitle("");
      setSlug("");
      setSummary("");
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not create post.");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (row: BlogRow) => {
    const next = row.status === "published" ? "draft" : "published";
    await adminApi("blogs", { method: "PATCH", body: JSON.stringify({ id: row.id, status: next }) });
    refresh();
  };

  const remove = async (row: BlogRow) => {
    await adminApi("blogs", { method: "DELETE", body: JSON.stringify({ id: row.id }) });
    refresh();
  };

  const columns: AdminTableColumn<BlogRow>[] = [
    { key: "article", label: "Article", render: (row) => <TwoLine title={row.title} detail={row.slug} /> },
    { key: "category", label: "Category", width: "140px", render: (row) => row.category || "Blog" },
    { key: "published", label: "Published On", width: "140px", render: (row) => fmtDate(row.published_at) },
    { key: "edited", label: "Last Edited", width: "140px", render: (row) => fmtDate(row.updated_at) },
    { key: "status", label: "Status", width: "120px", render: (row) => <Badge tone={row.status === "published" ? "green" : row.status === "draft" ? "gray" : "orange"}>{row.status.toUpperCase()}</Badge> },
  ];

  return (
    <>
      <ListPage
        title="Blogs & Resources"
        heading="Blogs & Resources"
        detail="Create and manage articles, guides, and customer resources."
        action="Create Resource"
        onAction={() => setModalOpen(true)}
        searchValue={search}
        onSearchChange={setSearch}
        tabs={["All", "Blog", "Resource"]}
        activeTab={tab}
        onTabChange={setTab}
        loading={loading}
        error={error || actionError}
        onRefresh={refresh}
        search="Search by resource title or slug..."
        table={
          <AdminTable
            rows={rows}
            columns={columns}
            emptyText="No blog posts or resources found."
            renderMenu={(row) => (
              <div className="admin-row-menu">
                <button type="button" onClick={() => void toggleStatus(row)}>
                  {row.status === "published" ? "Move to Draft" : "Publish"}
                </button>
                <button type="button" className="danger" onClick={() => void remove(row)}>
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            )}
          />
        }
      />
      {modalOpen ? (
        <AdminFormModal title="Create Blog / Resource" onClose={() => setModalOpen(false)}>
          <label className="admin-field">
            <span>Title <i>*</i></span>
            <input value={title} onChange={(e) => { setTitle(e.target.value); if (!slug) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-")); }} />
          </label>
          <label className="admin-field">
            <span>Slug <i>*</i></span>
            <input value={slug} onChange={(e) => setSlug(e.target.value)} />
          </label>
          <label className="admin-field">
            <span>Category</span>
            <input value={category} onChange={(e) => setCategory(e.target.value)} />
          </label>
          <label className="admin-field">
            <span>Summary / Content</span>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} />
          </label>
          <label className="admin-field">
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published")} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </label>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
            <button type="button" className="admin-secondary" disabled={busy} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="button" className="admin-primary single" disabled={busy} onClick={() => void handleCreate()}>{busy ? "Saving…" : "Save"}</button>
          </div>
        </AdminFormModal>
      ) : null}
    </>
  );
}

interface OfferRow {
  id: string;
  code: string;
  title: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  redemptions: number;
  status: "draft" | "active" | "paused" | "expired";
  created_at: string;
}

function OffersAdminPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data, loading, error, refresh } = useAdminResource<{ items: OfferRow[]; total: number }>("offers", search);

  const all = data?.items || [];
  const rows = useMemo(() => {
    if (tab === "All") return all;
    return all.filter((r) => r.status.toLowerCase() === tab.toLowerCase());
  }, [all, tab]);

  const handleCreate = async () => {
    if (!code.trim() || !title.trim()) return setActionError("Code and title are required.");
    setBusy(true);
    setActionError(null);
    try {
      await adminApi("offers", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          title: title.trim(),
          discountType,
          discountValue: Number(discountValue) || 0,
          status: "active",
        }),
      });
      setModalOpen(false);
      setCode("");
      setTitle("");
      refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Could not create coupon.");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (row: OfferRow) => {
    const next = row.status === "active" ? "paused" : "active";
    await adminApi("offers", { method: "PATCH", body: JSON.stringify({ id: row.id, status: next }) });
    refresh();
  };

  const remove = async (row: OfferRow) => {
    await adminApi("offers", { method: "DELETE", body: JSON.stringify({ id: row.id }) });
    refresh();
  };

  const columns: AdminTableColumn<OfferRow>[] = [
    { key: "name", label: "Offer Title", width: "220px", render: (row) => row.title },
    { key: "discount", label: "Discount", width: "160px", render: (row) => (row.discount_type === "percentage" ? `${row.discount_value}% OFF` : `${fmtMoney(row.discount_value)} OFF`) },
    { key: "code", label: "Code", width: "160px", render: (row) => <strong>{row.code}</strong> },
    { key: "uses", label: "Redemptions", width: "120px", render: (row) => row.redemptions ?? 0 },
    { key: "status", label: "Status", width: "120px", render: (row) => <Badge tone={row.status === "active" ? "green" : row.status === "paused" ? "orange" : "gray"}>{row.status.toUpperCase()}</Badge> },
    { key: "created", label: "Created On", width: "130px", render: (row) => fmtDate(row.created_at) },
  ];

  return (
    <>
      <ListPage
        title="Offers & Coupons"
        heading="Offers & Coupons"
        detail="Create and manage promotional offers and discount coupons."
        action="Create Coupon"
        onAction={() => setModalOpen(true)}
        searchValue={search}
        onSearchChange={setSearch}
        loading={loading}
        error={error || actionError}
        onRefresh={refresh}
        stats={[
          ["Total Coupons", String(all.length)],
          ["Active Coupons", String(all.filter((o) => o.status === "active").length), "green"],
          ["Paused", String(all.filter((o) => o.status === "paused").length), "orange"],
          ["Redemptions", String(all.reduce((s, o) => s + Number(o.redemptions || 0), 0))],
        ]}
        tabs={["All", "active", "paused", "draft"]}
        activeTab={tab}
        onTabChange={setTab}
        search="Search by code or title..."
        table={
          <AdminTable
            rows={rows}
            columns={columns}
            emptyText="No promotional offers found."
            renderMenu={(row) => (
              <div className="admin-row-menu">
                <button type="button" onClick={() => void toggleStatus(row)}>
                  {row.status === "active" ? "Pause Offer" : "Activate Offer"}
                </button>
                <button type="button" className="danger" onClick={() => void remove(row)}>
                  <Trash2 size={15} /> Delete
                </button>
              </div>
            )}
          />
        }
      />
      {modalOpen ? (
        <AdminFormModal title="Create Coupon / Offer" onClose={() => setModalOpen(false)}>
          <label className="admin-field">
            <span>Offer Title <i>*</i></span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="First Quarter Promo" />
          </label>
          <label className="admin-field">
            <span>Coupon Code <i>*</i></span>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SAVE15" />
          </label>
          <label className="admin-field">
            <span>Discount Type</span>
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #CBD5E1" }}>
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (INR)</option>
            </select>
          </label>
          <label className="admin-field">
            <span>Discount Value</span>
            <input type="number" min="0" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} />
          </label>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 12 }}>
            <button type="button" className="admin-secondary" disabled={busy} onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="button" className="admin-primary single" disabled={busy} onClick={() => void handleCreate()}>{busy ? "Creating…" : "Create"}</button>
          </div>
        </AdminFormModal>
      ) : null}
    </>
  );
}

interface TicketRow {
  id: string;
  workspace_id: string;
  issue_type: string;
  subject: string;
  priority: "low" | "normal" | "high" | "urgent";
  status: string;
  created_at: string;
}

function SupportAdminPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const { data, loading, error, refresh } = useAdminResource<{ items: TicketRow[]; total: number }>("support", search);
  const all = data?.items || [];
  const rows = useMemo(() => {
    if (tab === "All") return all;
    return all.filter((r) => r.status.toLowerCase() === tab.toLowerCase());
  }, [all, tab]);

  const updateTicket = async (id: string, status: string) => {
    await adminApi("support", { method: "PATCH", body: JSON.stringify({ id, status }) });
    refresh();
  };

  const columns: AdminTableColumn<TicketRow>[] = [
    { key: "subject", label: "Ticket", render: (row) => <TwoLine title={row.subject} detail={row.issue_type} /> },
    { key: "priority", label: "Priority", width: "120px", render: (row) => <Badge tone={row.priority === "urgent" || row.priority === "high" ? "red" : "gray"}>{row.priority.toUpperCase()}</Badge> },
    { key: "status", label: "Status", width: "140px", render: (row) => <Badge tone={row.status === "resolved" || row.status === "closed" ? "green" : row.status === "in_progress" ? "blue" : "orange"}>{row.status.toUpperCase()}</Badge> },
    { key: "created", label: "Created", width: "130px", render: (row) => fmtDate(row.created_at) },
  ];

  return (
    <ListPage
      title="Support & Operations"
      heading="Support & Operations"
      detail="Manage workspace support tickets and vendor listing reports."
      searchValue={search}
      onSearchChange={setSearch}
      loading={loading}
      error={error}
      onRefresh={refresh}
      hideAction
      stats={[
        ["Total Tickets", String(all.length)],
        ["Open", String(all.filter((t) => t.status === "open").length), "orange"],
        ["In Progress", String(all.filter((t) => t.status === "in_progress").length), "blue"],
        ["Resolved / Closed", String(all.filter((t) => ["resolved", "closed"].includes(t.status)).length), "green"],
      ]}
      tabs={["All", "open", "in_progress", "resolved", "closed"]}
      activeTab={tab}
      onTabChange={setTab}
      search="Search tickets by subject or category..."
      table={
        <AdminTable
          rows={rows}
          columns={columns}
          emptyText="No support tickets found."
          renderMenu={(row) => (
            <div className="admin-row-menu">
              <button type="button" onClick={() => void updateTicket(row.id, "in_progress")}>Mark In Progress</button>
              <button type="button" onClick={() => void updateTicket(row.id, "resolved")}>Mark Resolved</button>
              <button type="button" onClick={() => void updateTicket(row.id, "closed")}>Close Ticket</button>
            </div>
          )}
        />
      }
    />
  );
}

interface ContactSubmissionRow {
  id: string;
  kind: "contact" | "demo";
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  subject: string | null;
  status: "new" | "reviewed" | "replied" | "archived";
  created_at: string;
}

function ContactsAdminPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const { data, loading, error, refresh } = useAdminResource<{ items: ContactSubmissionRow[]; total: number }>(
    "contacts",
    search,
  );
  const all = data?.items || [];
  const rows = useMemo(() => {
    if (tab === "All") return all;
    return all.filter((r) => r.kind === tab.toLowerCase());
  }, [all, tab]);

  const updateStatus = async (id: string, status: string) => {
    await adminApi("contacts", { method: "PATCH", body: JSON.stringify({ id, status }) });
    refresh();
  };

  const columns: AdminTableColumn<ContactSubmissionRow>[] = [
    { key: "name", label: "Contact Name", width: "220px", render: (row) => <TwoLine title={row.name} detail={row.company || "Individual"} /> },
    { key: "email", label: "Email", width: "220px", render: (row) => row.email },
    { key: "phone", label: "Phone", width: "160px", render: (row) => row.phone || "—" },
    { key: "kind", label: "Form", width: "140px", render: (row) => <TwoLine title={row.kind.toUpperCase()} detail={row.subject || "—"} /> },
    { key: "status", label: "Status", width: "120px", render: (row) => <Badge tone={row.status === "replied" ? "green" : row.status === "new" ? "orange" : "blue"}>{row.status.toUpperCase()}</Badge> },
    { key: "received", label: "Received On", width: "130px", render: (row) => fmtDate(row.created_at) },
  ];

  return (
    <ListPage
      title="Contact Submissions"
      heading="Contact Submissions"
      detail="View and triage inbound enquiries from website contact and demo forms."
      searchValue={search}
      onSearchChange={setSearch}
      loading={loading}
      error={error}
      onRefresh={refresh}
      hideAction
      stats={[
        ["Total Submissions", String(all.length)],
        ["New", String(all.filter((c) => c.status === "new").length), "orange"],
        ["Reviewed", String(all.filter((c) => c.status === "reviewed").length), "blue"],
        ["Replied", String(all.filter((c) => c.status === "replied").length), "green"],
      ]}
      tabs={["All", "contact", "demo"]}
      activeTab={tab}
      onTabChange={setTab}
      search="Search contact name, email, or company..."
      table={
        <AdminTable
          rows={rows}
          columns={columns}
          emptyText="No contact submissions received yet."
          renderMenu={(row) => (
            <div className="admin-row-menu">
              <button type="button" onClick={() => void updateStatus(row.id, "reviewed")}>Mark Reviewed</button>
              <button type="button" onClick={() => void updateStatus(row.id, "replied")}>Mark Replied</button>
              <button type="button" onClick={() => void updateStatus(row.id, "archived")}>Archive</button>
            </div>
          )}
        />
      }
    />
  );
}

function ListPage({
  title,
  heading,
  detail,
  action,
  onAction,
  stats,
  search,
  searchValue,
  onSearchChange,
  tabs,
  activeTab,
  onTabChange,
  table,
  hideAction = false,
  loading,
  error,
  onRefresh,
}: {
  title: string;
  heading: string;
  detail: string;
  action?: string;
  onAction?: () => void;
  stats?: string[][];
  search: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  tabs?: string[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  table: ReactNode;
  hideAction?: boolean;
  loading?: boolean;
  error?: string | null;
  onRefresh?: () => void;
}) {
  return (
    <AdminShell title={title} actionLabel={action || "New"} onAction={!hideAction ? onAction : undefined} searchValue={searchValue} onSearchChange={onSearchChange}>
      <section className="admin-page-stack">
        <PageHeading
          title={heading}
          detail={detail}
          actions={!hideAction && action && onAction ? <button type="button" className="admin-primary single" onClick={onAction}><Plus size={18} />{action}</button> : undefined}
        />
        {stats && <div className="admin-stat-grid">{stats.map(([label, value, tone]) => <StatCard key={label} label={label} value={loading ? "…" : value} tone={tone as BadgeTone} />)}</div>}
        <div className="admin-table-toolbar">
          {tabs && <Segmented items={tabs} active={activeTab} onChange={onTabChange} />}
          <label className="admin-search admin-content-search">
            <Search size={16} />
            <input placeholder={search} value={searchValue ?? ""} onChange={(e) => onSearchChange?.(e.target.value)} />
          </label>
          {onRefresh ? (
            <button type="button" className="admin-secondary square" aria-label="Refresh" onClick={onRefresh}>
              <RefreshCw size={16} />
            </button>
          ) : null}
        </div>
        {error ? <AdminErrorBox error={error} onRetry={onRefresh || (() => {})} /> : loading ? <Panel><p style={{ padding: 24, color: "#64748B", textAlign: "center" }}>Loading…</p></Panel> : table}
      </section>
    </AdminShell>
  );
}

function AdminTable<T>({
  columns,
  rows,
  emptyText = "No records found.",
  renderMenu,
}: {
  columns: AdminTableColumn<T>[];
  rows: T[];
  emptyText?: string;
  renderMenu?: (row: T) => ReactNode;
}) {
  const [open, setOpen] = useState(0);
  return (
    <Panel className="admin-table-panel">
      <div className="admin-table-scroll">
        <table className="admin-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} style={{ width: c.width }}>
                  {c.label}
                </th>
              ))}
              {renderMenu ? <th /> : null}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (renderMenu ? 1 : 0)} style={{ textAlign: "center", padding: 32, color: "#64748B" }}>
                  {emptyText}
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={index}>
                  {columns.map((c) => (
                    <td key={c.key} style={{ width: c.width }}>
                      {c.render(row)}
                    </td>
                  ))}
                  {renderMenu ? (
                    <td className="admin-actions-cell">
                      <button type="button" onClick={() => setOpen(open === index + 1 ? 0 : index + 1)} aria-label="Row actions">
                        <MoreHorizontal size={18} />
                      </button>
                      {open === index + 1 ? (
                        <div onClick={() => setOpen(0)}>{renderMenu(row)}</div>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function AdminFormModal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 90,
        background: "rgba(15, 23, 42, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="admin-panel"
        style={{ width: "100%", maxWidth: 460, padding: 24, display: "flex", flexDirection: "column", gap: 12 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0, fontSize: 18 }}>{title}</h3>
          <button type="button" className="admin-icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PageHeading({ title, detail, actions }: { title: string; detail: string; actions?: ReactNode }) {
  return <div className="admin-page-heading"><div><h2>{title}</h2><p>{detail}</p></div>{actions && <div className="admin-heading-actions">{actions}</div>}</div>;
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`admin-panel ${className}`}>{children}</div>;
}

function SectionTitle({ title, detail }: { title: string; detail?: string }) {
  return <div className="admin-section-title"><h3>{title}</h3>{detail && <p>{detail}</p>}</div>;
}

function Metric({ value, label }: { value: string; label: string }) {
  return <div className="admin-metric"><div><strong>{value}</strong></div><small>{label}</small></div>;
}

function MetricRow({ icon: Icon, value, label }: { icon: typeof Gauge; value: string; label: string }) {
  return <div className="admin-blue-metric"><span><Icon size={18} /></span><div><strong>{value}</strong><small>{label}</small></div></div>;
}

function StatCard({ label, value, tone }: { label: string; value: string; tone?: BadgeTone }) {
  return <div className="admin-stat-card"><span>{label}</span><strong className={tone ? `tone-${tone}` : ""}>{value}</strong></div>;
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return <Panel className="admin-kpi-card"><span>{label}</span><strong>{value}</strong><small>{sub}</small></Panel>;
}

function ChartTabs({ legend }: { legend: string[] }) {
  return <div className="admin-chart-tabs"><div /><p><i />{legend[0]}<b />{legend[1]}</p></div>;
}

function LineChart({ series = [], labels = [] }: { series?: number[]; labels?: string[] }) {
  const maxVal = Math.max(1, ...series);
  const pts = series.length >= 2
    ? series.map((v, idx) => `${((idx / (series.length - 1)) * 900).toFixed(0)},${(190 - (v / maxVal) * 150).toFixed(0)}`).join(" L ")
    : series.length === 1
      ? `0,${(190 - (series[0] / maxVal) * 150).toFixed(0)} L 900,${(190 - (series[0] / maxVal) * 150).toFixed(0)}`
      : "0,190 L 900,190";
  return (
    <div className="admin-line-chart">
      <svg viewBox="0 0 900 210" preserveAspectRatio="none">
        <path d={`M ${pts}`} />
        <path className="fill" d={`M ${pts} L 900,210 L 0,210 Z`} />
      </svg>
      <div>{(labels.length ? labels : ["No data"]).map((x) => <span key={x}>{x}</span>)}</div>
    </div>
  );
}

function Donut({ value, label, items = [] }: { value: string; label: string; items?: Array<{ label: string; count: number }> }) {
  return (
    <div className="admin-donut-wrap">
      <div className="admin-donut">
        <div className="admin-donut-center">
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      </div>
      <div className="admin-donut-legend">
        {items.length ? (
          items.map((it) => (
            <span key={it.label}>
              <i className="blue" />
              {it.label} <b>{it.count}</b>
            </span>
          ))
        ) : (
          <span>No active subscriptions</span>
        )}
      </div>
    </div>
  );
}

function OpsRow({ title, label, value }: { title: string; label: string; value: string }) {
  return <div className="admin-ops-row"><span><AlertTriangle size={17} /></span><div><b>{title}</b><small>{label}</small></div><strong>{value}</strong></div>;
}

function ActivityRow({ title, detail }: { title: string; detail: string }) {
  return <div className="admin-activity-row"><span><Building2 size={18} /></span><div><b>{title}</b><small>{detail}</small></div></div>;
}

function TwoLine({ title, detail }: { title: ReactNode; detail: ReactNode }) {
  return <div className="admin-two-line"><b>{title}</b><span>{detail}</span></div>;
}

function Badge({ children, tone }: { children: ReactNode; tone: BadgeTone }) {
  return <span className={`admin-badge tone-${tone}`}>{children}</span>;
}

function Segmented({
  items,
  active,
  onChange,
}: {
  items: string[];
  active?: string;
  onChange?: (item: string) => void;
}) {
  const [internal, setInternal] = useState(items[0]);
  const cur = active ?? internal;
  return (
    <div className="admin-segmented">
      {items.map((item) => (
        <button
          type="button"
          key={item}
          className={cur === item ? "active" : ""}
          onClick={() => {
            setInternal(item);
            onChange?.(item);
          }}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function useFilteredRows<T extends Record<string, unknown>>(rows: T[], query: string) {
  return useMemo(() => rows.filter((row) => Object.values(row).join(" ").toLowerCase().includes(query.toLowerCase())), [rows, query]);
}
