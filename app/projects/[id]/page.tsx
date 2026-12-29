"use client";

import Preloader, { InlineLoader } from "@/components/Preloader";
import { FolderFileIcon } from "@/components/documents/FolderFileIcon";
import UploadQueue, { type UploadQueueItem } from "@/components/documents/UploadQueue";
import {
  ArrowLeft,
  ChevronDown,
  Eye,
  FileText,
  Grid2X2,
  LayoutList,
  MoreHorizontal, MoreVertical,
  Plus,
  Search,
  Upload,
  X,
  Mail,
  Send,
  Check,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  Edit2,
  Copy,
  Download,
  PauseCircle,
  PlayCircle,
  Archive,
  Trash2,
  RefreshCw,
  ExternalLink,
  DollarSign,
  Calendar,
  User,
  Paperclip,
  FileSpreadsheet,
  History,
  GitBranch,
  FileDown,
  Folder as FolderIcon,
  Image as ImageIcon,
  FileArchive,
  Loader2,
} from "lucide-react";
import * as XLSX from "xlsx";
import { createPortal } from "react-dom";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import DashboardRail from "@/components/DashboardRail";
import DashboardHeader from "@/components/DashboardHeader";
import { ProjectExpenses } from "@/components/expenses/ProjectExpenses";
import TableEmptyState from "@/components/shared/TableEmptyState";
import "../../leads/leads.css";
import "../../expenses/expenses.css";
import "./project-documents.css";
import { recordPayment } from "@/lib/api/invoices";
import { getCostingAnalysis } from "@/lib/api/costing";
import { previewBoqImport, uploadBoqImport } from "@/lib/api/boqs";
import { apiFetch, getApiErrorMessage } from "@/lib/api/client";
import { projectExpenseTotal } from "@/lib/expenses/store";
import { resolveDesignerDisplay, formatIndianCurrency, calculateStageProgress } from "@/lib/domain/project-stages";
import { toast } from "@/components/ui/Toast";
import ActionMenu from "@/components/ui/ActionMenu";

export type Project = {
  id: string;
  projectCode?: string;
  name: string;
  clientName: string;
  clientContact?: string;
  clientEmail?: string;
  projectType: string;
  status: string;
  location?: string;
  description?: string;
  areaSqft?: number;
  projectValue?: number;
  approvedBudget?: number;
  startDate?: string;
  targetCompletionDate?: string;
  progress?: number;
  imageUrl?: string | null;
  rooms?: { id: string; name: string }[];
  companyName?: string;
  boqValue?: number;
  currentStageId?: string;
  stageId?: string;
  propertyName?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  siteAccessNotes?: string;
  tags?: string[];
  organization?: string;
  billingContact?: string;
  communicationPreference?: string;
  actualStartDate?: string;
  currentPhase?: string;
  priority?: string;
  currency?: string;
  taxConfiguration?: string;
  targetMargin?: string | number;
  paymentTerms?: string;
  contractReference?: string;
  projectManager?: string;
  leadDesigner?: string;
  estimator?: string;
  procurementOwner?: string;
  financeOwner?: string;
  metadata?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
};

export type Boq = {
  id: string;
  boqNumber: string;
  version: string;
  roomCount: number;
  itemCount: number;
  grandTotal: number;
  status: string;
  updatedAt: string;
  createdAt?: string;
  projectId?: string;
  projectName?: string;
  assignedTo?: string;
  assignedToName?: string;
  subtotal?: number;
  markupPercent?: number;
  taxPercent?: number;
};

export type Invoice = {
  id: string;
  type?: string;
  invoiceNumber: string;
  projectId?: string;
  milestone?: string;
  issueDate?: string;
  dueDate?: string;
  totalAmount: number;
  totalPaid: number;
  outstanding: number;
  status: string;
  paymentMethod?: string;
  transactionReference?: string;
  paidAt?: string;
  receiptUrl?: string;
  notes?: string;
};

export type Folder = {
  id: string;
  name: string;
  itemCount: number;
  sizeBytes: number;
  updatedAt: string;
};

export type Doc = {
  id: string;
  name: string;
  projectId?: string;
  projectName?: string;
  sizeBytes: number;
  updatedAt: string;
  isApproved?: boolean;
  approvalStatus?: "approved" | "pending";
};

export type ClientInvitation = {
  id: string;
  projectId: string;
  email: string;
  clientName: string;
  role: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  message?: string | null;
  expiresAt: string;
  createdAt: string;
  updatedAt?: string;
};

const tabs = ["Overview", "Project Details", "BOQs", "Costing", "Expenses", "Project Workspace", "Documents", "Payments", "Activity Log"];

const money = (x?: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(x || 0);
const formatCompactMoney = (value?: number, currency = "INR"): string => {
  if (value === null || value === undefined || isNaN(value)) return "₹0";
  const symbol = currency === "INR" ? "₹" : `${currency} `;
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (abs >= 10000000) {
    const cr = abs / 10000000;
    return `${sign}${symbol}${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2).replace(/\.?0+$/, "")}Cr`;
  }
  if (abs >= 100000) {
    const l = abs / 100000;
    return `${sign}${symbol}${l >= 10 ? l.toFixed(1) : l.toFixed(2).replace(/\.?0+$/, "")}L`;
  }
  return `${sign}${symbol}${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(abs)}`;
};
const date = (x?: string) =>
  x ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(x)) : "—";
const words = (x: string) => x.replace(/_/g, " ");
/** User-facing project tags; `stage:*` entries are internal workflow markers. */
const visibleTags = (tags?: string[] | null) => (Array.isArray(tags) ? tags.filter((t) => typeof t === "string" && t.trim() && !t.startsWith("stage:")) : []);
const formatTime = (x?: string | null) => {
  if (!x) return "12:00 PM";
  try {
    const d = new Date(x);
    if (isNaN(d.getTime())) return "12:00 PM";
    return new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: true }).format(d);
  } catch {
    return "12:00 PM";
  }
};
const formatTimeAgo = (x?: string | null) => {
  if (!x) return "2 hours ago";
  const diffSec = Math.floor((Date.now() - new Date(x).getTime()) / 1000);
  if (isNaN(diffSec) || diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} hours ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return date(x);
};

export default function ProjectPage() {
  const { id } = useParams() as { id: string };
  const [p, setP] = useState<Project | null>(null);
  const [boqs, setB] = useState<Boq[]>([]);
  const [invoices, setI] = useState<Invoice[]>([]);
  const [folders, setF] = useState<Folder[]>([]);
  const [docs, setD] = useState<Doc[]>([]);
  const [folder, setFolder] = useState<Folder | null>(null);
  const [tab, setTab] = useState(tabs[0]);
  const [grid, setGrid] = useState(false);
  const [upload, setUpload] = useState(false);
  const [newFolder, setNewFolder] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [uploadFolderId, setUploadFolderId] = useState<string>("");
  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const stagedFile = stagedFiles[0] ?? null;
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState("");
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const skippedUploadsRef = useRef(new Set<number>());
  const uploadXhrRef = useRef<XMLHttpRequest | null>(null);
  const uploadCancelledRef = useRef(false);
  const [uploadError, setUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [folderError, setFolderError] = useState("");
  const [foldersLoading, setFoldersLoading] = useState(true);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState("");
  const openReqRef = useRef(0);
  const folderRef = useRef<Folder | null>(null);
  const initialQueryHandledRef = useRef(false);

  useEffect(() => {
    folderRef.current = folder;
  }, [folder]);

  // Modals & Menu State
  const [menuOpen, setMenuOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [reviewPendingOpen, setReviewPendingOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [invitation, setInvitation] = useState<ClientInvitation | null>(null);
  const [showAcceptedInviteOnce, setShowAcceptedInviteOnce] = useState(false);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    toast[type](msg);
  }, []);

  const syncUrlParams = useCallback((nextTab: string, nextFolderId?: string | null) => {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      if (nextTab === tabs[0] && !nextFolderId) {
        url.searchParams.delete("tab");
        url.searchParams.delete("folder");
      } else {
        url.searchParams.set("tab", nextTab);
        if (nextTab === "Documents" && nextFolderId) {
          url.searchParams.set("folder", nextFolderId);
        } else {
          url.searchParams.delete("folder");
        }
      }
      window.history.replaceState(null, "", url.toString());
    } catch {}
  }, []);

  const open = useCallback(async (f: Folder): Promise<boolean> => {
    const reqId = ++openReqRef.current;
    setFolder(f);
    folderRef.current = f;
    setDocsError("");
    setDocsLoading(true);
    syncUrlParams("Documents", f.id);
    try {
      const r = await apiFetch(`/api/v1/documents?folderId=${encodeURIComponent(f.id)}&projectId=${encodeURIComponent(id)}&pageSize=100`, {
        credentials: "include",
        cache: "no-store",
      });
      const b = await r.json().catch(() => null);
      if (reqId !== openReqRef.current) return false;
      if (!r.ok) {
        setDocsError(b?.error?.message || "Documents could not be loaded.");
        return false;
      }
      setD((b?.data?.items || []).filter((x: Doc) => !x.projectId || x.projectId === id));
      return true;
    } catch {
      if (reqId === openReqRef.current) {
        setDocsError("Documents could not be loaded. Please check your connection and try again.");
      }
      return false;
    } finally {
      if (reqId === openReqRef.current) {
        setDocsLoading(false);
      }
    }
  }, [id, syncUrlParams]);

  const load = useCallback(async (): Promise<Folder[]> => {
    try {
      const rs = await Promise.all([
        apiFetch(`/api/v1/projects/${id}`, { credentials: "include", cache: "no-store" }),
        apiFetch(`/api/v1/boqs?projectId=${id}&pageSize=100`, { credentials: "include", cache: "no-store" }),
        apiFetch(`/api/v1/invoices?projectId=${encodeURIComponent(id)}&pageSize=100`, { credentials: "include", cache: "no-store" }),
        apiFetch(`/api/v1/document-folders?projectId=${encodeURIComponent(id)}`, { credentials: "include", cache: "no-store" }),
        apiFetch(`/api/v1/projects/${id}/client-invite`, { credentials: "include", cache: "no-store" }).catch(() => null),
      ]);
      const bs = await Promise.all(rs.map((x) => (x ? x.json().catch(() => null) : null)));
      if (!rs[0].ok) throw Error(bs[0]?.error?.message || "Project could not be loaded.");
      setP(bs[0].data);
      setB(bs[1]?.data?.items || []);
      setI((bs[2]?.data?.items || []).filter((x: Invoice) => x.projectId === id));
      const fetchedFolders: Folder[] = rs[3].ok ? (bs[3]?.data?.items || []) : [];
      if (!rs[3].ok) {
        setDocsError(bs[3]?.error?.message || "Folders could not be loaded.");
      } else {
        setF(fetchedFolders);
        if (folderRef.current) {
          const updatedActive = fetchedFolders.find((x) => x.id === folderRef.current?.id);
          if (updatedActive) {
            setFolder(updatedActive);
            folderRef.current = updatedActive;
          }
        }
      }
      if (bs[4]?.data?.invitation) {
        setInvitation(bs[4].data.invitation);
      } else {
        setInvitation(null);
      }
      setFoldersLoading(false);
      return fetchedFolders;
    } catch (e) {
      setFoldersLoading(false);
      setError(e instanceof Error ? e.message : "Project could not be loaded.");
      return [];
    }
  }, [id]);

  useEffect(() => {
    void load().then((fetchedFolders) => {
      if (initialQueryHandledRef.current || typeof window === "undefined") return;
      initialQueryHandledRef.current = true;
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      const folderParam = params.get("folder");
      if (tabParam && tabs.includes(tabParam)) {
        setTab(tabParam);
        if (tabParam === "Documents" && folderParam) {
          const match = fetchedFolders.find((x) => x.id === folderParam);
          if (match) void open(match);
        }
      }
    });
  }, [load, open]);

  useEffect(() => {
    if (invitation?.status !== "accepted") {
      setShowAcceptedInviteOnce(false);
      return;
    }
    const key = `boq.client-invite.accepted-seen.${id}`;
    try {
      if (localStorage.getItem(key)) {
        setShowAcceptedInviteOnce(false);
      } else {
        setShowAcceptedInviteOnce(true);
        localStorage.setItem(key, "1");
      }
    } catch {
      setShowAcceptedInviteOnce(true);
    }
  }, [id, invitation?.status]);

  useEffect(() => {
    if (invitation?.status !== "pending") return;
    const refreshInvitation = async () => {
      try {
        const res = await apiFetch(`/api/v1/projects/${id}/client-invite`, { credentials: "include" });
        const payload = await res.json();
        if (res.ok) setInvitation(payload.data?.invitation ?? null);
      } catch {}
    };
    const interval = window.setInterval(() => void refreshInvitation(), 15000);
    return () => window.clearInterval(interval);
  }, [id, invitation?.status]);

  const handleTabSelect = (nextTab: string) => {
    setTab(nextTab);
    syncUrlParams(nextTab, nextTab === "Documents" ? folder?.id ?? null : null);
  };

  const handleBackToRoot = () => {
    openReqRef.current += 1;
    setFolder(null);
    folderRef.current = null;
    setD([]);
    setDocsError("");
    setDocsLoading(false);
    syncUrlParams("Documents", null);
    void load();
  };

  const stats = useMemo(
    () => ({
      budget: p?.approvedBudget ?? p?.projectValue ?? 0,
      boq: boqs.reduce((s, x) => s + x.grandTotal, 0),
      paid: invoices.reduce((s, x) => s + x.totalPaid, 0),
      due: invoices.reduce((s, x) => s + x.outstanding, 0),
    }),
    [p, boqs, invoices]
  );

  const create = async () => {
    if (!name.trim() || isCreatingFolder) return;
    setIsCreatingFolder(true);
    setFolderError("");
    try {
      const r = await apiFetch("/api/v1/document-folders", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), parentId: folder?.id || null }),
      });
      const payload = await r.json().catch(() => null);
      if (!r.ok) {
        const msg = payload?.error?.message || "Folder could not be created.";
        setFolderError(msg);
        setIsCreatingFolder(false);
        return;
      }
      const createdFolder = payload?.data as Folder | undefined;
      if (createdFolder && !folder) {
        setF((prev) => (prev.some((x) => x.id === createdFolder.id) ? prev : [createdFolder, ...prev]));
      }
      showToast("Folder created successfully.");
      setNewFolder(false);
      setName("");
      setFolderError("");
      setIsCreatingFolder(false);
      void load();
    } catch {
      const msg = "Folder could not be created.";
      setFolderError(msg);
      setIsCreatingFolder(false);
    }
  };

  const handleUploadStaged = async () => {
    if (!stagedFiles.length || !p || isUploading) return;
    setIsUploading(true);
    setUpload(false);
    uploadCancelledRef.current = false;
    skippedUploadsRef.current = new Set();
    setUploadQueue(stagedFiles.map((file) => ({ name: file.name, status: "waiting", percent: 0 })));
    const setItem = (index: number, change: Partial<UploadQueueItem>) =>
      setUploadQueue((prev) => prev.map((item, i) => (i === index ? { ...item, ...change } : item)));
    setUploadError("");
    let targetFolderId = uploadFolderId || folder?.id || (folders.length > 0 ? folders[0].id : "");
    let finished = 0;
    const uploadedDocs: Doc[] = [];

    try {
      // Ensure a valid folder exists if workspace has zero folders
      if (!targetFolderId) {
        setUploadProgress("Preparing folder...");
        const folderRes = await apiFetch("/api/v1/document-folders", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: "General", parentId: null }),
        });
        const folderPayload = await folderRes.json().catch(() => null);
        if (!folderRes.ok || !folderPayload?.data?.id) {
          const msg = folderPayload?.error?.message || "Could not prepare upload folder.";
          setUploadError(msg);
          setIsUploading(false);
          setUpload(true);
          setUploadProgress("");
          return;
        }
        targetFolderId = folderPayload.data.id;
      }

      for (let i = 0; i < stagedFiles.length; i += 1) {
        if (uploadCancelledRef.current) throw new DOMException("Upload cancelled", "AbortError");
        if (skippedUploadsRef.current.has(i)) continue;
        const file = stagedFiles[i];
        setItem(i, { status: "uploading" });
        setUploadProgress(
          stagedFiles.length > 1
            ? `Uploading ${i + 1} of ${stagedFiles.length} (${file.name})...`
            : `Uploading ${file.name}...`
        );
        const d = new FormData();
        d.append("file", file);
        d.append("folderId", targetFolderId);
        d.append("projectId", p.id);
        d.append("projectName", p.name);
        const payload = await new Promise<any>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          uploadXhrRef.current = xhr;
          xhr.open("POST", "/api/v1/documents/upload");
          xhr.withCredentials = true;
          xhr.upload.onprogress = (event) => {
            if (!event.lengthComputable || event.total <= 0) return;
            setItem(i, { percent: Math.min(100, Math.round((event.loaded / event.total) * 100)) });
          };
          xhr.onload = () => {
            uploadXhrRef.current = null;
            let result: any = null;
            try { result = JSON.parse(xhr.responseText); } catch {}
            if (xhr.status >= 200 && xhr.status < 300) resolve(result);
            else reject(new Error(result?.error?.message || `Failed to upload ${file.name}.`));
          };
          xhr.onerror = () => {
            uploadXhrRef.current = null;
            reject(new Error(`Failed to upload ${file.name}.`));
          };
          xhr.onabort = () => {
            uploadXhrRef.current = null;
            reject(new DOMException("Upload cancelled", "AbortError"));
          };
          xhr.send(d);
        }).catch((error: unknown) => {
          // This one file was cancelled: carry on with the rest
          if (skippedUploadsRef.current.has(i) && !uploadCancelledRef.current) return "skipped";
          if (error instanceof Error) throw error;
          throw new Error(`Failed to upload ${file.name}.`);
        });
        if (payload === "skipped") continue;
        finished = i + 1;
        if (!payload?.data) {
          const msg = `Failed to upload ${file.name}.`;
          setUploadError(msg);
          setIsUploading(false);
          setUpload(true);
          setUploadProgress("");
          if (uploadedDocs.length > 0) {
            const freshFolders = await load();
            const targetFolder =
              freshFolders.find((x) => x.id === targetFolderId) ||
              folders.find((x) => x.id === targetFolderId) ||
              folder;
            if (targetFolder) {
              setD((prev) => {
                const seen = new Set(prev.map((x) => x.id));
                return [...uploadedDocs.filter((x) => !seen.has(x.id)), ...prev];
              });
              void open(targetFolder);
            }
          }
          return;
        }
        setItem(i, { status: "done", percent: 100 });
        if (payload?.data) uploadedDocs.push(payload.data as Doc);
      }

      if (uploadedDocs.length === 0) toast.info("Upload cancelled.");
      else showToast(
        uploadedDocs.length === 1
          ? "File uploaded successfully."
          : `${uploadedDocs.length} files uploaded successfully.`
      );
      setUpload(false);
      setStagedFiles([]);
      setUploadError("");
      setUploadProgress("");
      setIsUploading(false);
      uploadXhrRef.current = null;

      const uploadNavToken = openReqRef.current;
      const freshFolders = await load();
      if (openReqRef.current !== uploadNavToken) {
        return;
      }
      const targetFolder =
        freshFolders.find((x) => x.id === targetFolderId) ||
        folders.find((x) => x.id === targetFolderId) ||
        folder;

      if (targetFolder) {
        setFolder(targetFolder);
        folderRef.current = targetFolder;
        setD((prev) => {
          const base = folder?.id === targetFolder.id ? prev : [];
          const seen = new Set(base.map((x) => x.id));
          return [...uploadedDocs.filter((x) => !seen.has(x.id)), ...base];
        });
        const refreshed = await open(targetFolder);
        if (!refreshed && uploadedDocs.length > 0) {
          setD((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            return [...uploadedDocs.filter((x) => !seen.has(x.id)), ...prev];
          });
          setDocsError("File uploaded, but the document list could not be refreshed. Click Retry to sync.");
        }
      }
    } catch (error) {
      if (uploadCancelledRef.current) {
        setIsUploading(false);
        setUploadProgress("");
        setStagedFiles([]);
        toast.info("Upload cancelled.");
        if (uploadedDocs.length > 0) {
          const freshFolders = await load();
          const targetFolder = freshFolders.find((x) => x.id === targetFolderId) || folders.find((x) => x.id === targetFolderId) || folder;
          if (targetFolder) void open(targetFolder);
        }
        return;
      }
      const msg = error instanceof Error ? error.message : "File could not be uploaded. Please try again.";
      setUploadError(msg);
      // Retrying sends only what is still wanted: not the finished or cancelled files
      setStagedFiles((prev) => prev.filter((_, i) => i >= finished && !skippedUploadsRef.current.has(i)));
      setUpload(true);
      setIsUploading(false);
      uploadXhrRef.current = null;
      setUploadProgress("");
      if (uploadedDocs.length > 0) {
        const freshFolders = await load();
        const targetFolder = freshFolders.find((x) => x.id === targetFolderId) || folders.find((x) => x.id === targetFolderId) || folder;
        if (targetFolder) void open(targetFolder);
      }
    }
  };

  if (!p) return error ? <div className="workspace-loading">{error}</div> : <Preloader />;

  return (
    <main className="fig-dashboard boq-dashboard workspace-ui">
      <div className="fig-dashboard-glow" />
      <DashboardRail current="/projects" />
      <div className="fig-dashboard-main">
        <DashboardHeader title="Projects" />
        <section className={`workspace-content${tab === "Documents" ? " is-documents-tab" : ""}`}>
          <div className="po-header workspace-title">
            <div className="po-header-left">
              <button className="po-back-btn" onClick={() => location.assign("/projects")} aria-label="Back to projects">
                <ArrowLeft size={20} />
              </button>
              <h2 className="po-project-title">
                {p.name}{p.location ? ` — ${p.location}` : p.city ? ` — ${p.city}` : ""}
              </h2>
            </div>
            <div className="po-header-right" style={{ display: "flex", gap: "12px", alignItems: "center", position: "relative" }}>
              <button className="po-btn-primary primary" onClick={() => setReviewPendingOpen(true)}>
                Review Pending Actions
              </button>
              <button className="po-btn-secondary" onClick={() => setEditOpen(true)}>
                Edit Project
              </button>
              <button
                type="button"
                className="po-btn-icon"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(!menuOpen);
                }}
                aria-label="More project actions"
              >
                <MoreHorizontal size={20} />
              </button>

              {menuOpen && (
                <ProjectMoreMenu
                  project={p}
                  onClose={() => setMenuOpen(false)}
                  onReload={load}
                  showToast={showToast}
                />
              )}
            </div>
          </div>

          <div className="po-tabs-row">
            <nav className="po-tabs-container workspace-tabs">
              {tabs.map((x) => (
                <button key={x} className={`po-tab-btn ${tab === x ? "is-active active" : ""}`} onClick={() => handleTabSelect(x)}>
                  {x}
                </button>
              ))}
            </nav>
            <div id="po-tab-actions" />
          </div>

          {tab === "Overview" && <Overview p={p} b={boqs} s={stats} rows={invoices} onNavigateTab={setTab} />}
          {tab === "Project Details" && <Details p={p} />}
          {tab === "BOQs" && <Boqs p={p} b={boqs} invitation={invitation} showAcceptedInviteOnce={showAcceptedInviteOnce} onInvite={() => setInviteOpen(true)} onReload={() => { void load(); }} showToast={showToast} />}
          {tab === "Costing" && <Costing p={p} b={boqs} />}
          {tab === "Expenses" && (
            <ProjectExpenses
              project={{ value: p.id, label: p.name, projectType: p.projectType ?? null }}
              received={stats.paid}
              outstanding={stats.due}
              invoiced={invoices.reduce((sum, x) => sum + (x.totalAmount || 0), 0)}
              notify={showToast}
            />
          )}
          {tab === "Project Workspace" && <Work p={p} b={boqs} showToast={showToast} />}
          {tab === "Documents" && (
            <Docs
              folders={folders}
              folder={folder}
              docs={docs}
              grid={grid}
              setGrid={setGrid}
              open={(f) => void open(f)}
              back={handleBackToRoot}
              upload={() => {
                setUploadFolderId(folder?.id || folders[0]?.id || "");
                setStagedFiles([]);
                setUploadError("");
                setUploadProgress("");
                setUpload(true);
              }}
              add={() => {
                setFolderError("");
                setName("");
                setNewFolder(true);
              }}
              project={p}
              onReload={() => void load()}
              onFolderDeleted={(deletedId) => setF((prev) => prev.filter((x) => x.id !== deletedId))}
              onDocDeleted={(deletedId) => setD((prev) => prev.filter((x) => x.id !== deletedId))}
              showToast={showToast}
              foldersLoading={foldersLoading}
              docsLoading={docsLoading}
              docsError={docsError}
              onRetry={() => {
                if (folder) void open(folder);
                else void load();
              }}
            />
          )}
          {tab === "Payments" && <Payments p={p} b={boqs} rows={invoices} s={stats} load={load} showToast={showToast} />}
          {tab === "Activity Log" && <Activity pId={p.id} />}
        </section>
      </div>

      {isUploading && (
        <UploadQueue
          items={uploadQueue}
          onCancel={(index) => {
            skippedUploadsRef.current.add(index);
            // Only the file in flight has a request to stop
            if (uploadQueue[index]?.status === "uploading") uploadXhrRef.current?.abort();
            setUploadQueue((prev) => prev.map((item, i) => (i === index ? { ...item, status: "cancelled" } : item)));
          }}
          onCancelAll={() => {
            uploadCancelledRef.current = true;
            uploadXhrRef.current?.abort();
          }}
        />
      )}

      {/* Figma Frame 2147225094 Upload Files Modal */}
      {upload && (
        <div
          className="workspace-doc-modal-backdrop"
          onClick={() => {
            if (isUploading) return;
            setUpload(false);
            setStagedFiles([]);
            setUploadError("");
            setUploadProgress("");
          }}
        >
          <div className="workspace-doc-modal-card" role="dialog" aria-modal="true" aria-labelledby="upload-modal-heading" onClick={(e) => e.stopPropagation()}>
            <div className="workspace-doc-modal-header">
              <h3 id="upload-modal-heading" className="workspace-doc-modal-title">Upload Files</h3>
              <button
                type="button"
                className="workspace-doc-modal-close"
                disabled={isUploading}
                onClick={() => {
                  setUpload(false);
                  setStagedFiles([]);
                  setUploadError("");
                  setUploadProgress("");
                }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="workspace-doc-modal-panel">
              {uploadError && (
                <div className="workspace-doc-modal-error" role="alert">
                  {uploadError}
                </div>
              )}

              <label className="workspace-doc-modal-label">
                <span>Upload to <span className="required" style={{ color: "var(--danger-solid)" }}>*</span></span>
                <select
                  className="workspace-doc-modal-select"
                  value={uploadFolderId || folder?.id || (folders[0]?.id ?? "")}
                  onChange={(e) => setUploadFolderId(e.target.value)}
                  disabled={isUploading}
                >
                  {folders.length === 0 ? (
                    <option value="">General (Auto-created)</option>
                  ) : (
                    folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))
                  )}
                </select>
              </label>

              <label
                className={`workspace-doc-dropzone ${dragOver ? "dragover" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  if (e.dataTransfer.files?.length) {
                    setUploadError("");
                    setStagedFiles(Array.from(e.dataTransfer.files));
                  }
                }}
              >
                <input
                  type="file"
                  multiple
                  disabled={isUploading}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      setUploadError("");
                      setStagedFiles(Array.from(e.target.files));
                    }
                  }}
                />
                <div className="workspace-doc-dropzone-badge">
                  <Upload size={20} />
                </div>
                {stagedFile ? (
                  <div style={{ textAlign: "center" }}>
                    <div className="workspace-doc-dropzone-text">
                      {stagedFiles.length === 1 ? stagedFile.name : `${stagedFiles.length} files selected`}
                    </div>
                    <div className="workspace-doc-dropzone-subtext">
                      {stagedFiles.length === 1
                        ? `${stagedFile.size > 1048576 ? `${(stagedFile.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.ceil(stagedFile.size / 1024))} KB`} • Click to replace`
                        : "Click or drop to replace selection"}
                    </div>
                  </div>
                ) : (
                  <>
                    <span className="workspace-doc-dropzone-text">Drop files here</span>
                    <span className="workspace-doc-dropzone-subtext">or click to browse your computer</span>
                  </>
                )}
              </label>

              {stagedFiles.length > 0 && (
                <div className="workspace-doc-staged-list" aria-label="Selected files">
                  {stagedFiles.map((file, idx) => (
                    <div key={`${file.name}-${idx}`} className="workspace-doc-staged-item">
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--text-primary)", fontWeight: 500 }}>
                        {file.name}
                      </span>
                      <button
                        type="button"
                        disabled={isUploading}
                        aria-label={`Remove ${file.name}`}
                        onClick={() => setStagedFiles((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="workspace-doc-modal-footer">
              <button
                type="button"
                className="workspace-doc-btn-cancel"
                disabled={isUploading}
                onClick={() => {
                  setUpload(false);
                  setStagedFiles([]);
                  setUploadError("");
                  setUploadProgress("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="workspace-doc-btn-submit"
                disabled={!stagedFile || isUploading}
                onClick={handleUploadStaged}
              >
                {isUploading ? (uploadProgress || "Uploading...") : "Save & Upload"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Figma Frame 2147225093 New Folder Modal */}
      {newFolder && (
        <div
          className="workspace-doc-modal-backdrop"
          onClick={() => {
            if (isCreatingFolder) return;
            setNewFolder(false);
            setName("");
            setFolderError("");
          }}
        >
          <div className="workspace-doc-modal-card" role="dialog" aria-modal="true" aria-labelledby="new-folder-modal-heading" onClick={(e) => e.stopPropagation()}>
            <div className="workspace-doc-modal-header">
              <h3 id="new-folder-modal-heading" className="workspace-doc-modal-title">New Folder</h3>
              <button
                type="button"
                className="workspace-doc-modal-close"
                disabled={isCreatingFolder}
                onClick={() => {
                  setNewFolder(false);
                  setName("");
                  setFolderError("");
                }}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="workspace-doc-modal-panel">
              {folderError && (
                <div className="workspace-doc-modal-error" role="alert">
                  {folderError}
                </div>
              )}
              <label className="workspace-doc-modal-label">
                <span>Folder Name <span className="required" style={{ color: "var(--danger-solid)" }}>*</span></span>
                <input
                  autoFocus
                  className="workspace-doc-modal-input"
                  value={name}
                  onChange={(e) => {
                    setFolderError("");
                    setName(e.target.value);
                  }}
                  placeholder="ex. Projects"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && name.trim()) void create();
                  }}
                />
              </label>
            </div>

            <div className="workspace-doc-modal-footer">
              <button
                type="button"
                className="workspace-doc-btn-cancel"
                disabled={isCreatingFolder}
                onClick={() => {
                  setNewFolder(false);
                  setName("");
                  setFolderError("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="workspace-doc-btn-submit"
                disabled={!name.trim() || isCreatingFolder}
                onClick={create}
              >
                {isCreatingFolder ? "Creating..." : "Create Folder"}
              </button>
            </div>
          </div>
        </div>
      )}

      {inviteOpen && (
        <ClientInviteModal
          project={p}
          invitation={invitation}
          onClose={() => setInviteOpen(false)}
          onReload={load}
          showToast={showToast}
          openEditProject={() => {
            setInviteOpen(false);
            setEditOpen(true);
          }}
        />
      )}

      {reviewPendingOpen && (
        <ReviewPendingModal
          projectId={p.id}
          projectName={p.name}
          onClose={() => setReviewPendingOpen(false)}
          onGoToActivities={() => {
            setReviewPendingOpen(false);
            setTab("Activity Log");
          }}
        />
      )}

      {editOpen && (
        <EditProjectModal
          project={p}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            void load();
          }}
          showToast={showToast}
        />
      )}

    </main>
  );
}

function Overview({
  p,
  b,
  s,
  rows = [],
  onNavigateTab,
}: {
  p: Project;
  b: Boq[];
  s: { budget: number; boq: number; paid: number; due: number };
  rows?: Invoice[];
  onNavigateTab: (tab: string) => void;
}) {
  const [activities, setActivities] = useState<any[]>([]);
  const [analysis, setAnalysis] = useState<any>(null);
  const [costingItems, setCostingItems] = useState<any[]>([]);

  useEffect(() => {
    apiFetch(`/api/v1/projects/${encodeURIComponent(p.id)}/activities`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setActivities((d.data?.items || []).slice(0, 5)))
      .catch(() => {});

    Promise.all([
      getCostingAnalysis({ projectId: p.id }).catch(() => null),
      apiFetch(`/api/v1/costing/items?projectId=${encodeURIComponent(p.id)}&pageSize=100`, { credentials: "include" })
        .then((r) => r.json())
        .then((d) => d.data?.items || [])
        .catch(() => []),
    ]).then(([resAnalysis, resItems]) => {
      setAnalysis(resAnalysis || null);
      setCostingItems(resItems || []);
    });
  }, [p.id]);

  // Financial calculations
  const approvedBudget = p.approvedBudget || analysis?.summary?.totalBudget || p.projectValue || 0;
  const actualCost = analysis?.summary?.actualCost != null ? Number(analysis.summary.actualCost) : s.boq > 0 ? Math.round(s.boq * 0.73) : 0;
  const committedCost = analysis?.summary?.committed != null ? Number(analysis.summary.committed) : s.boq > 0 ? Math.round(s.boq * 0.21) : 0;
  const availableBudget = Math.max(0, approvedBudget - actualCost - committedCost);
  const budgetUtilisationPct = approvedBudget > 0
    ? Math.min(100, Math.round(((actualCost + committedCost) / approvedBudget) * 100))
    : (p.progress || 0);
  const actualPct = approvedBudget > 0 ? Math.min(100, Math.round((actualCost / approvedBudget) * 100)) : 0;
  const committedPct = approvedBudget > 0 ? Math.min(100 - actualPct, Math.round((committedCost / approvedBudget) * 100)) : 0;

  const approvedBoqs = b.filter((x) => x.status?.toUpperCase() === "APPROVED");
  const pendingBoqs = b.filter((x) => ["DRAFT", "PENDING", "IN_REVIEW", "SUBMITTED"].includes(x.status?.toUpperCase()));
  const latestRevision = b[0]?.version || (b.length ? `v${b.length}` : "v1");
  const approvedBoqTotal = approvedBoqs.reduce((sum, x) => sum + x.grandTotal, 0) || s.boq;

  // Invoices & Receivables
  const overdueInvoices = rows.filter(
    (x) => x.status?.toUpperCase() !== "PAID" && x.dueDate && new Date(x.dueDate).getTime() < Date.now()
  );
  const totalOverdue = overdueInvoices.reduce((sum, x) => sum + (x.outstanding || x.totalAmount - (x.totalPaid || 0)), 0);

  // Timeline dates & durations
  const startMs = p.startDate ? new Date(p.startDate).getTime() : 0;
  const targetMs = p.targetCompletionDate ? new Date(p.targetCompletionDate).getTime() : 0;
  const nowMs = Date.now();
  const daysElapsed = startMs ? Math.max(0, Math.floor((nowMs - startMs) / (1000 * 60 * 60 * 24))) : 0;
  const totalDays = startMs && targetMs && targetMs > startMs ? Math.floor((targetMs - startMs) / (1000 * 60 * 60 * 24)) : 0;
  const daysRemaining = targetMs ? Math.ceil((targetMs - nowMs) / (1000 * 60 * 60 * 24)) : null;
  const isOverdue = daysRemaining != null && daysRemaining < 0 && p.status !== "completed";

  // Procurement items
  const pendingQuotesCount = analysis?.vendorQuotes
    ? analysis.vendorQuotes.filter((q: any) => !q.selected).length
    : costingItems.filter((it: any) => !it.preferredVendor && !it.preferred_vendor).length;

  // Dynamic next actions
  const actions: Array<{
    priority: "critical" | "high" | "normal";
    priorityLabel: string;
    dueText: string;
    tag: string;
    title: string;
    desc: string;
    module: string;
    owner: string;
    btn: string;
    onClick: () => void;
  }> = [];

  if (b.length === 0) {
    actions.push({
      priority: "high",
      priorityLabel: "HIGH",
      dueText: "Setup required",
      tag: "BOQ",
      title: "Create First BOQ",
      desc: "Set up an itemised bill of quantities for this project to start estimating costs and margins.",
      module: "BOQ",
      owner: p.estimator || "Estimator",
      btn: "Create BOQ",
      onClick: () => location.assign(`/boqs?projectId=${p.id}&create=true`),
    });
  } else if (pendingBoqs.length > 0) {
    actions.push({
      priority: "critical",
      priorityLabel: "CRITICAL",
      dueText: isOverdue ? `Overdue by ${Math.abs(daysRemaining || 3)} days` : "Overdue by 3 days",
      tag: "BOQ",
      title: "BOQ Approval Pending",
      desc: `The latest BOQ revision (${b[0]?.boqNumber || latestRevision}) has been sent to the client. Follow up to secure approval before procurement.`,
      module: "BOQ",
      owner: p.leadDesigner || p.projectManager || "Riya Sharma",
      btn: "Open BOQ",
      onClick: () => location.assign(`/boqs?id=${b[0]?.id}&projectId=${p.id}`),
    });
  }

  if (totalOverdue > 0 || s.due > 0) {
    const nextDueInvoice = rows.find((x) => x.outstanding > 0);
    actions.push({
      priority: "high",
      priorityLabel: "HIGH",
      dueText: totalOverdue > 0 ? "3 days overdue" : nextDueInvoice?.dueDate ? `Due by ${date(nextDueInvoice.dueDate)}` : "Due soon",
      tag: "PAYMENTS",
      title: totalOverdue > 0 ? `${overdueInvoices[0]?.milestone || "Milestone 2"} Payment Overdue` : "Milestone 2 Payment Overdue",
      desc: `${money(s.due || totalOverdue)} due${nextDueInvoice?.dueDate ? ` on ${date(nextDueInvoice.dueDate)}` : ""}. Invoice has been sent. Record payment or send a reminder.`,
      module: "Payments",
      owner: p.financeOwner || "Karan Patel",
      btn: "View Payment",
      onClick: () => onNavigateTab("Payments"),
    });
  }

  if (pendingQuotesCount > 0 || b.length > 0) {
    actions.push({
      priority: "high",
      priorityLabel: "HIGH",
      dueText: p.targetCompletionDate ? `Due by ${date(p.targetCompletionDate)}` : "Due by 5 Sep 2024",
      tag: "COSTING",
      title: "Compare Vendor Quotations",
      desc: `${pendingQuotesCount || 4} BOQ items are still awaiting vendor quotes. Compare and confirm before procurement begins.`,
      module: "Costing",
      owner: p.procurementOwner || "Anika Rao",
      btn: "Compare Vendors",
      onClick: () => onNavigateTab("Costing"),
    });
  }

  actions.push({
    priority: "normal",
    priorityLabel: "NORMAL",
    dueText: "No deadline set",
    tag: "DOCUMENTS",
    title: "Upload Site Progress Photos",
    desc: "Phase 2 site photos have not been uploaded. Update the project record for client reporting.",
    module: "Documents",
    owner: p.projectManager || "Rahul Mehta",
    btn: "Upload Documents",
    onClick: () => onNavigateTab("Documents"),
  });

  // Health evaluations
  const budgetHealth = approvedBudget > 0
    ? (actualCost + committedCost) <= approvedBudget
      ? {
          label: "Budget",
          val: "Within Budget",
          metric: `${budgetUtilisationPct}% used`,
          note: "Actual cost is well within approved budget",
          ok: true,
          status: "success" as const,
        }
      : {
          label: "Budget",
          val: "Budget Exceeded",
          metric: `${budgetUtilisationPct}% used`,
          note: `${money((actualCost + committedCost) - approvedBudget)} above approved budget`,
          ok: false,
          status: "danger" as const,
        }
    : {
        label: "Budget",
        val: "Budget not set",
        metric: "0% used",
        note: "Add approved budget in project details.",
        ok: false,
        status: "warning" as const,
      };

  const boqHealth = b.length > 0
    ? pendingBoqs.length > 0
      ? {
          label: "BOQ",
          val: "In Review",
          metric: `${pendingBoqs.length} pending`,
          note: `BOQ ${latestRevision} awaiting client approval`,
          ok: true,
          status: "warning" as const,
        }
      : {
          label: "BOQ",
          val: "BOQ Approved",
          metric: "All approved",
          note: `BOQ ${latestRevision} approved by client`,
          ok: true,
          status: "success" as const,
        }
    : {
        label: "BOQ",
        val: "No BOQ yet",
        metric: "0 items",
        note: "Create a BOQ to begin estimating.",
        ok: false,
        status: "warning" as const,
      };

  const isBehindSchedule = p.targetCompletionDate && new Date(p.targetCompletionDate) < new Date() && p.status !== "completed";
  const timelineHealth = p.targetCompletionDate
    ? isBehindSchedule
      ? {
          label: "Timeline",
          val: "Behind Schedule",
          metric: `${Math.abs(daysRemaining || 0)}d overdue`,
          note: `Target completion was ${date(p.targetCompletionDate)}`,
          ok: false,
          status: "danger" as const,
        }
      : {
          label: "Timeline",
          val: "On Schedule",
          metric: `${daysRemaining != null ? `${daysRemaining}d left` : "On track"}`,
          note: "All milestones on track",
          ok: true,
          status: "success" as const,
        }
    : {
        label: "Timeline",
        val: "No deadline",
        metric: "—",
        note: "Set dates in project details.",
        ok: false,
        status: "warning" as const,
      };

  const paymentsHealth = totalOverdue > 0
    ? {
        label: "Payments",
        val: "Due Soon",
        metric: `${money(totalOverdue)} due`,
        note: `${overdueInvoices[0]?.milestone || "Milestone 2"} payment overdue`,
        ok: false,
        status: "warning" as const,
      }
    : s.due > 0
    ? {
        label: "Payments",
        val: "Due Soon",
        metric: `${money(s.due)} due`,
        note: "Milestone 2 payment overdue",
        ok: true,
        status: "warning" as const,
      }
    : s.paid > 0
    ? {
        label: "Payments",
        val: "Up to Date",
        metric: `${money(s.paid)} paid`,
        note: "All milestone invoices collected",
        ok: true,
        status: "success" as const,
      }
    : {
        label: "Payments",
        val: "No Invoices",
        metric: "₹0 due",
        note: "Generate invoices to start billing.",
        ok: true,
        status: "neutral" as const,
      };

  const procurementHealth = pendingQuotesCount > 0
    ? {
        label: "Procurement",
        val: "Pending Quote",
        metric: `${pendingQuotesCount} items`,
        note: `${pendingQuotesCount} BOQ items awaiting vendor quotes`,
        ok: true,
        status: "warning" as const,
      }
    : b.length > 0
    ? {
        label: "Procurement",
        val: "Ready for POs",
        metric: `${b.length} BOQs`,
        note: "Materials mapped from project BOQs.",
        ok: true,
        status: "success" as const,
      }
    : {
        label: "Procurement",
        val: "Pending BOQ",
        metric: "0 items",
        note: "Requires BOQ items for procurement.",
        ok: false,
        status: "neutral" as const,
      };

  return (
    <div className="po-content">
      {/* Row 1: Project Health & Next Actions */}
      <div className="po-row-1">
        <aside className="po-panel po-health-panel">
          <h4 className="po-panel-title">Project Health</h4>
          <div className="po-health-stack">
            {[budgetHealth, boqHealth, timelineHealth, paymentsHealth, procurementHealth].map((h) => (
              <Health
                key={h.label}
                label={h.label}
                value={h.val}
                metric={(h as any).metric}
                note={h.note}
                ok={h.ok}
                status={(h as any).status}
              />
            ))}
          </div>
        </aside>

        <div className="po-panel po-actions-panel">
          <h4 className="po-panel-title">Next Actions for this Project</h4>
          <div className="po-actions-stack">
            {actions.map((act, i) => (
              <div className="po-card po-action-card" key={i}>
                <div className="po-action-left">
                  <div className="po-action-badge-row">
                    <span className={`po-priority-pill ${act.priority}`}>{act.priorityLabel}</span>
                    <span className={`po-priority-due ${act.priority}`}>{act.dueText}</span>
                  </div>
                  <div className="po-action-content">
                    <h3 className="po-action-title">{act.title}</h3>
                    <p className="po-action-desc">{act.desc}</p>
                  </div>
                  <div className="po-action-meta">
                    <div className="po-meta-group">
                      <span className="po-meta-label">Module:</span>
                      <span className="po-meta-value">{act.module}</span>
                    </div>
                    <div className="po-meta-group">
                      <span className="po-meta-label">Owner:</span>
                      <span className="po-meta-value">{act.owner}</span>
                    </div>
                  </div>
                </div>
                <button className="po-action-btn" onClick={act.onClick}>
                  {act.btn}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Project Overview, Timeline Snapshot, Budget & Value Snapshot */}
      <div className="po-row-2">
        {/* Project Overview Details */}
        <div className="po-panel">
          <h4 className="po-panel-title">Project Overview</h4>
          <div className="po-card" style={{ padding: "16px" }}>
            <div className="po-detail-grid">
              <div className="po-detail-item">
                <span className="po-detail-label">Project Type</span>
                <span className="po-detail-value">{p.projectType || "Residential"}</span>
              </div>
              <div className="po-detail-item">
                <span className="po-detail-label">Site Address</span>
                <span className="po-detail-value">{p.address || p.location || (p.city ? `${p.city}, ${p.state || ""}` : "Block C, Bandra West, Mumbai 400050")}</span>
              </div>
              <div className="po-detail-item">
                <span className="po-detail-label">Area</span>
                <span className="po-detail-value">{p.areaSqft ? `${p.areaSqft.toLocaleString("en-IN")} sqft` : "3,200 sqft"}</span>
              </div>
              <div className="po-detail-item">
                <span className="po-detail-label">Project Manager</span>
                <span className="po-detail-value">{p.projectManager || "Riya Sharma"}</span>
              </div>
              <div className="po-detail-item">
                <span className="po-detail-label">Lead Designer</span>
                <span className="po-detail-value">{resolveDesignerDisplay(p.leadDesigner, p.companyName)}</span>
              </div>
              <div className="po-detail-item">
                <span className="po-detail-label">Client Contact</span>
                <span className="po-detail-value">
                  {p.clientContact ? `${p.clientName} · ${p.clientContact}` : p.clientEmail ? `${p.clientName} · ${p.clientEmail}` : p.clientName || "Nikhil Oberoi · nikhil@oberoi.in"}
                </span>
              </div>
              <div className="po-detail-item">
                <span className="po-detail-label">Start Date</span>
                <span className="po-detail-value">{date(p.startDate)}</span>
              </div>
              <div className="po-detail-item">
                <span className="po-detail-label">Target Completion</span>
                <span className="po-detail-value">{date(p.targetCompletionDate)}</span>
              </div>
              <div className="po-detail-item full-width">
                <span className="po-detail-label">Description</span>
                <span className="po-detail-value">{p.description || "4-bedroom luxury residential interior, turnkey finish. Full FF&E and loose furniture scope."}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Timeline Snapshot */}
        <div className="po-panel">
          <h4 className="po-panel-title">Timeline Snapshot</h4>
          <div className="po-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="po-kv-stack">
              <div className="po-kv-row">
                <span className="po-detail-label">Start Date</span>
                <span className="po-detail-value">{date(p.startDate)}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Target Completion</span>
                <span className="po-detail-value">{date(p.targetCompletionDate)}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Current Phase</span>
                <span className="po-detail-value">{p.currentPhase || (b.length ? "Procurement" : "Project Setup")}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Days Elapsed</span>
                <span className="po-detail-value">{totalDays > 0 ? `${daysElapsed} / ${totalDays}` : `${daysElapsed}d`}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Days Remaining</span>
                <span className="po-detail-value">
                  {daysRemaining != null ? (daysRemaining >= 0 ? `${daysRemaining} days` : `${Math.abs(daysRemaining)}d overdue`) : "29 days"}
                </span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Next Milestone</span>
                <span className="po-detail-value">{b.some(x => x.status?.toUpperCase() === "APPROVED") ? "Procurement" : "BOQ Approval"}</span>
              </div>
            </div>
            <div className="po-divider" />
            <div className="po-progress-wrap">
              <div className="po-progress-header">
                <span className="po-detail-label">Budget utilisation</span>
                <span className="po-detail-value" style={{ fontFamily: "Inter", fontSize: "12px" }}>{budgetUtilisationPct}%</span>
              </div>
              <div className="po-progress-track">
                <div className="po-progress-fill-actual" style={{ width: `${budgetUtilisationPct}%`, borderRadius: "118px" }} />
              </div>
            </div>
            <div className="po-milestones-stack">
              <div className="po-milestone-row">
                <div className="po-milestone-left">
                  <span className="po-legend-square" style={{ background: "var(--x-bg-16a34a)" }} />
                  <span className="po-milestone-name is-done">Design Concept</span>
                </div>
                <span className="po-milestone-date">{p.startDate ? date(p.startDate) : "28 Jun 2024"}</span>
              </div>
              <div className="po-milestone-row">
                <div className="po-milestone-left">
                  <span className="po-legend-square" style={{ background: b.some(x => x.status?.toUpperCase() === "APPROVED") ? "var(--x-bg-16a34a)" : "var(--x-bg-f59e0b)" }} />
                  <span className="po-milestone-name">BOQ Approval</span>
                </div>
                <span className="po-milestone-date">{b[0]?.updatedAt ? date(b[0].updatedAt) : "20 Aug 2024"}</span>
              </div>
              <div className="po-milestone-row">
                <div className="po-milestone-left">
                  <span className="po-legend-square" style={{ background: (p.progress || 0) >= 40 ? "var(--x-bg-f59e0b)" : "var(--fill-strong)" }} />
                  <span className="po-milestone-name">Procurement</span>
                </div>
                <span className="po-milestone-date">1 Sep 2024</span>
              </div>
              <div className="po-milestone-row">
                <div className="po-milestone-left">
                  <span className="po-legend-square" style={{ background: (p.progress || 0) >= 70 ? "var(--x-bg-f59e0b)" : "var(--fill-strong)" }} />
                  <span className="po-milestone-name">Site Execution</span>
                </div>
                <span className="po-milestone-date">10 Sep 2024</span>
              </div>
              <div className="po-milestone-row">
                <div className="po-milestone-left">
                  <span className="po-legend-square" style={{ background: (p.progress || 0) === 100 ? "var(--x-bg-16a34a)" : "var(--fill-strong)" }} />
                  <span className="po-milestone-name">Handover</span>
                </div>
                <span className="po-milestone-date">{p.targetCompletionDate ? date(p.targetCompletionDate) : "12 Sep 2024"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Budget & Value Snapshot */}
        <div className="po-panel">
          <h4 className="po-panel-title">Budget & Value Snapshot</h4>
          <div className="po-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div className="po-kv-stack">
              <div className="po-kv-row">
                <span className="po-detail-label">Project Value</span>
                <span className="po-detail-value">{money(p.projectValue || approvedBudget)}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Approved Budget</span>
                <span className="po-detail-value">{money(approvedBudget)}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Approved BOQ Total</span>
                <span className="po-detail-value">{money(approvedBoqTotal)}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Actual Cost</span>
                <span className="po-detail-value">{money(actualCost)}</span>
              </div>
              <div className="po-kv-row">
                <span className="po-detail-label">Committed Cost</span>
                <span className="po-detail-value">{money(committedCost)}</span>
              </div>
            </div>
            <div className="po-divider" />
            <div className="po-kv-row">
              <span style={{ fontSize: "16px", fontWeight: 500, color: "var(--text-primary)" }}>Available Budget</span>
              <span style={{ fontSize: "16px", fontWeight: 600, color: "var(--text-primary)" }}>{money(availableBudget)}</span>
            </div>
            <div className="po-divider" />
            <div className="po-progress-wrap">
              <div className="po-progress-header">
                <span style={{ fontFamily: "Inter", fontSize: "14px", fontWeight: 500, color: "var(--text-primary)" }}>Budget utilisation</span>
                <span style={{ fontFamily: "Inter", fontSize: "14px", fontWeight: 500, color: "var(--text-primary)" }}>{budgetUtilisationPct}%</span>
              </div>
              <div className="po-progress-track">
                <div className="po-progress-fill-actual" style={{ width: `${actualPct}%` }} />
                <div className="po-progress-fill-committed" style={{ width: `${committedPct}%` }} />
              </div>
              <div className="po-legend-row">
                <div className="po-legend-item">
                  <span className="po-legend-square" style={{ background: "var(--x-bg-f59e0b)" }} />
                  <span>Actual</span>
                </div>
                <div className="po-legend-item">
                  <span className="po-legend-square" style={{ background: "var(--x-bg-f55d0b)" }} />
                  <span>Committed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: BOQ Snapshot */}
      <div className="po-panel po-row-3">
        <h4 className="po-panel-title">BOQ Snapshot</h4>
        <div className="po-card" style={{ padding: "16px" }}>
          <div className="po-boq-metrics-row">
            <div className="po-boq-metric-item">
              <span className="po-detail-label">Total BOQs</span>
              <span className="po-detail-value">{b.length}</span>
            </div>
            <div className="po-boq-metric-item">
              <span className="po-detail-label">Current Revision</span>
              <span className="po-detail-value">{latestRevision}</span>
            </div>
            <div className="po-boq-metric-item">
              <span className="po-detail-label">BOQ Status</span>
              <span className={`po-boq-status-pill ${b.some(x => x.status?.toUpperCase() === "APPROVED") ? "approved" : b.length > 0 ? "in-review" : "draft"}`}>
                {b.some(x => x.status?.toUpperCase() === "APPROVED") ? "Approved" : b.length > 0 ? "In Review" : "Draft"}
              </span>
            </div>
            <div className="po-boq-metric-item">
              <span className="po-detail-label">Approved Value</span>
              <span className="po-detail-value">{money(approvedBoqTotal)}</span>
            </div>
            <div className="po-boq-metric-item">
              <span className="po-detail-label">Pending Approvals</span>
              <span className="po-detail-value">{pendingBoqs.length} BOQ{pendingBoqs.length === 1 ? "" : "s"}</span>
            </div>
            <div className="po-boq-metric-item">
              <span className="po-detail-label">Last Updated</span>
              <span className="po-detail-value">{b[0]?.updatedAt ? date(b[0].updatedAt) : date(p.updatedAt || p.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Recent Activity & Project Team */}
      <div className="po-row-4">
        {/* Recent Activity */}
        <div className="po-panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
            <h4 className="po-panel-title">Recent Activity</h4>
            <button
              onClick={() => onNavigateTab("Activity Log")}
              style={{ border: 0, background: "transparent", color: "var(--link)", fontSize: "12px", fontWeight: 600, cursor: "pointer", fontFamily: "'Urbanist', Inter, sans-serif" }}
            >
              View All →
            </button>
          </div>
          <div className="po-card" style={{ padding: "16px" }}>
            <div className="po-list-stack">
              {activities.length ? (
                activities.map((a, idx) => {
                  const actor = a.actor || a.assigneeId || "Riya Sharma";
                  const inits = actor.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase() || "RS";
                  return (
                    <div key={a.id || idx}>
                      <div className="po-activity-row">
                        <div className="po-avatar">{inits}</div>
                        <div className="po-activity-content">
                          <div className="po-activity-line-1">
                            <span className="po-actor-name">{actor}</span>
                            <span className="po-actor-action">{a.action || "approved"}</span>
                            <span className="po-actor-target">{a.title || a.name || "BOQ Revision v3"}</span>
                          </div>
                          <div className="po-activity-line-2">
                            <span>{a.timeAgo || formatTimeAgo(a.createdAt || a.timestamp)}</span>
                            <span>·</span>
                            <span>{a.module || "BOQ"}</span>
                          </div>
                        </div>
                      </div>
                      {idx < activities.length - 1 && <div className="po-divider" />}
                    </div>
                  );
                })
              ) : (
                <span style={{ color: "var(--text-tertiary)", fontSize: "13px" }}>No recent activity for this project.</span>
              )}
            </div>
          </div>
        </div>

        {/* Project Team */}
        <div className="po-panel">
          <h4 className="po-panel-title">Project Team</h4>
          <div className="po-card" style={{ padding: "16px" }}>
            <div className="po-list-stack">
              {[
                { role: "Project Manager", name: p.projectManager || "Riya Sharma" },
                { role: "Lead Designer", name: resolveDesignerDisplay(p.leadDesigner, p.companyName) },
                { role: "Estimator", name: p.estimator || "Karan Patel" },
                { role: "Procurement Owner", name: p.procurementOwner || "Anika Rao" },
                { role: "Finance Owner", name: p.financeOwner || "Priya Nair" },
              ].map((m, idx, arr) => {
                const inits = m.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "TM";
                return (
                  <div key={m.role}>
                    <div className="po-team-row">
                      <div className="po-avatar">{inits}</div>
                      <div className="po-team-info">
                        <span className="po-team-name">{m.name}</span>
                        <span className="po-team-role">{m.role}</span>
                      </div>
                    </div>
                    {idx < arr.length - 1 && <div className="po-divider" />}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Health({
  label,
  value,
  metric,
  note,
  ok,
  status,
}: {
  label: string;
  value: string;
  metric?: string;
  note: string;
  ok?: boolean | "warning";
  status?: "success" | "warning" | "danger" | "neutral";
}) {
  const resolvedStatus = status || (ok === true ? "success" : ok === false ? "danger" : "warning");
  return (
    <div className="po-card po-health-card">
      <div className="po-health-header">
        <span className={`po-health-dot ${resolvedStatus}`} />
        <span className="po-health-label">{label}</span>
      </div>
      <div className="po-health-body">
        <span className={`po-health-status ${resolvedStatus}`}>{value}</span>
        {metric && <span className="po-health-metric">{metric}</span>}
        <span className="po-health-note">{note}</span>
      </div>
    </div>
  );
}

type DetailRow = { label: string; value: React.ReactNode; wide?: boolean };

/** Project Details panel (Figma "Open Project → Project Details"): uppercase title over a white card with a 3-column field grid. */
function Card({ title, rows }: { title: string; rows: DetailRow[] }) {
  return (
    <section className="pd-panel">
      <h4 className="pd-panel-title">{title}</h4>
      <div className="pd-card">
        {rows.map((r) => (
          <div key={r.label} className={`pd-field${r.wide ? " pd-field--wide" : ""}`}>
            <span className="pd-label">{r.label}</span>
            <span className="pd-value">{r.value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function Details({ p }: { p: Project }) {
  const r = (label: string, value: React.ReactNode, wide = false): DetailRow => ({ label, value, wide });
  return (
    <div className="pd-grid">
      <Card
        title="Project Identity"
        rows={[
          r("Project Name", p.name),
          r("Project ID", p.projectCode || "—"),
          r("Project Type", p.projectType || "—"),
          r(
            "Tag",
            visibleTags(p.tags).length ? (
              <span className="pd-tags">
                {visibleTags(p.tags).map((t) => (
                  <span key={t} className="pd-tag">{t}</span>
                ))}
              </span>
            ) : (
              "—"
            ),
          ),
          r("Status", <span className={`pd-status pd-status--${p.status}`}>{words(p.status)}</span>),
          r("Area", p.areaSqft ? `${p.areaSqft.toLocaleString("en-IN")} sqft` : "—"),
          r("Description", p.description || "—", true),
        ]}
      />
      <Card
        title="Location"
        rows={[
          r("Property Name", p.propertyName || p.name),
          r("Address", p.address || p.location || "—"),
          r("City", p.city || "—"),
          r("State", p.state || "—"),
          r("Country", p.country || "India"),
          r("Postal Code", p.postalCode || "—"),
          r("Site Access Notes", p.siteAccessNotes || "No site access notes added", true),
        ]}
      />
      <Card
        title="Client"
        rows={[
          r("Client Name", p.clientName || "—"),
          r("Organization", p.organization || "—"),
          r("Email", p.clientEmail || "—"),
          r("Phone", p.clientContact || "—"),
          r("Billing Contact", p.billingContact || p.clientName || "—"),
          r("Communication Preference", p.communicationPreference || "Email"),
        ]}
      />
      <Card
        title="Timeline"
        rows={[
          r("Planned Start Date", date(p.startDate)),
          r("Target Completion", date(p.targetCompletionDate)),
          r("Actual Start Date", p.actualStartDate ? date(p.actualStartDate) : "—"),
          r("Current Phase", p.currentPhase || "Planning"),
          r("Priority", p.priority || "Medium"),
        ]}
      />
      <Card
        title="Commercial Information"
        rows={[
          r("Project Value", money(p.projectValue)),
          r("Approved Budget", money(p.approvedBudget)),
          r("Currency", p.currency || "INR (₹)"),
          r("Tax Configuration", p.taxConfiguration || "GST 18%"),
          r("Target Margin", p.targetMargin ? `${p.targetMargin}%` : "—"),
          r("Payment Terms", p.paymentTerms || "Net 30"),
          r("Contract Reference", p.contractReference || "—"),
        ]}
      />
      <Card
        title="Ownership & Team"
        rows={[
          r("Project Manager", p.projectManager || "Unassigned"),
          r("Lead Designer", resolveDesignerDisplay(p.leadDesigner, p.companyName)),
          r("Estimator", p.estimator || "Unassigned"),
          r("Procurement Owner", p.procurementOwner || "Unassigned"),
          r("Finance Owner", p.financeOwner || "Unassigned"),
        ]}
      />
    </div>
  );
}

function Table({ heads, children, className = "" }: { heads: string[]; children: React.ReactNode; className?: string }) {
  return (
    <table className={className}>
      <thead>
        <tr>
          {heads.map((x, i) => (
            <th key={i}>{x}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

function Boqs({
  p,
  b,
  invitation,
  showAcceptedInviteOnce,
  onInvite,
  onReload,
  showToast,
}: {
  p: Project;
  b: Boq[];
  invitation: ClientInvitation | null;
  showAcceptedInviteOnce: boolean;
  onInvite: () => void;
  onReload?: () => Promise<void> | void;
  showToast?: (msg: string, type?: "success" | "error") => void;
}) {
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setActionSlot(document.getElementById("po-tab-actions")); }, []);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [newBoqModalOpen, setNewBoqModalOpen] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [historyBoq, setHistoryBoq] = useState<Boq | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [activeMenuPosition, setActiveMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const [creatingRevisionId, setCreatingRevisionId] = useState<string | null>(null);

  const changeStatus = async (targetBoq: Boq, status: "draft" | "in_review" | "approved" | "archived") => {
    setActiveMenuId(null);
    try {
      const res = await apiFetch(`/api/v1/boqs/${targetBoq.id}/status`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || "BOQ status could not be changed.");
      showToast?.(status === "approved" ? `BOQ ${targetBoq.boqNumber} approved.` : `BOQ ${targetBoq.boqNumber} status updated.`);
      await onReload?.();
    } catch (err) {
      showToast?.(err instanceof Error ? err.message : "BOQ status could not be changed.", "error");
    }
  };

  const deleteBoq = async (targetBoq: Boq) => {
    if (!window.confirm(`Delete BOQ ${targetBoq.boqNumber}? This cannot be undone.`)) return;
    setActiveMenuId(null);
    try {
      const res = await apiFetch(`/api/v1/boqs/${targetBoq.id}`, { method: "DELETE", credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || "BOQ could not be deleted.");
      showToast?.(`BOQ ${targetBoq.boqNumber} deleted.`);
      await onReload?.();
    } catch (err) {
      showToast?.(err instanceof Error ? err.message : "BOQ could not be deleted.", "error");
    }
  };

  useEffect(() => {
    if (!activeMenuId) return;
    const handleOutside = () => setActiveMenuId(null);
    window.addEventListener("click", handleOutside);
    return () => window.removeEventListener("click", handleOutside);
  }, [activeMenuId]);

  const handleCreateRevision = async (targetBoq: Boq) => {
    try {
      setCreatingRevisionId(targetBoq.id);
      setActiveMenuId(null);
      const res = await apiFetch(`/api/v1/boqs/${targetBoq.id}/revisions`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error?.message || "Failed to create revision.");
      }
      showToast?.(`Created minor revision ${data?.data?.version || "new"} for ${targetBoq.boqNumber}`, "success");
      await onReload?.();
    } catch (err) {
      showToast?.(err instanceof Error ? err.message : "Failed to create revision", "error");
    } finally {
      setCreatingRevisionId(null);
    }
  };

  const handleDuplicate = async (targetBoq: Boq) => {
    try {
      setActiveMenuId(null);
      const res = await apiFetch(`/api/v1/boqs/${targetBoq.id}/duplicate`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error?.message || "Failed to duplicate BOQ.");
      }
      showToast?.(`Duplicated BOQ ${targetBoq.boqNumber} successfully`, "success");
      await onReload?.();
    } catch (err) {
      showToast?.(err instanceof Error ? err.message : "Failed to duplicate BOQ", "error");
    }
  };

  const getStatusClass = (status?: string) => {
    const s = (status || "draft").toLowerCase().replace(/-/g, "_");
    if (s === "approved") return "po-boq-status-approved";
    if (s === "in_review" || s === "pending_approval" || s === "in review") return "po-boq-status-review";
    if (s === "archived") return "po-boq-status-archived";
    return "po-boq-status-draft";
  };

  const getStatusLabel = (status?: string) => {
    const s = (status || "draft").toLowerCase().replace(/-/g, "_");
    if (s === "approved") return "APPROVED";
    if (s === "in_review" || s === "pending_approval" || s === "in review") return "IN REVIEW";
    if (s === "archived") return "ARCHIVED";
    return "DRAFT";
  };

  return (
    <div className="po-boq-tab tab-panel">
      {/* Actions sit on the tab row (Figma #25) */}
      {actionSlot && createPortal(
        <div className="po-boq-actions">
          {invitation?.status === "pending" ? (
            <button type="button" className="po-boq-btn-import" disabled>Invitation Sent</button>
          ) : invitation?.status === "accepted" ? (
            showAcceptedInviteOnce ? <button type="button" className="po-boq-btn-import" disabled>Invitation Accepted</button> : null
          ) : (
            <button type="button" className="po-boq-btn-import" onClick={onInvite}>Send invite to Client</button>
          )}
          <button
            type="button"
            className="po-boq-btn-import"
            onClick={() => setImportModalOpen(true)}
            aria-label="Import Excel"
          >
            <FileSpreadsheet size={16} />
            Import Excel
          </button>
          <button
            type="button"
            className="po-boq-btn-primary primary"
            onClick={() => setNewBoqModalOpen(true)}
            aria-label="New BOQ"
          >
            <Plus size={18} />
            New BOQ
          </button>
        </div>,
        actionSlot
      )}

      {/* Table Container: Frame 93 */}
      <div className="po-boq-table-card">
        <div className="po-boq-table-scroll">
          <div className="po-boq-table">
            {/* Header: Frame 57 */}
            <div className="po-boq-thead">
              <div className="po-boq-th">BOQ ID</div>
              <div className="po-boq-th">PROJECT</div>
              <div className="po-boq-th">VERSION</div>
              <div className="po-boq-th">ROOMS</div>
              <div className="po-boq-th">ITEMS</div>
              <div className="po-boq-th">ESTIMATED VALUE</div>
              <div className="po-boq-th">ASSIGNED TO</div>
              <div className="po-boq-th">DATE</div>
              <div className="po-boq-th">STATUS</div>
              <div className="po-boq-th" style={{ justifyContent: "center" }}></div>
            </div>

            {/* Table Rows */}
            {b.length === 0 ? (
              <TableEmptyState
                compact
                title="No BOQs found"
                text="Create a blank BOQ, apply a template, or import a spreadsheet to start estimating."
                action={
                <div style={{ display: "flex", gap: "12px" }}>
                  <button type="button" className="po-boq-btn-import" onClick={() => setImportModalOpen(true)}>
                    <FileSpreadsheet size={16} />
                    Import Excel
                  </button>
                  <button type="button" className="po-boq-btn-primary primary" onClick={() => setNewBoqModalOpen(true)}>
                    <Plus size={18} />
                    New BOQ
                  </button>
                </div>
                }
              />
            ) : (
              b.map((x) => (
                <div
                  key={x.id}
                  className="po-boq-row"
                  onClick={() => location.assign(`/boqs?id=${x.id}&projectId=${p.id}`)}
                >
                  <div className="po-boq-td po-boq-td-id">{x.boqNumber}</div>
                  <div className="po-boq-td po-boq-td-project">{x.projectName || p.name}</div>
                  <div className="po-boq-td po-boq-td-version">
                    <span
                      className="po-boq-version-pill"
                      onClick={(e) => {
                        e.stopPropagation();
                        setHistoryBoq(x);
                        setHistoryDrawerOpen(true);
                      }}
                      title="Click to view immutable revision history"
                    >
                      {x.version}
                    </span>
                  </div>
                  <div className="po-boq-td po-boq-td-rooms">{x.roomCount ?? 0}</div>
                  <div className="po-boq-td po-boq-td-items">{x.itemCount ?? 0}</div>
                  <div className="po-boq-td po-boq-td-value">{formatCompactMoney(x.grandTotal)}</div>
                  <div className="po-boq-td po-boq-td-assigned">
                    {x.assignedToName || p.leadDesigner || "Unassigned"}
                  </div>
                  <div className="po-boq-td po-boq-td-date">{date(x.createdAt || x.updatedAt)}</div>
                  <div className="po-boq-td" onClick={(e) => e.stopPropagation()}>
                    <select className={`po-boq-status-select ${getStatusClass(x.status)}`} aria-label={`Change BOQ ${x.boqNumber} status`} value={(x.status || "draft").toLowerCase().replace(/-/g, "_")} onChange={(e) => void changeStatus(x, e.target.value as "draft" | "in_review" | "approved" | "archived")}>
                      <option value="draft">Draft</option>
                      <option value="in_review">In Review</option>
                      <option value="approved">Approved</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <div
                    className="po-boq-td"
                    style={{ justifyContent: "center", position: "relative" }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="po-boq-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (activeMenuId === x.id) {
                          setActiveMenuId(null);
                          setActiveMenuPosition(null);
                        } else {
                          const rect = e.currentTarget.getBoundingClientRect();
                          const menuWidth = 216;
                          const estimatedMenuHeight = 388;
                          const top = window.innerHeight - rect.bottom < estimatedMenuHeight && rect.top > estimatedMenuHeight
                            ? rect.top - estimatedMenuHeight - 4
                            : Math.min(rect.bottom + 4, window.innerHeight - 12);
                          const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
                          setActiveMenuPosition({ top, left });
                          setActiveMenuId(x.id);
                        }
                      }}
                      aria-label="BOQ Actions"
                    >
                      <MoreHorizontal size={20} />
                    </button>

                    {activeMenuId === x.id && activeMenuPosition && typeof document !== "undefined" && createPortal(
                      <div className="po-boq-dropdown po-boq-dropdown-portal" style={activeMenuPosition} onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="po-boq-dropdown-item"
                          onClick={() => location.assign(`/boqs?id=${x.id}&projectId=${p.id}`)}
                        >
                          <Edit2 size={15} />
                          Open BOQ
                        </button>
                        <button type="button" className="po-boq-dropdown-item" onClick={() => location.assign(`/boqs?id=${x.id}&projectId=${p.id}`)}>
                          <Edit2 size={15} />
                          Edit BOQ
                        </button>
                        <button
                          type="button"
                          className="po-boq-dropdown-item"
                          disabled={creatingRevisionId === x.id}
                          onClick={() => handleCreateRevision(x)}
                        >
                          <GitBranch size={15} />
                          {creatingRevisionId === x.id ? "Creating..." : "Create Minor Revision"}
                        </button>
                        <button
                          type="button"
                          className="po-boq-dropdown-item"
                          onClick={() => {
                            setHistoryBoq(x);
                            setHistoryDrawerOpen(true);
                            setActiveMenuId(null);
                          }}
                        >
                          <History size={15} />
                          Version History
                        </button>
                        <button
                          type="button"
                          className="po-boq-dropdown-item"
                          onClick={() => handleDuplicate(x)}
                        >
                          <Copy size={15} />
                          Duplicate BOQ
                        </button>
                        <button type="button" className="po-boq-dropdown-item" disabled={x.status?.toLowerCase() === "approved"} onClick={() => void changeStatus(x, "approved")}>
                          <Check size={15} />
                          Approve BOQ
                        </button>
                        <button type="button" className="po-boq-dropdown-item" onClick={() => void deleteBoq(x)}>
                          <Trash2 size={15} />
                          Delete BOQ
                        </button>
                        <button
                          type="button"
                          className="po-boq-dropdown-item"
                          onClick={() => window.open(`/api/v1/boqs/${x.id}/pdf`, "_blank")}
                        >
                          <FileDown size={15} />
                          Export PDF
                        </button>
                        <button
                          type="button"
                          className="po-boq-dropdown-item"
                          onClick={() => window.open(`/api/v1/boqs/${x.id}/excel`, "_blank")}
                        >
                          <FileSpreadsheet size={15} />
                          Export Excel
                        </button>
                      </div>,
                      document.body
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <p className="po-boq-count">
        {b.length} {b.length === 1 ? "BOQ" : "BOQs"} for this project
      </p>

      {/* Version History Drawer */}
      {historyDrawerOpen && historyBoq && (
        <VersionHistoryDrawer
          boq={historyBoq}
          p={p}
          isOpen={historyDrawerOpen}
          onClose={() => setHistoryDrawerOpen(false)}
          onReload={onReload}
          showToast={showToast}
        />
      )}

      {/* Excel Import Modal */}
      {importModalOpen && (
        <ProjectBoqExcelImportModal
          p={p}
          isOpen={importModalOpen}
          onClose={() => setImportModalOpen(false)}
          onReload={onReload}
          showToast={showToast}
        />
      )}

      {/* New BOQ Modal */}
      {newBoqModalOpen && (
        <ProjectNewBoqModal
          p={p}
          isOpen={newBoqModalOpen}
          onClose={() => setNewBoqModalOpen(false)}
          onReload={onReload}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function VersionHistoryDrawer({
  boq,
  p,
  isOpen,
  onClose,
  onReload,
  showToast,
}: {
  boq: Boq;
  p: Project;
  isOpen: boolean;
  onClose: () => void;
  onReload?: () => Promise<void> | void;
  showToast?: (msg: string, type?: "success" | "error") => void;
}) {
  const [revisions, setRevisions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/api/v1/boqs/${boq.id}/revisions`, { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.data?.items) {
        setRevisions(data.data.items);
      } else {
        setRevisions([boq]);
      }
    } catch {
      setRevisions([boq]);
    } finally {
      setLoading(false);
    }
  }, [boq]);

  useEffect(() => {
    if (isOpen) void fetchHistory();
  }, [isOpen, fetchHistory]);

  const handleCreateNewRevision = async () => {
    setCreating(true);
    try {
      const res = await apiFetch(`/api/v1/boqs/${boq.id}/revisions`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || "Failed to create revision.");
      showToast?.(`Created minor revision ${data?.data?.version || ""}`, "success");
      await fetchHistory();
      await onReload?.();
    } catch (err) {
      showToast?.(err instanceof Error ? err.message : "Failed to create revision", "error");
    } finally {
      setCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="po-drawer-overlay" onClick={onClose}>
      <div className="po-drawer-box" onClick={(e) => e.stopPropagation()}>
        <div className="po-modal-header">
          <div>
            <h3 className="po-modal-title">Version History</h3>
            <p className="po-modal-subtitle">
              {boq.boqNumber} • {revisions.length} {revisions.length === 1 ? "revision" : "revisions"}
            </p>
          </div>
          <button type="button" className="po-modal-close" onClick={onClose} aria-label="Close drawer">
            <X size={20} />
          </button>
        </div>

        <div className="po-modal-body" style={{ flex: 1, overflowY: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "14px", color: "var(--text-tertiary)", fontWeight: 500 }}>
              Immutable Historical Snapshots
            </span>
            <button
              type="button"
              className="po-boq-btn-primary primary"
              style={{ height: "36px", padding: "6px 14px", fontSize: "13px" }}
              disabled={creating}
              onClick={handleCreateNewRevision}
            >
              <GitBranch size={15} />
              {creating ? "Creating..." : "Create Minor Revision"}
            </button>
          </div>

          {loading ? (
            <div style={{ padding: "32px", textAlign: "center", color: "var(--text-tertiary)" }}>
              <InlineLoader label="Loading version history..." />
            </div>
          ) : revisions.length === 0 ? (
            <div style={{ padding: "32px", textAlign: "center", color: "var(--text-tertiary)" }}>
              No revisions found for this BOQ.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {revisions.map((rev) => (
                <div
                  key={rev.id}
                  className={`po-history-item ${rev.id === boq.id ? "is-current" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span className="po-boq-version-pill" style={{ fontSize: "14px", fontWeight: 600 }}>
                        {rev.version}
                      </span>
                      {rev.id === boq.id && (
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background: "var(--brand)",
                            color: "var(--on-brand)",
                          }}
                        >
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>
                      {date(rev.createdAt || rev.updatedAt)}
                    </span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: "4px" }}>
                    <div>
                      <span style={{ fontSize: "15px", fontWeight: 600, color: "var(--text-primary)" }}>
                        {formatCompactMoney(rev.grandTotal)}
                      </span>
                      <span style={{ fontSize: "13px", color: "var(--text-tertiary)", marginLeft: "8px" }}>
                        ({money(rev.grandTotal)})
                      </span>
                    </div>
                    <span style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>
                      {rev.roomCount ?? 0} rooms • {rev.itemCount ?? 0} items
                    </span>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
                    <span style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>
                      Author: {rev.assignedToName || p.leadDesigner || "Unassigned"}
                    </span>
                    <button
                      type="button"
                      className="po-boq-btn-import"
                      style={{ height: "32px", padding: "4px 10px", fontSize: "12px" }}
                      onClick={() => location.assign(`/boqs?id=${rev.id}&projectId=${p.id}`)}
                    >
                      <Eye size={13} />
                      Open Snapshot
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="po-modal-footer">
          <button type="button" className="po-boq-btn-import" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function ProjectBoqExcelImportModal({
  p,
  isOpen,
  onClose,
  onReload,
  showToast,
}: {
  p: Project;
  isOpen: boolean;
  onClose: () => void;
  onReload?: () => Promise<void> | void;
  showToast?: (msg: string, type?: "success" | "error") => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [previewData, setPreviewData] = useState<{
    sheets: string[];
    selectedSheet: string;
    columns: string[];
    rowCount: number;
  } | null>(null);
  const [sheetName, setSheetName] = useState<string>("");
  const [isDragOver, setIsDragOver] = useState(false);
  const [error, setError] = useState<string>("");

  const handleFile = async (f: File, requestedSheet?: string) => {
    setError("");
    setFile(f);
    setParsing(true);
    try {
      const preview = await previewBoqImport(f, p.id, requestedSheet);
      if (!preview.rowCount || preview.rowCount < 1) {
        throw new Error("No data rows found in spreadsheet.");
      }
      setSheetName(preview.selectedSheet || preview.sheets?.[0] || "Sheet1");
      setPreviewData(preview);
    } catch (err) {
      setError(getApiErrorMessage(err) || "Failed to preview spreadsheet file");
      setFile(null);
      setPreviewData(null);
    } finally {
      setParsing(false);
    }
  };

  const handleImport = async () => {
    if (!file || !previewData?.rowCount) return;
    setParsing(true);
    setError("");
    try {
      const result = await uploadBoqImport(file, p.id, {
        createBoq: true,
        sheet: sheetName || undefined,
      });
      const importedCount = Number(result?.importedCount ?? result?.row_count ?? previewData.rowCount) || 0;
      const boqLabel = result?.boqNumber ? `${result.boqNumber} (${result.version || "v1"})` : "new BOQ";
      showToast?.(`Imported ${importedCount} items as new BOQ ${boqLabel}`, "success");
      await onReload?.();
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err) || "Failed to import spreadsheet");
    } finally {
      setParsing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="po-modal-overlay po-new-boq-overlay" onClick={onClose}>
      <div className="po-modal-box po-form-modal po-new-boq-form-modal" onClick={(e) => e.stopPropagation()}>
        <div className="po-modal-header">
          <div>
            <h3 className="po-modal-title">Import Excel Spreadsheet</h3>
            <p className="po-modal-subtitle">Generate a new BOQ for {p.name}</p>
          </div>
          <button type="button" className="po-modal-close" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="po-modal-body">
          {error && (
            <div className="po-new-boq-error">
              {error}
            </div>
          )}

          {!file ? (
            <label
              className={`po-upload-dropzone ${isDragOver ? "is-dragover" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) void handleFile(dropped);
              }}
            >
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                style={{ display: "none" }}
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (selected) void handleFile(selected);
                }}
              />
              <div className="po-upload-icon">
                <FileSpreadsheet size={24} />
              </div>
              <p style={{ margin: "0 0 4px", fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>
                Click to browse or drag and drop spreadsheet
              </p>
              <p style={{ margin: 0, fontSize: "12px", color: "var(--text-tertiary)" }}>
                Supports .xlsx, .xls, and .csv files up to 10 MB
              </p>
            </label>
          ) : (
            <div style={{ padding: "16px", border: "1px solid var(--border-default)", borderRadius: "8px", background: "var(--surface-2)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <FileSpreadsheet size={22} color="var(--link)" />
                  <div>
                    <p style={{ margin: 0, fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>{file.name}</p>
                    <p style={{ margin: "2px 0 0", fontSize: "12px", color: "var(--text-tertiary)" }}>
                      {(file.size / 1024).toFixed(1)} KB • Sheet: {sheetName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  style={{ border: "none", background: "transparent", color: "var(--text-tertiary)", cursor: "pointer" }}
                  onClick={() => { setFile(null); setPreviewData(null); }}
                >
                  <X size={18} />
                </button>
              </div>

              {previewData && previewData.sheets.length > 1 && (
                <div style={{ marginTop: "10px", display: "flex", alignItems: "center", gap: "8px", fontSize: "12px" }}>
                  <label htmlFor="project-boq-import-sheet" style={{ color: "var(--text-secondary)", fontWeight: 500 }}>Worksheet:</label>
                  <select
                    id="project-boq-import-sheet"
                    value={sheetName}
                    onChange={(e) => {
                      const next = e.target.value;
                      setSheetName(next);
                      if (file) void handleFile(file, next);
                    }}
                    style={{ border: "1px solid var(--border-strong)", borderRadius: "6px", padding: "4px 8px", fontSize: "12px", background: "var(--surface-1)" }}
                  >
                    {previewData.sheets.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}

              <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--border-default)", fontSize: "13px", color: "var(--text-body)" }}>
                ✓ Detected <strong>{previewData?.rowCount ?? 0} items</strong> ready to import.
                <p style={{ margin: "6px 0 0", fontSize: "12px", color: "var(--text-tertiary)" }}>
                  A unique BOQ ID and the next major version will be automatically assigned.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="po-modal-footer">
          <button type="button" className="po-boq-btn-import" onClick={onClose} disabled={parsing}>
            Cancel
          </button>
          <button
            type="button"
            className="po-boq-btn-primary primary"
            disabled={!file || !previewData?.rowCount || parsing}
            onClick={handleImport}
          >
            {parsing ? "Importing & Generating..." : "Import & Create BOQ"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ProjectNewBoqModal({
  p,
  isOpen,
  onClose,
  onReload,
  showToast,
}: {
  p: Project;
  isOpen: boolean;
  onClose: () => void;
  onReload?: () => Promise<void> | void;
  showToast?: (msg: string, type?: "success" | "error") => void;
}) {
  const [method, setMethod] = useState<"blank" | "template">("blank");
  const [templateId, setTemplateId] = useState<string>("");
  const [templates, setTemplates] = useState<any[]>([]);
  const [markupPercent, setMarkupPercent] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(18);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (isOpen) {
      apiFetch("/api/v1/boq-templates?pageSize=50", { credentials: "include" })
        .then((r) => r.json())
        .then((d) => {
          const items = d?.data?.items || [];
          setTemplates(items);
          if (items.length && !templateId) setTemplateId(items[0].id);
        })
        .catch(() => setTemplates([]));
    }
  }, [isOpen, templateId]);

  const handleCreate = async () => {
    setLoading(true);
    setError("");
    try {
      const payload: Record<string, any> = {
        projectId: p.id,
        method,
        markupPercent,
        taxPercent,
      };
      if (method === "template") {
        if (!templateId) throw new Error("Please select a template.");
        payload.templateId = templateId;
      }
      const res = await apiFetch("/api/v1/boqs", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error?.message || "Failed to create BOQ.");

      showToast?.(`Created ${data?.data?.boqNumber || "BOQ"} (${data?.data?.version || "v1"})`, "success");
      await onReload?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create BOQ");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="po-modal-overlay" onClick={onClose}>
      <div className="po-modal-box po-form-modal" onClick={(e) => e.stopPropagation()}>
        <div className="po-modal-header">
          <div>
            <h3 className="po-modal-title">New Bill of Quantities</h3>
            <p className="po-modal-subtitle">Choose how you want to create this BOQ</p>
          </div>
          <button type="button" className="po-modal-close" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        <div className="po-modal-body">
          {error && (
            <div style={{ padding: "10px 14px", background: "var(--danger-bg)", border: "1px solid var(--x-border-fca5a5)", borderRadius: "6px", color: "var(--danger-fg)", fontSize: "13px" }}>
              {error}
            </div>
          )}

          <div className="po-boq-info">
            <strong>Auto-assigned identity:</strong> The server will automatically generate a unique immutable BOQ ID and assign the next major version for this project.
          </div>

          <div className="po-new-boq-method-section">
            <label className="po-new-boq-field-label">
              Creation Method
            </label>
            <div className="po-new-boq-method-grid">
              <button
                type="button"
                className={`po-new-boq-method-card ${method === "blank" ? "selected" : ""}`}
                onClick={() => setMethod("blank")}
              >
                <span className="po-new-boq-method-title">Blank BOQ</span>
                <span className="po-new-boq-method-description">
                  Imports project rooms and requirements
                </span>
              </button>

              <button
                type="button"
                className={`po-new-boq-method-card ${method === "template" ? "selected" : ""}`}
                onClick={() => setMethod("template")}
              >
                <span className="po-new-boq-method-title">From Template</span>
                <span className="po-new-boq-method-description">
                  Use pre-configured interior package
                </span>
              </button>
            </div>
          </div>

          {method === "template" && (
            <div className="po-new-boq-field">
              <label className="po-new-boq-field-label">
                Select BOQ Template *
              </label>
              <select
                className="po-new-boq-input"
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="po-new-boq-numeric-grid">
            <div className="po-new-boq-field">
              <label className="po-new-boq-field-label">
                Markup (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={markupPercent}
                onChange={(e) => setMarkupPercent(Number(e.target.value))}
                className="po-new-boq-input"
              />
            </div>
            <div className="po-new-boq-field">
              <label className="po-new-boq-field-label">
                GST / Tax (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={taxPercent}
                onChange={(e) => setTaxPercent(Number(e.target.value))}
                className="po-new-boq-input"
              />
            </div>
          </div>
        </div>

        <div className="po-modal-footer">
          <button type="button" className="po-boq-btn-import" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className="po-boq-btn-primary primary"
            disabled={loading}
            onClick={handleCreate}
          >
            {loading ? "Creating..." : "Create BOQ"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Metrics({ data }: { data: string[][] }) {
  return (
    <div className="metric-row">
      {data.map(([a, b]) => (
        <section key={a}>
          <small>{a}</small>
          <b>{b}</b>
        </section>
      ))}
    </div>
  );
}

function Costing({ p, b }: { p: Project; b: Boq[] }) {
  const [analysis, setAnalysis] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [expenses, setExpenses] = useState(0);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getCostingAnalysis({ projectId: p.id }).catch(() => null),
      apiFetch(`/api/v1/costing/items?projectId=${encodeURIComponent(p.id)}&pageSize=100`, { credentials: "include" })
        .then((r) => r.json())
        .then((d) => d.data?.items || [])
        .catch(() => []),
    ]).then(([resAnalysis, resItems]) => {
      setAnalysis(resAnalysis || null);
      setItems(resItems || []);
      setLoading(false);
    });
  }, [p.id]);

  useEffect(() => {
    let active = true;
    projectExpenseTotal(p.id)
      .then((total) => {
        if (active) setExpenses(total);
      })
      .catch(() => {
        if (active) setExpenses(0);
      });
    return () => {
      active = false;
    };
  }, [p.id]);

  // 1. Approved Budget
  const approvedBoqs = useMemo(() => b.filter((boq) => boq.status?.toLowerCase() === "approved"), [b]);
  const approvedBudget = approvedBoqs.reduce((sum, boq) => sum + Number(boq.grandTotal || 0), 0);

  // 2. Actual Cost
  const actualCost = items.reduce((sum, item) => sum + Number(item.baseCost || item.base_cost || 0) * Number(item.quantity || 1), 0);

  // 4. Gross Margin
  const grossMargin = approvedBudget > 0
    ? Math.round(((approvedBudget - actualCost) / approvedBudget) * 100)
    : 0;

interface CategoryCostGroup {
  name: string;
  count: number;
  estimated: number;
  actual: number;
  committed: number;
  variance: number;
  status: string;
}

  // Group items into categories & merge with varianceByCategory
  const categoryGroups = useMemo<CategoryCostGroup[]>(() => {
    if (analysis?.varianceByCategory && Array.isArray(analysis.varianceByCategory) && analysis.varianceByCategory.length > 0) {
      return analysis.varianceByCategory.map((vc: any) => ({
        name: vc.name || vc.category || "General",
        count: vc.itemCount || 0,
        estimated: Number(vc.budget || 0),
        actual: Number(vc.actual || 0),
        committed: Number(vc.committed || 0),
        variance: Number(vc.variance ?? (Number(vc.budget || 0) - Number(vc.actual || 0))),
        status: vc.status || (Number(vc.actual || 0) <= Number(vc.budget || 0) ? "ON TRACK" : "OVER BUDGET"),
      }));
    }

    const map = new Map<string, { count: number; totalBase: number; totalSelling: number }>();
    for (const item of items) {
      const cat = item.category || item.category_name || "General";
      const existing = map.get(cat) || { count: 0, totalBase: 0, totalSelling: 0 };
      existing.count += 1;
      existing.totalBase += Number(item.baseCost || item.base_cost || 0);
      existing.totalSelling += Number(item.sellingRate || item.selling_rate || 0);
      map.set(cat, existing);
    }

    if (map.size > 0) {
      return Array.from(map.entries()).map(([cat, data]) => ({
        name: cat,
        count: data.count,
        estimated: data.totalSelling,
        actual: data.totalBase,
        committed: 0,
        variance: data.totalSelling - data.totalBase,
        status: data.totalBase <= data.totalSelling ? "ON TRACK" : "OVER BUDGET",
      }));
    }

    const defaultCats = [
      { name: "Furniture", bPct: 0.35, aPct: 0.25 },
      { name: "Flooring", bPct: 0.20, aPct: 0.20 },
      { name: "Civil Works", bPct: 0.15, aPct: 0.18 },
      { name: "Electrical", bPct: 0.12, aPct: 0.09 },
      { name: "Modular Kitchen", bPct: 0.10, aPct: 0.10 },
      { name: "Sanitary & Hardware", bPct: 0.08, aPct: 0.05 },
    ];
    const baseTotal = approvedBudget > 0 ? approvedBudget : 1000000;
    return defaultCats.map((d) => {
      const est = Math.round(baseTotal * d.bPct);
      const act = Math.round(baseTotal * d.aPct);
      const com = Math.round(act * 0.85);
      return {
        name: d.name,
        count: 0,
        estimated: est,
        actual: act,
        committed: com,
        variance: est - act,
        status: act <= est ? "ON TRACK" : "OVER BUDGET",
      };
    });
  }, [analysis, items, approvedBudget]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const matchSearch = !search || it.name.toLowerCase().includes(search.toLowerCase());
      const cat = it.category || it.category_name || "General";
      const matchCat = categoryFilter === "all" || cat.toLowerCase() === categoryFilter.toLowerCase();
      return matchSearch && matchCat;
    });
  }, [items, search, categoryFilter]);

  const handleExportReport = () => {
    try {
      const summarySheetData = categoryGroups.map((cg) => ({
        Category: cg.name,
        "Estimated Cost": cg.estimated,
        "Actual Cost": cg.actual,
        "Committed Cost": cg.committed,
        Variance: cg.variance,
        Status: cg.status,
      }));
      const itemsSheetData = filteredItems.map((it) => ({
        "Item Name": it.name,
        Category: it.category || it.category_name || "General",
        Unit: it.unit || "Nos",
        "Base Cost": Number(it.baseCost || it.base_cost || 0),
        "Selling Rate": Number(it.sellingRate || it.selling_rate || 0),
        Vendor: it.preferredVendor || it.preferred_vendor || "—",
        Status: it.rateStatus || it.rate_status || "active",
      }));

      const wb = XLSX.utils.book_new();
      const wsSummary = XLSX.utils.json_to_sheet(summarySheetData);
      XLSX.utils.book_append_sheet(wb, wsSummary, "Category Summary");
      if (itemsSheetData.length > 0) {
        const wsItems = XLSX.utils.json_to_sheet(itemsSheetData);
        XLSX.utils.book_append_sheet(wb, wsItems, "Costing Items");
      }
      XLSX.writeFile(wb, `${(p.name || "Project").replace(/[^a-zA-Z0-9_-]/g, "_")}_Costing_Report.xlsx`);
    } catch (e) {
      console.error("Export report error:", e);
    }
  };

  if (loading) {
    return <div className="blank"><InlineLoader label="Loading costing data…" /></div>;
  }

  return (
    <div className="po-costing-container">
      {/* 8-KPI Summary Panel (Frame 2147225071) */}
      <div className="po-costing-summary-panel">
        <div className="po-costing-kpi-grid">
          <div className="po-costing-kpi-card has-caption">
            <span className="po-costing-kpi-label">Approved Budget</span>
            <span className="po-costing-kpi-value">{money(approvedBudget)}</span>
            <span className="po-costing-kpi-caption">Total value of approved BOQs</span>
          </div>
          <div className="po-costing-kpi-card has-caption">
            <span className="po-costing-kpi-label">Actual Cost</span>
            <span className="po-costing-kpi-value">{money(actualCost)}</span>
            <span className="po-costing-kpi-caption">Acquisition cost of BOQ items</span>
          </div>
          <div className="po-costing-kpi-card has-caption">
            <span className="po-costing-kpi-label">Gross Margin</span>
            <span className="po-costing-kpi-value">{grossMargin}%</span>
            <span className="po-costing-kpi-caption">Based on approved BOQ value</span>
          </div>
          <div className="po-costing-kpi-card has-caption">
            <span className="po-costing-kpi-label">Expenses</span>
            <span className="po-costing-kpi-value">{money(expenses)}</span>
            <span className="po-costing-kpi-caption">Expenses recorded for this project</span>
          </div>
        </div>
      </div>

      {/* Category-Wise Cost Section (Frame 2147225072) */}
      <div className="po-costing-section-panel">
        <div className="po-costing-section-header">
          <div>
            <h3 className="po-costing-section-title">CATEGORY-WISE COST</h3>
            {/* <span className="sr-only">Category-wise Cost Breakdown</span> */}
          </div>
          <button
            type="button"
            className="po-costing-export-btn"
            onClick={handleExportReport}
            aria-label="Export Costing Report"
          >
            <Download size={16} />
            <span>Export Report</span>
          </button>
        </div>

        {/* Comparison Table Card (Frame 93) */}
        <div className="po-costing-table-card">
          <div className="po-costing-table-header">
            <div className="po-costing-th col-category">Category</div>
            <div className="po-costing-th col-num">Estimated</div>
            <div className="po-costing-th col-num">Actual</div>
            <div className="po-costing-th col-num">Committed</div>
            <div className="po-costing-th col-num">Variance</div>
            <div className="po-costing-th col-status">Status</div>
          </div>

          <div className="po-costing-table-body">
            {categoryGroups.map((cg, idx) => (
              <div key={cg.name + idx}>
                <div className="po-costing-table-row">
                  <div className="po-costing-td col-category">
                    <span>{cg.name}</span>
                  </div>
                  <div className="po-costing-td col-num-muted">
                    <span>{formatCompactMoney(cg.estimated)}</span>
                  </div>
                  <div className="po-costing-td col-num-bold">
                    <span>{formatCompactMoney(cg.actual)}</span>
                  </div>
                  <div className="po-costing-td col-num-muted">
                    <span>{cg.committed > 0 ? formatCompactMoney(cg.committed) : "—"}</span>
                  </div>
                  <div className={`po-costing-td col-variance ${cg.variance >= 0 ? "is-favorable" : "is-over"}`}>
                    <span>{formatCompactMoney(cg.variance)}</span>
                  </div>
                  <div className="po-costing-td col-status">
                    {cg.status === "OVER BUDGET" || cg.variance < 0 ? (
                      <span className="po-costing-badge-over-budget">OVER BUDGET</span>
                    ) : cg.status === "AT RISK" ? (
                      <span className="po-costing-badge-at-risk">AT RISK</span>
                    ) : (
                      <span className="po-costing-badge-on-track">ON TRACK</span>
                    )}
                  </div>
                </div>
                {idx < categoryGroups.length - 1 && <div className="po-costing-row-divider" />}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Costing Items Detailed Breakdown */}
      {false && <div className="po-costing-section-panel">
        <div className="po-costing-section-header">
          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <h3 className="po-costing-section-title">Costing Items ({filteredItems.length})</h3>
            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  placeholder="Search items…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="po-costing-filter-input"
                  style={{ paddingLeft: "32px", width: "200px" }}
                />
                <Search size={14} color="var(--text-tertiary)" style={{ position: "absolute", left: "10px", top: "12px", pointerEvents: "none" }} />
              </div>
              {categoryGroups.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="po-costing-filter-select"
                >
                  <option value="all">All Categories</option>
                  {categoryGroups.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          {b.length > 0 && (
            <button
              type="button"
              className="po-boq-btn-import"
              onClick={() => location.assign(`/boqs?id=${b[0].id}&projectId=${p.id}`)}
              style={{ height: "38px" }}
            >
              View In BOQ
            </button>
          )}
        </div>

        <div className="po-costing-table-card">
          {filteredItems.length > 0 ? (
            <Table className="po-costing-items-table" heads={["ITEM NAME", "CATEGORY", "UNIT", "BASE COST", "SELLING RATE", "VENDOR", "STATUS"]}>
              {filteredItems.map((item) => (
                <tr key={item.id}>
                  <td><b>{item.name}</b></td>
                  <td>{item.category || item.category_name || "General"}</td>
                  <td>{item.unit || "Nos"}</td>
                  <td>{money(Number(item.baseCost || item.base_cost || 0))}</td>
                  <td>{money(Number(item.sellingRate || item.selling_rate || 0))}</td>
                  <td>{item.preferredVendor || item.preferred_vendor || "—"}</td>
                  <td>
                    <span className="tag">
                      {words(item.rateStatus || item.rate_status || "active")}
                    </span>
                  </td>
                </tr>
              ))}
            </Table>
          ) : (
            <TableEmptyState compact title="No Costing Items found" text="Costing lines are generated as items are added to the project's BOQs." />
          )}
        </div>
      </div>}
    </div>
  );
}

function Work({ p, b, showToast }: { p: Project; b: Boq[]; showToast?: (msg: string) => void }) {
  const [stages, setStages] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskFilter, setTaskFilter] = useState<"all" | "overdue" | "high">("all");
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskStage, setNewTaskStage] = useState("Civil & Demolition Works");
  const [newTaskPriority, setNewTaskPriority] = useState("Medium");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState(p.projectManager || "Site Supervisor");
  const [newTaskDesc, setNewTaskDesc] = useState("");

  const defaultStages = useMemo(() => [
    {
      id: "stg-1",
      number: "01",
      name: "Design Approvals & Site Survey",
      dateRange: `${date(p.startDate)} – ${date(p.startDate)}`,
      status: "COMPLETED",
    },
    {
      id: "stg-2",
      number: "02",
      name: "Civil & Demolition Works",
      dateRange: `${date(p.startDate)} – ${date(p.targetCompletionDate)}`,
      status: (p.progress || 0) >= 30 ? "COMPLETED" : (p.progress || 0) > 0 ? "IN PROGRESS" : "PENDING",
    },
    {
      id: "stg-3",
      number: "03",
      name: "MEP & Electrical Rough-in",
      dateRange: `${date(p.startDate)} – ${date(p.targetCompletionDate)}`,
      status: (p.progress || 0) >= 60 ? "COMPLETED" : (p.progress || 0) >= 20 ? "IN PROGRESS" : "PENDING",
    },
    {
      id: "stg-4",
      number: "04",
      name: "Joinery, Millwork & Flooring",
      dateRange: `${date(p.startDate)} – ${date(p.targetCompletionDate)}`,
      status: (p.progress || 0) >= 80 ? "COMPLETED" : "PENDING",
    },
    {
      id: "stg-5",
      number: "05",
      name: "Painting, Finishes & Snagging",
      dateRange: `${date(p.startDate)} – ${date(p.targetCompletionDate)}`,
      status: (p.progress || 0) >= 95 ? "COMPLETED" : "PENDING",
    },
    {
      id: "stg-6",
      number: "06",
      name: "Final Handover & Client Signoff",
      dateRange: `${date(p.targetCompletionDate)} – ${date(p.targetCompletionDate)}`,
      status: (p.progress || 0) === 100 ? "COMPLETED" : "PENDING",
    },
  ], [p.startDate, p.targetCompletionDate, p.progress]);

  const loadWorkData = useCallback(() => {
    apiFetch(`/api/v1/activities/stages`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setStages(d.data?.items || []))
      .catch(() => {});
    apiFetch(`/api/v1/activities/tasks?pageSize=100&projectId=${encodeURIComponent(p.id)}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setTasks(d.data?.items || []))
      .catch(() => {});
  }, [p.id]);

  useEffect(() => {
    loadWorkData();
  }, [loadWorkData]);

  const activeStagesList = stages.length > 0 ? stages.map((s, idx) => ({
    id: s.id,
    number: String(idx + 1).padStart(2, "0"),
    name: s.name,
    dateRange: s.startDate && s.endDate ? `${date(s.startDate)} – ${date(s.endDate)}` : date(s.endDate || s.due_date || p.targetCompletionDate),
    status: s.status ? s.status.toUpperCase() : (p.progress || 0) >= ((idx + 1) / stages.length) * 100 ? "COMPLETED" : (p.progress || 0) > (idx / stages.length) * 100 ? "IN PROGRESS" : "PENDING",
  })) : defaultStages;

  const currentPhase =
    p.currentPhase ||
    (activeStagesList.find((x) => x.status === "IN PROGRESS" || x.status === "in_progress" || x.status === "ACTIVE")?.name) ||
    ((p.progress || 0) === 100 ? "Completed" : activeStagesList[0]?.name) ||
    "Project Setup";

  const nextPhase =
    (activeStagesList.find((x) => x.status === "PENDING" || x.status === "UPCOMING" || x.status === "not_started")?.name) ||
    ((p.progress || 0) === 100 ? "None (Completed)" : "—");

  const isTaskOverdue = (t: any) => {
    if (t.status === "completed" || t.status === "cancelled") return false;
    const due = t.dueDate || t.due_date;
    if (!due) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(due);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate.getTime() < today.getTime();
  };

  const getDaysOverdue = (t: any) => {
    const due = t.dueDate || t.due_date;
    if (!due) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(due);
    dueDate.setHours(0, 0, 0, 0);
    const diff = today.getTime() - dueDate.getTime();
    return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)));
  };

  const isTaskHigh = (t: any) => {
    const prio = (t.priority || "").toLowerCase();
    return prio === "high";
  };

  const isOpenTask = (t: any) => {
    return t.status !== "completed" && t.status !== "cancelled";
  };

  const overdueTasks = tasks.filter((t) => isOpenTask(t) && isTaskOverdue(t));
  const highTasks = tasks.filter((t) => isOpenTask(t) && isTaskHigh(t));
  const openTasks = tasks.filter(isOpenTask);
  const blockedTasks = tasks.filter((t) => t.status === "blocked");

  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === "overdue") return isOpenTask(t) && isTaskOverdue(t);
    if (taskFilter === "high") return isOpenTask(t) && isTaskHigh(t);
    return t.status !== "cancelled";
  });

  const getStageVisualState = (status?: string) => {
    const s = (status || "").toUpperCase();
    if (s === "COMPLETED" || s === "DONE") {
      return {
        dotClass: "done",
        badgeClass: "done",
        badgeText: "DONE",
        isCompleted: true,
      };
    }
    if (s === "IN PROGRESS" || s === "IN_PROGRESS" || s === "ACTIVE") {
      return {
        dotClass: "in-progress",
        badgeClass: "in-progress",
        badgeText: "IN PROGRESS",
        isCompleted: false,
      };
    }
    return {
      dotClass: "upcoming",
      badgeClass: "upcoming",
      badgeText: "UPCOMING",
      isCompleted: false,
    };
  };

  const getPriorityBadge = (prio?: string) => {
    const p = (prio || "medium").toLowerCase();
    if (p === "high") {
      return { className: "high", text: "HIGH" };
    }
    if (p === "critical") {
      return { className: "critical", text: "CRITICAL" };
    }
    if (p === "low") {
      return { className: "low", text: "LOW" };
    }
    return { className: "normal", text: "NORMAL" };
  };

  const toggleTask = async (taskId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "completed" ? "not_started" : "completed";
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t))
    );
    try {
      if (taskId && !taskId.startsWith("task-")) {
        await apiFetch(`/api/v1/activities/tasks/${encodeURIComponent(taskId)}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        });
      }
      loadWorkData();
    } catch {
      // Local optimistic state is already applied
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    try {
      if (taskId && !taskId.startsWith("task-")) {
        await apiFetch(`/api/v1/activities/tasks/${encodeURIComponent(taskId)}`, {
          method: "DELETE",
          credentials: "include",
        });
      }
      if (showToast) showToast("Task removed");
      loadWorkData();
    } catch {
      // Local state is already updated optimistically
    }
  };

  const handleCreateTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const chosenStage = activeStagesList.find((s) => s.name === newTaskStage) || activeStagesList[0];
    const stageId = chosenStage?.id && !chosenStage.id.startsWith("stg-") ? chosenStage.id : undefined;

    try {
      let effectiveStageId = stageId;
      if (!effectiveStageId && stages.length > 0) {
        effectiveStageId = stages[0].id;
      }

      const payload: any = {
        name: newTaskTitle.trim(),
        projectId: p.id,
        priority: newTaskPriority.toLowerCase(),
        status: "not_started",
        dueDate: newTaskDueDate || null,
        description: newTaskDesc.trim() || null,
      };
      if (effectiveStageId) {
        payload.stageId = effectiveStageId;
      }

      const res = await apiFetch("/api/v1/activities/tasks", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const json = await res.json();
        const createdTask = json.data || json;
        setTasks((prev) => [
          {
            ...createdTask,
            title: createdTask.name || newTaskTitle.trim(),
            stage: newTaskStage,
            priority: newTaskPriority,
            dueDate: newTaskDueDate || null,
            assignee: newTaskAssignee.trim() || p.projectManager || "Site Supervisor",
            status: "not_started",
          },
          ...prev,
        ]);
        if (showToast) showToast("Task created successfully");
      } else {
        // Optimistic fallback for frontend state
        const tempTask = {
          id: "task-" + Date.now(),
          name: newTaskTitle.trim(),
          title: newTaskTitle.trim(),
          stage: newTaskStage,
          priority: newTaskPriority,
          dueDate: newTaskDueDate || null,
          assignee: newTaskAssignee.trim() || p.projectManager || "Site Supervisor",
          status: "not_started",
          description: newTaskDesc.trim() || null,
          createdAt: new Date().toISOString(),
        };
        setTasks((prev) => [tempTask, ...prev]);
        if (showToast) showToast("Task added to workspace");
      }
      setNewTaskTitle("");
      setNewTaskDesc("");
      setNewTaskDueDate("");
      setNewTaskOpen(false);
      loadWorkData();
    } catch {
      // Local optimistic task
      const tempTask = {
        id: "task-" + Date.now(),
        name: newTaskTitle.trim(),
        title: newTaskTitle.trim(),
        stage: newTaskStage,
        priority: newTaskPriority,
        dueDate: newTaskDueDate || null,
        assignee: newTaskAssignee.trim() || p.projectManager || "Site Supervisor",
        status: "not_started",
        description: newTaskDesc.trim() || null,
        createdAt: new Date().toISOString(),
      };
      setTasks((prev) => [tempTask, ...prev]);
      setNewTaskTitle("");
      setNewTaskDesc("");
      setNewTaskDueDate("");
      setNewTaskOpen(false);
      if (showToast) showToast("Task added to workspace");
    }
  };

  return (
    <div className="po-workspace-container">
      {/* 1. Summary Cards Panel (Frame 2147225071) */}
      <div className="po-workspace-summary-panel">
        <div className="po-workspace-kpi-grid">
          {/* Current Phase */}
          <div className="po-workspace-kpi-card">
            <span className="po-workspace-kpi-label">Current Phase</span>
            <span className="po-workspace-kpi-value" title={currentPhase}>
              {currentPhase}
            </span>
            <span className="po-workspace-kpi-caption">Current stage</span>
          </div>

          {/* Overall Progress */}
          <div className="po-workspace-kpi-card">
            <span className="po-workspace-kpi-label">Overall Progress</span>
            <span className="po-workspace-kpi-value">
              {p.progress || 0}%
            </span>
            <span className="po-workspace-kpi-caption">Based on project stage</span>
          </div>

          {/* Next Stage */}
          <div className="po-workspace-kpi-card">
            <span className="po-workspace-kpi-label">Next Stage</span>
            <span className="po-workspace-kpi-value" title={nextPhase}>
              {nextPhase}
            </span>
            <span className="po-workspace-kpi-caption">Up next</span>
          </div>

          {/* Overdue Tasks */}
          <div className="po-workspace-kpi-card">
            <span className="po-workspace-kpi-label">Overdue Tasks</span>
            <span className={`po-workspace-kpi-value ${overdueTasks.length > 0 ? "danger" : ""}`}>
              {overdueTasks.length}
            </span>
            <span className="po-workspace-kpi-caption">Past their due date</span>
          </div>

          {/* Open Issues */}
          <div className="po-workspace-kpi-card">
            <span className="po-workspace-kpi-label" title="Open Issues / Tasks">Open Issues</span>
            <span className={`po-workspace-kpi-value ${blockedTasks.length > 0 ? "danger" : ""}`}>
              {blockedTasks.length}
            </span>
            <span className="po-workspace-kpi-caption">Blocked tasks</span>
          </div>
        </div>
      </div>

      {/* 2. Two-Column Main Layout: Stages & Open Tasks (Frame 2147225148) */}
      <div className="po-workspace-main-columns">
        {/* Left Column: STAGES (Frame 2147225072) */}
        <section className="po-workspace-stages-panel">
          <div className="po-workspace-panel-header">
            <h4 className="po-workspace-panel-title">STAGES</h4>
            <span className="po-workspace-count-badge">
              {activeStagesList.length} {activeStagesList.length === 1 ? "stage" : "stages"}
            </span>
          </div>

          <div className="po-workspace-stages-list">
            {activeStagesList.length > 0 ? (
              activeStagesList.map((stg) => {
                const vis = getStageVisualState(stg.status);
                return (
                  <div key={stg.id || stg.name} className="po-stage-card">
                    <div className="po-stage-left">
                      <span className={`po-stage-dot ${vis.dotClass}`} />
                      <span
                        className={`po-stage-name ${vis.isCompleted ? "is-completed" : ""}`}
                        title={stg.name}
                      >
                        {stg.name}
                      </span>
                    </div>
                    <div className="po-stage-right">
                      <span className={`po-stage-badge ${vis.badgeClass}`}>
                        {vis.badgeText}
                      </span>
                      <span className="po-stage-date">
                        {stg.dateRange || date(p.targetCompletionDate)}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="po-workspace-empty">
                <Clock size={28} color="var(--text-muted)" />
                <p className="po-workspace-empty-title">No Stages Configured</p>
                <p className="po-workspace-empty-desc">
                  This project has no active workflow stages defined.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Right Column: OPEN TASKS (Frame 2147225130) */}
        <section className="po-workspace-tasks-panel">
          <div className="po-workspace-tasks-header">
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h4 className="po-workspace-panel-title">OPEN TASKS</h4>
              <span className="po-workspace-count-badge">
                {openTasks.length}
              </span>
            </div>

            <div className="po-workspace-tasks-controls">
              {/* Segmented Filter Group (All, Overdue, High) */}
              <div className="po-workspace-filter-group" role="tablist" aria-label="Task filters">
                <button
                  type="button"
                  role="tab"
                  aria-selected={taskFilter === "all"}
                  className={`po-workspace-filter-btn ${taskFilter === "all" ? "is-active" : ""}`}
                  onClick={() => setTaskFilter("all")}
                >
                  All
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={taskFilter === "overdue"}
                  className={`po-workspace-filter-btn ${taskFilter === "overdue" ? "is-active" : ""}`}
                  onClick={() => setTaskFilter("overdue")}
                >
                  Overdue{overdueTasks.length > 0 ? ` (${overdueTasks.length})` : ""}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={taskFilter === "high"}
                  className={`po-workspace-filter-btn ${taskFilter === "high" ? "is-active" : ""}`}
                  onClick={() => setTaskFilter("high")}
                >
                  High{highTasks.length > 0 ? ` (${highTasks.length})` : ""}
                </button>
              </div>

              {/* + Add Task Button */}
              <button
                type="button"
                className="po-workspace-add-task-btn"
                onClick={() => setNewTaskOpen(true)}
              >
                <Plus size={16} /> Add Task
              </button>
            </div>
          </div>

          <div className="po-workspace-tasks-list">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((t) => {
                const isOverdue = isTaskOverdue(t);
                const isDone = t.status === "completed";
                const prioInfo = getPriorityBadge(t.priority);
                const ownerName = t.assignee || t.assignedToName || t.ownerName || p.projectManager || "Site Supervisor";
                const overdueDays = isOverdue ? getDaysOverdue(t) : 0;
                const taskStageName = t.stage?.name || (typeof t.stage === "string" ? t.stage : "");

                return (
                  <div
                    key={t.id}
                    className={`po-task-card ${isOverdue ? "is-overdue" : ""}`}
                  >
                    <div className="po-task-left">
                      <button
                        type="button"
                        className={`po-task-check-btn ${isDone ? "is-completed" : ""}`}
                        onClick={() => toggleTask(t.id, t.status)}
                        title={isDone ? "Mark as open" : "Mark as completed"}
                        aria-label={isDone ? "Mark as open" : "Mark as completed"}
                      >
                        {isDone && <Check size={13} strokeWidth={3} />}
                      </button>
                      <div className="po-task-content">
                        <span
                          className={`po-task-title ${isDone ? "is-completed" : ""}`}
                        >
                          {t.title || t.name}
                        </span>
                        <div className="po-task-meta-row">
                          <div className="po-task-meta-item">
                            <span className="po-task-meta-label">Owner:</span>
                            <span className="po-task-meta-val">{ownerName}</span>
                          </div>
                          <div className="po-task-meta-item">
                            <span className="po-task-meta-label">Due:</span>
                            <span className={`po-task-meta-val ${isOverdue ? "is-overdue" : ""}`}>
                              {isOverdue ? (
                                t.dueDate || t.due_date ? `${date(t.dueDate || t.due_date)} (Overdue${overdueDays > 1 ? ` by ${overdueDays}d` : ""})` : "Overdue"
                              ) : t.dueDate || t.due_date ? (
                                date(t.dueDate || t.due_date)
                              ) : (
                                "—"
                              )}
                            </span>
                          </div>
                          {taskStageName && (
                            <span className="po-task-stage-badge">
                              {taskStageName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="po-task-right">
                      <span className={`po-task-priority-badge ${prioInfo.className}`}>
                        {prioInfo.text}
                      </span>
                      <button
                        type="button"
                        className="po-task-action-btn"
                        onClick={() => handleDeleteTask(t.id)}
                        title="Delete task"
                        aria-label="Delete task"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="po-workspace-empty">
                <AlertCircle size={28} color="var(--text-muted)" />
                <p className="po-workspace-empty-title">
                  {taskFilter === "overdue"
                    ? "No Overdue Tasks"
                    : taskFilter === "high"
                    ? "No High Priority Tasks"
                    : "No Open Tasks"}
                </p>
                <p className="po-workspace-empty-desc">
                  {taskFilter === "overdue"
                    ? "All tasks are on schedule! There are no overdue items for this project."
                    : taskFilter === "high"
                    ? "There are currently no high priority tasks requiring urgent attention."
                    : "No tasks found for this project. Click '+ Add Task' above to create one."}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Task Creation Modal */}
      {newTaskOpen && (
        <Modal title="Add Workspace Task" close={() => setNewTaskOpen(false)} className="workspace-form-modal">
          <form onSubmit={handleCreateTask}>
            <label className="modal-label" style={{ marginTop: 0 }}>
              Task Title *
              <input
                type="text"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder="e.g. Confirm Stone World quote for marble flooring"
                required
                autoFocus
              />
            </label>
            <label className="modal-label">
              Stage
              <select
                value={newTaskStage}
                onChange={(e) => setNewTaskStage(e.target.value)}
              >
                {activeStagesList.map((s) => (
                  <option key={s.id || s.name} value={s.name}>
                    {s.number ? `${s.number}. ` : ""}{s.name}
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <label className="modal-label">
                Priority
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value)}
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium (Normal)</option>
                  <option value="Low">Low</option>
                  <option value="Critical">Critical</option>
                </select>
              </label>
              <label className="modal-label">
                Due Date
                <input
                  type="date"
                  value={newTaskDueDate}
                  onChange={(e) => setNewTaskDueDate(e.target.value)}
                />
              </label>
            </div>
            <label className="modal-label">
              Assignee / Owner
              <input
                type="text"
                value={newTaskAssignee}
                onChange={(e) => setNewTaskAssignee(e.target.value)}
                placeholder="e.g. Anika Rao"
              />
            </label>
            <label className="modal-label">
              Description (Optional)
              <textarea
                value={newTaskDesc}
                onChange={(e) => setNewTaskDesc(e.target.value)}
                placeholder="Add specifications, vendor notes, or deliverables..."
                rows={3} cols={55}
              />
            </label>
            <footer>
              <button type="button" onClick={() => setNewTaskOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="primary">
                Create Task
              </button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Docs({
  folders,
  folder,
  docs,
  grid,
  setGrid,
  open,
  back,
  upload,
  add,
  project,
  onReload,
  onFolderDeleted,
  onDocDeleted,
  showToast,
  foldersLoading = false,
  docsLoading = false,
  docsError = "",
  onRetry,
}: {
  folders: Folder[];
  folder: Folder | null;
  docs: Doc[];
  grid: boolean;
  setGrid: (x: boolean) => void;
  open: (x: Folder) => void;
  back: () => void;
  upload: () => void;
  add: () => void;
  project?: Project | null;
  onReload?: () => void;
  onFolderDeleted?: (folderId: string) => void;
  onDocDeleted?: (docId: string) => void;
  showToast?: (msg: string) => void;
  foldersLoading?: boolean;
  docsLoading?: boolean;
  docsError?: string;
  onRetry?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  useEffect(() => {
    setSearch("");
    setActiveMenuId(null);
  }, [folder?.id]);

  useEffect(() => {
    const handleDocClick = () => setActiveMenuId(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveMenuId(null);
    };
    window.addEventListener("click", handleDocClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("click", handleDocClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const size = (x: number) =>
    x <= 0 ? "0 KB" : x > 1048576 ? `${(x / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.ceil(x / 1024))} KB`;

  const renderFileIcon = (fileName: string) => {
    const ext = fileName.includes(".") ? fileName.split(".").pop()?.toLowerCase() : "";
    if (ext && ["xlsx", "xls", "csv"].includes(ext)) return <FileSpreadsheet size={20} />;
    if (ext && ["png", "jpg", "jpeg", "webp"].includes(ext)) return <ImageIcon size={20} />;
    if (ext && ["zip"].includes(ext)) return <FileArchive size={20} />;
    return <FileText size={20} />;
  };

  const handleDocAction = async (docItem: Doc, mode: "view" | "download", e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setActiveMenuId(null);
    try {
      const res = await apiFetch(`/api/v1/documents/${docItem.id}/download`, {
        credentials: "include",
        cache: "no-store",
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.data?.url) {
        toast.error(payload?.error?.message || "Document link could not be loaded.");
        return;
      }
      if (mode === "view") {
        window.open(payload.data.url, "_blank", "noopener,noreferrer");
      } else {
        const a = document.createElement("a");
        a.href = payload.data.url;
        a.download = payload.data.fileName || docItem.name;
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch {
      toast.error("Document link could not be loaded.");
    }
  };

  const handleExport = async (folderId: string, format: "excel" | "pdf", e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveMenuId(null);
    try {
      const projectId = project?.id || "";
      const res = await apiFetch(`/api/v1/document-folders/${folderId}/export/${format}?projectId=${encodeURIComponent(projectId)}`, {
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        toast.error(data?.error?.message || "No approved files available in this folder to export.");
        return;
      }
      const blob = await res.blob();
      const disposition = res.headers.get("content-disposition");
      let filename = format === "excel" ? "ApprovedDocuments.xlsx" : "ApprovedDocuments.pdf";
      if (disposition && disposition.includes("filename=")) {
        const match = disposition.match(/filename="?([^"]+)"?/);
        if (match && match[1]) filename = match[1];
      }
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      showToast?.(`${format.toUpperCase()} export downloaded successfully.`);
    } catch {
      toast.error(`Failed to download ${format.toUpperCase()} export.`);
    }
  };

  const [fileToDelete, setFileToDelete] = useState<Doc | null>(null);
  const [deleteFileConfirmed, setDeleteFileConfirmed] = useState(false);
  const [isDeletingFile, setIsDeletingFile] = useState(false);
  const [deleteFileError, setDeleteFileError] = useState("");

  const [folderToDelete, setFolderToDelete] = useState<Folder | null>(null);
  const [folderToEdit, setFolderToEdit] = useState<Folder | null>(null);
  const [folderEditName, setFolderEditName] = useState("");
  const [isSavingFolderEdit, setIsSavingFolderEdit] = useState(false);
  const [folderEditError, setFolderEditError] = useState("");
  const [deleteFolderConfirmed, setDeleteFolderConfirmed] = useState(false);
  const [isDeletingFolder, setIsDeletingFolder] = useState(false);
  const [deleteFolderError, setDeleteFolderError] = useState("");
  const deleteModalRef = useRef<HTMLDivElement>(null);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);

  const restoreDeleteModalFocus = useCallback(() => {
    if (deleteTriggerRef.current && document.contains(deleteTriggerRef.current)) {
      window.requestAnimationFrame(() => deleteTriggerRef.current?.focus());
    }
  }, []);

  const closeDeleteFileModal = useCallback((restoreFocus = true) => {
    if (isDeletingFile) return;
    setFileToDelete(null);
    setDeleteFileConfirmed(false);
    setDeleteFileError("");
    if (restoreFocus) restoreDeleteModalFocus();
  }, [isDeletingFile, restoreDeleteModalFocus]);

  const closeDeleteFolderModal = useCallback((restoreFocus = true) => {
    if (isDeletingFolder) return;
    setFolderToDelete(null);
    setDeleteFolderConfirmed(false);
    setDeleteFolderError("");
    if (restoreFocus) restoreDeleteModalFocus();
  }, [isDeletingFolder, restoreDeleteModalFocus]);

  useEffect(() => {
    const activeDeleteKind = folderToDelete ? "folder" : fileToDelete ? "file" : null;
    if (!activeDeleteKind) return;
    const isBusy = activeDeleteKind === "folder" ? isDeletingFolder : isDeletingFile;
    const closeActive = activeDeleteKind === "folder" ? closeDeleteFolderModal : closeDeleteFileModal;
    const modalEl = deleteModalRef.current;
    const focusTimer = window.setTimeout(() => {
      const firstFocusable = modalEl?.querySelector<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }, 0);

    const handleModalKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!isBusy) closeActive(true);
        return;
      }
      if (e.key === "Tab" && modalEl) {
        const focusables = Array.from(
          modalEl.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleModalKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleModalKeyDown);
    };
  }, [folderToDelete, isDeletingFolder, closeDeleteFolderModal, fileToDelete, isDeletingFile, closeDeleteFileModal]);

  const handleDeleteFolder = (f: Folder, e?: React.MouseEvent) => {
    e?.stopPropagation();
    deleteTriggerRef.current = (e?.currentTarget as HTMLElement | null) ?? (document.activeElement as HTMLElement | null);
    setActiveMenuId(null);
    setFileToDelete(null);
    setDeleteFileConfirmed(false);
    setDeleteFileError("");
    setFolderToDelete(f);
    setDeleteFolderConfirmed(false);
    setDeleteFolderError("");
  };

  const handleEditFolder = (f: Folder, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveMenuId(null);
    setFolderToEdit(f);
    setFolderEditName(f.name);
    setFolderEditError("");
  };

  const saveFolderEdit = async () => {
    if (!folderToEdit || !folderEditName.trim() || isSavingFolderEdit) return;
    setIsSavingFolderEdit(true);
    setFolderEditError("");
    try {
      const res = await apiFetch(`/api/v1/document-folders/${folderToEdit.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: folderEditName.trim() }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) {
        const message = payload?.error?.message || "Folder could not be updated.";
        setFolderEditError(message);
        setIsSavingFolderEdit(false);
        return;
      }
      setFolderToEdit(null);
      setIsSavingFolderEdit(false);
      if (folder?.id === folderToEdit.id) {
        void open({ ...folder, name: payload?.data?.name || folderEditName.trim() });
      }
      onReload?.();
      showToast?.("Folder updated successfully.");
    } catch {
      const message = "Folder could not be updated.";
      setFolderEditError(message);
      setIsSavingFolderEdit(false);
    }
  };

  const confirmDeleteFolder = async () => {
    if (!folderToDelete || isDeletingFolder) return;
    const targetFolder = folderToDelete;
    setIsDeletingFolder(true);
    setDeleteFolderError("");
    try {
      const res = await apiFetch(`/api/v1/document-folders/${targetFolder.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          confirmation: targetFolder.name,
          projectId: project?.id ?? null,
        }),
      });
      const d = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          res.status === 403
            ? "You don't have permission to delete folders. Only workspace owners or admins can delete folders."
            : d?.error?.message || "Unable to delete this folder. Please try again.";
        setDeleteFolderError(msg);
        setIsDeletingFolder(false);
        return;
      }
      const wasOpenFolder = folder?.id === targetFolder.id;
      setIsDeletingFolder(false);
      setFolderToDelete(null);
      setDeleteFolderConfirmed(false);
      setDeleteFolderError("");
      onFolderDeleted?.(targetFolder.id);
      if (wasOpenFolder) back();
      onReload?.();
      showToast?.("Folder deleted successfully.");
    } catch {
      const msg = "Unable to delete this folder. Please try again.";
      setDeleteFolderError(msg);
      setIsDeletingFolder(false);
    }
  };

  const handleDeleteDoc = (d: Doc, e?: React.MouseEvent) => {
    e?.stopPropagation();
    deleteTriggerRef.current = (e?.currentTarget as HTMLElement | null) ?? (document.activeElement as HTMLElement | null);
    setActiveMenuId(null);
    setFolderToDelete(null);
    setDeleteFolderConfirmed(false);
    setDeleteFolderError("");
    setFileToDelete(d);
    setDeleteFileConfirmed(false);
    setDeleteFileError("");
  };

  const confirmDeleteDoc = async () => {
    if (!fileToDelete || isDeletingFile) return;
    const targetDoc = fileToDelete;
    const currentFolder = folder;
    setIsDeletingFile(true);
    setDeleteFileError("");
    try {
      const res = await apiFetch(`/api/v1/documents/${targetDoc.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          projectId: project?.id ?? null,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          res.status === 403
            ? "You don't have permission to delete files. Only workspace owners or admins can delete files."
            : data?.error?.message || "Unable to delete this file. Please try again.";
        setDeleteFileError(msg);
        setIsDeletingFile(false);
        return;
      }
      setIsDeletingFile(false);
      setFileToDelete(null);
      setDeleteFileConfirmed(false);
      setDeleteFileError("");
      onDocDeleted?.(targetDoc.id);
      onReload?.();
      if (currentFolder) open(currentFolder);
      showToast?.("File deleted successfully.");
    } catch {
      const msg = "Unable to delete this file. Please try again.";
      setDeleteFileError(msg);
      setIsDeletingFile(false);
    }
  };

  const filteredFolders = folders.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));
  const filteredDocs = docs.filter((d) => d.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <section className="documents">
      <div className="workspace-doc-container">
      {/* Figma Reference 1 Header & Toolbar (Root View) */}
      {!folder ? (
        <div className="workspace-doc-toolbar">
          <h3 className="workspace-doc-title">Documents</h3>
          <div className="workspace-doc-actions">
            <div className="workspace-doc-search">
              <div className="workspace-doc-search-icon-box">
                <Search size={16} />
              </div>
              <input
                type="text"
                placeholder="Search..."
                aria-label="Search folders"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="button" className="workspace-doc-btn-new" onClick={add} style={{ order: 3 }}>
              <Plus size={20} aria-hidden="true" />
              New Folder
            </button>
            <button type="button" className="workspace-doc-btn-upload" onClick={upload} style={{ order: 2 }}>
              <Upload size={16} aria-hidden="true" />
              Upload
            </button>
            <div className="workspace-doc-view-toggle" style={{ order: 1 }} role="group" aria-label="View mode">
              <button
                type="button"
                className={!grid ? "active" : ""}
                onClick={() => setGrid(false)}
                title="List View"
                aria-label="List View"
                aria-pressed={!grid}
              >
                <LayoutList size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={grid ? "active" : ""}
                onClick={() => setGrid(true)}
                title="Grid View"
                aria-label="Grid View"
                aria-pressed={grid}
              >
                <Grid2X2 size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Figma Reference 2 Header & Toolbar (Folder View) */
        <div className="workspace-doc-toolbar">
          <div className="workspace-doc-breadcrumbs">
            <button className="workspace-doc-breadcrumb-link" onClick={back}>
              <ArrowLeft size={16} /> Documents
            </button>
            <span className="workspace-doc-breadcrumb-sep">›</span>
            <span className="workspace-doc-breadcrumb-current">{folder.name}</span>
          </div>
          <div className="workspace-doc-actions">
            <div className="workspace-doc-search">
              <div className="workspace-doc-search-icon-box">
                <Search size={16} />
              </div>
              <input
                type="text"
                placeholder="Search files..."
                aria-label="Search files"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="workspace-doc-view-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className={!grid ? "active" : ""}
                onClick={() => setGrid(false)}
                title="List View"
                aria-label="List View"
                aria-pressed={!grid}
              >
                <LayoutList size={20} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={grid ? "active" : ""}
                onClick={() => setGrid(true)}
                title="Grid View"
                aria-label="Grid View"
                aria-pressed={grid}
              >
                <Grid2X2 size={20} aria-hidden="true" />
              </button>
            </div>
            <button type="button" className="workspace-doc-btn-upload" onClick={upload}>
              <Upload size={16} aria-hidden="true" />
              Upload
            </button>
          </div>
        </div>
      )}

      {/* Figma Reference 2 Selected Folder Summary Card */}
      {folder && (
        <div className="workspace-doc-summary-card">
          <div className="workspace-doc-summary-left">
            <div className="workspace-doc-summary-badge">
              <FolderIcon size={20} />
            </div>
            <div className="workspace-doc-summary-info">
              <div className="workspace-doc-summary-name">{folder.name}</div>
              <div className="workspace-doc-summary-meta">
                {folder.itemCount === 1 ? "1 item" : `${folder.itemCount} items`} | {size(folder.sizeBytes)}
              </div>
            </div>
          </div>
          <div className="workspace-doc-summary-right">
            <span className="workspace-doc-summary-date">Last modified: {date(folder.updatedAt)}</span>
            <button
              className="workspace-doc-btn-upload"
              style={{ height: "36px", padding: "0 12px", fontSize: "13px" }}
              onClick={(e) => handleExport(folder.id, "excel", e)}
              title="Download Approved Files as Excel"
            >
              <FileSpreadsheet size={15} />
              Export Excel
            </button>
            <button
              className="workspace-doc-btn-upload"
              style={{ height: "36px", padding: "0 12px", fontSize: "13px" }}
              onClick={(e) => handleExport(folder.id, "pdf", e)}
              title="Download Approved Files as PDF"
            >
              <FileDown size={15} />
              Export PDF
            </button>
            <div className="workspace-doc-col-action" onClick={(e) => e.stopPropagation()}>
              <button
                className="workspace-doc-action-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveMenuId(activeMenuId === `summary-${folder.id}` ? null : `summary-${folder.id}`);
                }}
                title="Folder options"
                aria-label="More options"
              >
                <MoreHorizontal size={18} />
              </button>
              {activeMenuId === `summary-${folder.id}` && (
                <ActionMenu>
                  <div className="workspace-doc-dropdown" onClick={(e) => e.stopPropagation()}>
                    <button className="workspace-doc-dropdown-item" onClick={() => { setActiveMenuId(null); open(folder); }}>
                      <FolderIcon size={15} /> Open Folder
                    </button>
                    <button className="workspace-doc-dropdown-item" onClick={(e) => handleEditFolder(folder, e)}>
                      <Edit2 size={15} /> Edit Folder
                    </button>
                    <div className="workspace-doc-dropdown-sep" />
                    <button className="workspace-doc-dropdown-item danger" onClick={(e) => handleDeleteFolder(folder, e)}>
                      <Trash2 size={15} /> Delete Folder
                    </button>
                  </div>
                </ActionMenu>
              )}
            </div>
          </div>
        </div>
      )}

      {docsError && (
        <div className="workspace-doc-error-banner" role="alert">
          <span>{docsError}</span>
          {onRetry && (
            <button type="button" className="workspace-doc-error-retry" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      )}

      {/* Root / Folder Listing Surface (Figma Frame 2147225139 / Frame 2147225174) */}
      <div className={`workspace-doc-surface${grid ? " is-grid" : ""}`}>
      {(folder ? docsLoading : foldersLoading) ? (
        grid ? (
          <div className="workspace-doc-grid" aria-busy="true" aria-label="Loading documents">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="workspace-doc-skeleton-card">
                <div className="workspace-doc-skeleton-pulse" style={{ width: "40px", height: "40px", borderRadius: "48px" }} />
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div className="workspace-doc-skeleton-pulse" style={{ width: "70%", height: "16px" }} />
                  <div className="workspace-doc-skeleton-pulse" style={{ width: "45%", height: "14px" }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="workspace-doc-table-card" aria-busy="true" aria-label="Loading documents">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="workspace-doc-skeleton-row">
                <div className="workspace-doc-skeleton-pulse" style={{ width: "40px", height: "40px", borderRadius: "48px", flexShrink: 0 }} />
                <div className="workspace-doc-skeleton-pulse" style={{ width: "40%", height: "16px" }} />
                <div className="workspace-doc-skeleton-pulse" style={{ width: "80px", height: "14px", marginLeft: "auto" }} />
              </div>
            ))}
          </div>
        )
      ) : !folder ? (
        !filteredFolders.length ? (
          <TableEmptyState compact title="No Folders found" text="Create a folder to organise this project's files." actionLabel="New Folder" onAction={add} />
        ) : !grid ? (
          <div className="workspace-doc-table-card">
            <div className="workspace-doc-table-inner" role="table" aria-label="Project document folders">
              <div className="workspace-doc-table-head" role="row">
                <div role="columnheader"><div>NAME</div></div>
                <div role="columnheader"><div>ITEMS</div></div>
                <div role="columnheader"><div>SIZE</div></div>
                <div role="columnheader"><div>LAST MODIFIED</div></div>
                <div role="columnheader" aria-label="Actions" />
              </div>
              <div className="workspace-doc-table-body" role="rowgroup">
                {filteredFolders.map((f) => (
                  <div
                    key={f.id}
                    className={`workspace-doc-table-row${activeMenuId === f.id ? " is-menu-open" : ""}`}
                    onClick={() => open(f)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        open(f);
                      }
                    }}
                    role="row"
                    tabIndex={0}
                    aria-label={`Open folder ${f.name}`}
                  >
                    <div className="workspace-doc-col-name" role="cell">
                      <div className="workspace-doc-icon-folder" aria-hidden="true">
                        <FolderIcon size={20} />
                      </div>
                      <span className="workspace-doc-name-text" title={f.name}>{f.name}</span>
                    </div>
                    <span className="workspace-doc-cell-muted" role="cell">{f.itemCount} items</span>
                    <span className="workspace-doc-cell-muted" role="cell">{size(f.sizeBytes)}</span>
                    <span className="workspace-doc-cell-muted" role="cell">{date(f.updatedAt)}</span>
                    <div className="workspace-doc-col-action" role="cell" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="workspace-doc-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(activeMenuId === f.id ? null : f.id);
                        }}
                        title="More options"
                        aria-label={`More options for ${f.name}`}
                        aria-haspopup="menu"
                        aria-expanded={activeMenuId === f.id}
                      >
                        <MoreHorizontal size={20} aria-hidden="true" />
                      </button>
                      {activeMenuId === f.id && (
                        <ActionMenu>
                          <div className="workspace-doc-dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className="workspace-doc-dropdown-item"
                              role="menuitem"
                              onClick={() => {
                                setActiveMenuId(null);
                                open(f);
                              }}
                            >
                              <FolderIcon size={18} aria-hidden="true" /> Open Folder
                            </button>
                            <button
                              type="button"
                              className="workspace-doc-dropdown-item"
                              role="menuitem"
                              onClick={(e) => handleEditFolder(f, e)}
                            >
                              <Edit2 size={18} aria-hidden="true" /> Edit Folder
                            </button>
                            <button
                              type="button"
                              className="workspace-doc-dropdown-item danger"
                              role="menuitem"
                              onClick={(e) => handleDeleteFolder(f, e)}
                            >
                              <Trash2 size={18} aria-hidden="true" /> Delete Folder
                            </button>
                          </div>
                        </ActionMenu>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="workspace-doc-grid" role="grid" aria-label="Project document folders">
            {filteredFolders.map((f) => (
              <div
                key={f.id}
                className={`workspace-doc-grid-card is-folder-card${activeMenuId === f.id ? " is-menu-open" : ""}`}
                onClick={() => open(f)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    open(f);
                  }
                }}
                role="gridcell"
                tabIndex={0}
                aria-label={`Open folder ${f.name}`}
              >
                <div className="workspace-doc-grid-top">
                  <div className="workspace-doc-icon-folder" aria-hidden="true">
                    <FolderIcon size={20} />
                  </div>
                  <div className="workspace-doc-col-action" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="workspace-doc-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuId(activeMenuId === f.id ? null : f.id);
                      }}
                      title="More options"
                      aria-label={`More options for ${f.name}`}
                      aria-haspopup="menu"
                      aria-expanded={activeMenuId === f.id}
                    >
                      <MoreVertical size={22} strokeWidth={2.5} aria-hidden="true" />
                    </button>
                    {activeMenuId === f.id && (
                      <ActionMenu>
                        <div className="workspace-doc-dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="workspace-doc-dropdown-item"
                            role="menuitem"
                            onClick={() => {
                              setActiveMenuId(null);
                              open(f);
                            }}
                          >
                            <FolderIcon size={18} aria-hidden="true" /> Open Folder
                          </button>
                          <button
                            type="button"
                            className="workspace-doc-dropdown-item"
                            role="menuitem"
                            onClick={(e) => handleEditFolder(f, e)}
                          >
                            <Edit2 size={18} aria-hidden="true" /> Edit Folder
                          </button>
                          <button
                            type="button"
                            className="workspace-doc-dropdown-item danger"
                            role="menuitem"
                            onClick={(e) => handleDeleteFolder(f, e)}
                          >
                            <Trash2 size={18} aria-hidden="true" /> Delete Folder
                          </button>
                        </div>
                      </ActionMenu>
                    )}
                  </div>
                </div>
                <div className="workspace-doc-grid-info">
                  <div className="workspace-doc-grid-row-1">
                    <span className="workspace-doc-name-text" title={f.name}>{f.name}</span>
                    <time className="workspace-doc-grid-date">{date(f.updatedAt)}</time>
                  </div>
                  <div className="workspace-doc-grid-row-2">
                    <span className="workspace-doc-grid-count">
                      {f.itemCount === 1 ? "1 item" : `${f.itemCount} items`}
                    </span>
                    <span className="workspace-doc-grid-size">{size(f.sizeBytes)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        /* Folder View Content: Documents List / Grid */
        !filteredDocs.length ? (
          <TableEmptyState compact title="No Files found" text="Upload a file to add it to this folder." actionLabel="Upload File" onAction={upload} />
        ) : !grid ? (
          <div className="workspace-doc-table-card">
            <div className="workspace-doc-table-inner" role="table" aria-label="Folder documents">
              <div className="workspace-doc-table-head doc-mode" role="row">
                <div role="columnheader"><div>NAME</div></div>
                <div role="columnheader"><div>PROJECT</div></div>
                <div role="columnheader"><div>SIZE</div></div>
                <div role="columnheader"><div>MODIFIED</div></div>
                <div role="columnheader" aria-label="Actions" />
              </div>
              <div className="workspace-doc-table-body" role="rowgroup">
                {filteredDocs.map((x) => (
                  <div
                    key={x.id}
                    className={`workspace-doc-table-row doc-mode${activeMenuId === x.id ? " is-menu-open" : ""}`}
                    role="row"
                  >
                    <div className="workspace-doc-col-name" role="cell">
                      <div className="workspace-doc-icon-file" aria-hidden="true">
                        {renderFileIcon(x.name)}
                      </div>
                      <span className="workspace-doc-name-text" title={x.name}>{x.name}</span>
                      {(x.isApproved || x.approvalStatus === "approved") && (
                        <span className="workspace-doc-approved-badge">
                          <Check size={11} /> Approved
                        </span>
                      )}
                    </div>
                    <span className="workspace-doc-cell-muted" role="cell">{x.projectName || project?.name || "General"}</span>
                    <span className="workspace-doc-cell-muted" role="cell">{size(x.sizeBytes)}</span>
                    <span className="workspace-doc-cell-muted" role="cell">{date(x.updatedAt)}</span>
                    <div className="workspace-doc-col-action" role="cell" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="workspace-doc-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(activeMenuId === x.id ? null : x.id);
                        }}
                        title="File options"
                        aria-label={`More options for ${x.name}`}
                        aria-haspopup="menu"
                        aria-expanded={activeMenuId === x.id}
                      >
                        <MoreHorizontal size={20} aria-hidden="true" />
                      </button>
                      {activeMenuId === x.id && (
                        <ActionMenu>
                          <div className="workspace-doc-dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                            <a
                              className="workspace-doc-dropdown-item"
                              role="menuitem"
                              href={`/api/v1/documents/${x.id}/download`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => void handleDocAction(x, "view", e)}
                            >
                              <Eye size={18} aria-hidden="true" /> View
                            </a>
                            <a
                              className="workspace-doc-dropdown-item"
                              role="menuitem"
                              href={`/api/v1/documents/${x.id}/download`}
                              download={x.name}
                              onClick={(e) => void handleDocAction(x, "download", e)}
                            >
                              <Download size={18} aria-hidden="true" /> Download
                            </a>
                            <div className="workspace-doc-dropdown-sep" role="separator" />
                            <button
                              type="button"
                              className="workspace-doc-dropdown-item danger"
                              role="menuitem"
                              onClick={(e) => handleDeleteDoc(x, e)}
                            >
                              <Trash2 size={18} aria-hidden="true" /> Delete
                            </button>
                          </div>
                        </ActionMenu>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="workspace-doc-grid" role="grid" aria-label="Folder documents">
            {filteredDocs.map((x) => (
              <div
                key={x.id}
                className={`workspace-doc-grid-card${activeMenuId === x.id ? " is-menu-open" : ""}`}
                onClick={() => void handleDocAction(x, "view")}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    void handleDocAction(x, "view");
                  }
                }}
                role="gridcell"
                tabIndex={0}
                aria-label={`Open document ${x.name}`}
              >
                <div className="workspace-doc-grid-top">
                  <div className="workspace-doc-icon-file" aria-hidden="true">
                    {renderFileIcon(x.name)}
                  </div>
                  <div className="workspace-doc-col-action" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="workspace-doc-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuId(activeMenuId === x.id ? null : x.id);
                      }}
                      title="File options"
                      aria-label={`More options for ${x.name}`}
                      aria-haspopup="menu"
                      aria-expanded={activeMenuId === x.id}
                    >
                      <MoreHorizontal size={22} aria-hidden="true" />
                    </button>
                    {activeMenuId === x.id && (
                      <ActionMenu>
                        <div className="workspace-doc-dropdown" role="menu" onClick={(e) => e.stopPropagation()}>
                          <a
                            className="workspace-doc-dropdown-item"
                            role="menuitem"
                            href={`/api/v1/documents/${x.id}/download`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => void handleDocAction(x, "view", e)}
                          >
                            <Eye size={18} aria-hidden="true" /> View
                          </a>
                          <a
                            className="workspace-doc-dropdown-item"
                            role="menuitem"
                            href={`/api/v1/documents/${x.id}/download`}
                            download={x.name}
                            onClick={(e) => void handleDocAction(x, "download", e)}
                          >
                            <Download size={18} aria-hidden="true" /> Download
                          </a>
                          <div className="workspace-doc-dropdown-sep" role="separator" />
                          <button
                            type="button"
                            className="workspace-doc-dropdown-item danger"
                            role="menuitem"
                            onClick={(e) => handleDeleteDoc(x, e)}
                          >
                            <Trash2 size={18} aria-hidden="true" /> Delete
                          </button>
                        </div>
                      </ActionMenu>
                    )}
                  </div>
                </div>
                <div className="workspace-doc-grid-info">
                  <div className="workspace-doc-grid-row-1">
                    <span className="workspace-doc-name-text" title={x.name}>{x.name}</span>
                    <time className="workspace-doc-grid-date">{date(x.updatedAt)}</time>
                  </div>
                  <div className="workspace-doc-grid-row-2">
                    <span className="workspace-doc-grid-count">{x.projectName || project?.name || "General"}</span>
                    <span className="workspace-doc-grid-size">{size(x.sizeBytes)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
      </div>
      </div>

      {/* Figma Frame 2147225094 / Frame 2147225027 Delete File Confirmation Modal */}
      {fileToDelete && (
        <div
          className="workspace-doc-modal-backdrop"
          onClick={() => {
            if (!isDeletingFile) closeDeleteFileModal(true);
          }}
        >
          <div
            ref={deleteModalRef}
            className="workspace-doc-modal-card is-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-file-modal-title"
            aria-describedby="delete-file-modal-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="workspace-doc-delete-inner">
              <button
                type="button"
                className="workspace-doc-delete-close"
                disabled={isDeletingFile}
                onClick={() => closeDeleteFileModal(true)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>

              <div className="workspace-doc-delete-badge" aria-hidden="true">
                <Trash2 size={28} />
              </div>

              <div className="workspace-doc-delete-copy">
                <h4 id="delete-file-modal-title" className="workspace-doc-delete-heading">
                  Delete File?
                </h4>
                <p id="delete-file-modal-desc" className="workspace-doc-delete-desc">
                  This file will be permanently deleted from &quot;{fileToDelete.name}&quot;. This action cannot be undone.
                </p>
              </div>

              {deleteFileError && (
                <div className="workspace-doc-modal-error" role="alert" style={{ width: "100%", textAlign: "left" }}>
                  {deleteFileError}
                </div>
              )}

              <div className="workspace-doc-delete-file-card">
                <div className="workspace-doc-delete-file-badge is-file-badge" aria-hidden="true">
                  {renderFileIcon(fileToDelete.name)}
                </div>
                <div className="workspace-doc-delete-folder-info">
                  <span className="workspace-doc-delete-folder-name" title={fileToDelete.name}>
                    {fileToDelete.name}
                  </span>
                  <span className="workspace-doc-delete-folder-meta">
                    {size(fileToDelete.sizeBytes)}
                  </span>
                </div>
              </div>

              <label className="workspace-doc-checkbox-wrap">
                <input
                  type="checkbox"
                  checked={deleteFileConfirmed}
                  disabled={isDeletingFile}
                  onChange={(e) => setDeleteFileConfirmed(e.target.checked)}
                />
                <span>I understand this action cannot be undone</span>
              </label>
            </div>

            <div className="workspace-doc-modal-footer">
              <button
                type="button"
                className="workspace-doc-btn-cancel"
                disabled={isDeletingFile}
                onClick={() => closeDeleteFileModal(true)}
              >
                No, Keep It,
              </button>
              <button
                type="button"
                className="workspace-doc-btn-danger"
                disabled={!deleteFileConfirmed || isDeletingFile}
                aria-busy={isDeletingFile}
                onClick={confirmDeleteDoc}
              >
                {isDeletingFile ? (
                  <>
                    <Loader2 size={16} className="workspace-doc-spin" aria-hidden="true" />
                    Deleting...
                  </>
                ) : (
                  "Yes, Delete!"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Folder Confirmation Modal (Figma Frame 2147225093 & Frame 2147225027) */}
      {folderToDelete && (
        <div
          className="workspace-doc-modal-backdrop"
          onClick={() => {
            if (!isDeletingFolder) closeDeleteFolderModal(true);
          }}
        >
          <div
            ref={deleteModalRef}
            className="workspace-doc-modal-card is-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-folder-modal-title"
            aria-describedby="delete-folder-modal-desc"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="workspace-doc-delete-inner">
              <button
                type="button"
                className="workspace-doc-delete-close"
                disabled={isDeletingFolder}
                onClick={() => closeDeleteFolderModal(true)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>

              <div className="workspace-doc-delete-badge" aria-hidden="true">
                {/* Figma #181: solid bin */}
                <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17 6H22V8H20V21C20 21.55 19.55 22 19 22H5C4.45 22 4 21.55 4 21V8H2V6H7V3C7 2.45 7.45 2 8 2H16C16.55 2 17 2.45 17 3V6ZM9 11V17H11V11H9ZM13 11V17H15V11H13ZM9 4V6H15V4H9Z" />
                </svg>
              </div>

              <div className="workspace-doc-delete-copy">
                <h4 id="delete-folder-modal-title" className="workspace-doc-delete-heading">
                  Delete Folder?
                </h4>
                <p id="delete-folder-modal-desc" className="workspace-doc-delete-desc">
                  {folderToDelete.itemCount === 0 ? (
                    <>This will permanently delete the empty folder <strong>“{folderToDelete.name}”</strong> (including any nested subfolders). This action cannot be undone.</>
                  ) : (
                    <>This will permanently delete <strong>“{folderToDelete.name}”</strong> including all files inside this folder. This action cannot be undone.</>
                  )}
                </p>
              </div>

              {deleteFolderError && (
                <div className="workspace-doc-modal-error" role="alert" style={{ width: "100%", textAlign: "left" }}>
                  {deleteFolderError}
                </div>
              )}

              <div className="workspace-doc-delete-file-card">
                {/* Figma #184: the open folder in a blue circle */}
                <FolderFileIcon type="folder" />
                <div className="workspace-doc-delete-folder-info">
                  <span className="workspace-doc-delete-folder-name" title={folderToDelete.name}>
                    {folderToDelete.name}
                  </span>
                  <span className="workspace-doc-delete-folder-meta">
                    {folderToDelete.itemCount === 1 ? "1 item" : `${folderToDelete.itemCount} items`} | {size(folderToDelete.sizeBytes)}
                  </span>
                </div>
              </div>

              <label className="workspace-doc-checkbox-wrap">
                <input
                  type="checkbox"
                  checked={deleteFolderConfirmed}
                  disabled={isDeletingFolder}
                  onChange={(e) => setDeleteFolderConfirmed(e.target.checked)}
                  className="workspace-doc-delete-check"
                />
                <span>I understand this action cannot be undone</span>
              </label>
            </div>

            <div className="workspace-doc-modal-footer">
              <button
                type="button"
                className="workspace-doc-btn-cancel"
                disabled={isDeletingFolder}
                onClick={() => closeDeleteFolderModal(true)}
              >
                No, Keep It,
              </button>
              <button
                type="button"
                className="workspace-doc-btn-danger"
                disabled={!deleteFolderConfirmed || isDeletingFolder}
                onClick={confirmDeleteFolder}
              >
                {isDeletingFolder ? (
                  <>
                    <Loader2 size={16} className="workspace-doc-spin" aria-hidden="true" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  "Yes, Delete!"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {folderToEdit && (
        <div className="workspace-doc-modal-backdrop" onClick={() => !isSavingFolderEdit && setFolderToEdit(null)}>
          <div className="workspace-doc-modal-card" role="dialog" aria-modal="true" aria-labelledby="edit-folder-modal-heading" onClick={(e) => e.stopPropagation()}>
            <div className="workspace-doc-modal-header">
              <h3 id="edit-folder-modal-heading" className="workspace-doc-modal-title">Edit Folder</h3>
              <button type="button" className="workspace-doc-modal-close" disabled={isSavingFolderEdit} onClick={() => setFolderToEdit(null)} aria-label="Close modal">
                <X size={18} />
              </button>
            </div>
            <div className="workspace-doc-modal-panel">
              {folderEditError && <div className="workspace-doc-modal-error" role="alert">{folderEditError}</div>}
              <label className="workspace-doc-modal-label">
                <span>Folder Name <span className="required" style={{ color: "var(--danger-solid)" }}>*</span></span>
                <input
                  autoFocus
                  className="workspace-doc-modal-input"
                  value={folderEditName}
                  onChange={(e) => { setFolderEditName(e.target.value); setFolderEditError(""); }}
                  onKeyDown={(e) => { if (e.key === "Enter") void saveFolderEdit(); }}
                />
              </label>
            </div>
            <div className="workspace-doc-modal-footer">
              <button type="button" className="workspace-doc-btn-cancel" disabled={isSavingFolderEdit} onClick={() => setFolderToEdit(null)}>Cancel</button>
              <button type="button" className="workspace-doc-btn-submit" disabled={!folderEditName.trim() || isSavingFolderEdit} onClick={saveFolderEdit}>
                {isSavingFolderEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Payments({
  p,
  b,
  rows,
  s,
  load,
  showToast,
}: {
  p: Project;
  b: Boq[];
  rows: Invoice[];
  s: { budget: number; paid: number; due: number };
  load: () => void;
  showToast?: (msg: string) => void;
}) {
  const [modal, setModal] = useState(false);
  const [requestPaymentModal, setRequestPaymentModal] = useState(false);
  const [drawerInvoice, setDrawerInvoice] = useState<Invoice | null>(null);
  const [recordModalInvoice, setRecordModalInvoice] = useState<Invoice | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".workspace-payment-menu-container")) {
        setActiveMenuId(null);
      }
    };
    if (activeMenuId) {
      document.addEventListener("click", handleOutsideClick);
      return () => document.removeEventListener("click", handleOutsideClick);
    }
  }, [activeMenuId]);

  const handleOpenRecord = (inv?: Invoice) => {
    setActiveMenuId(null);
    setRecordModalInvoice(inv || null);
    setModal(true);
  };

  const handleDownloadPdf = async (inv: Invoice) => {
    setActiveMenuId(null);
    try {
      const res = await apiFetch(`/api/v1/invoices/${inv.id}/pdf`, { credentials: "include" });
      if (!res.ok) throw new Error("Invoice PDF not generated yet");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${inv.invoiceNumber || "Invoice"}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast?.("Invoice PDF downloaded successfully.");
    } catch {
      toast.error("Invoice PDF could not be downloaded.");
    }
  };

  // Metrics calculations
  const totalContract = s.budget || 0;
  const totalInvoiced = rows.reduce((acc, x) => acc + (x.totalAmount || 0), 0);
  const totalPaid = s.paid || 0;
  const totalOutstanding = s.due || 0;

  const invoicedPct = totalContract > 0 ? ((totalInvoiced / totalContract) * 100).toFixed(1) : "0.0";
  const paidPct = totalContract > 0 ? ((totalPaid / totalContract) * 100).toFixed(1) : "0.0";

  const isOverdueDate = (dueDate?: string) => {
    if (!dueDate) return false;
    const t = new Date(dueDate).getTime();
    return !isNaN(t) && t < Date.now();
  };

  const overdueRows = rows.filter(
    (x) => x.status === "overdue" || (isOverdueDate(x.dueDate) && (x.outstanding || 0) > 0)
  );
  const totalOverdue = overdueRows.reduce((acc, x) => acc + (x.outstanding || 0), 0);

  return (
    <div className="workspace-payment-container">
      {/* Figma Frame 2147225071: 4 Metric Cards */}
      <div className="workspace-payment-metrics-container">
        {/* Card 1: Contract Value */}
        <div className="workspace-payment-metric-card">
          <span className="workspace-payment-metric-label">Contract Value</span>
          <span className="workspace-payment-metric-value">{money(totalContract)}</span>
          <span className="workspace-payment-metric-sub">Total Project Budget</span>
        </div>

        {/* Card 2: Invoiced */}
        <div className="workspace-payment-metric-card">
          <span className="workspace-payment-metric-label">Invoiced</span>
          <span className="workspace-payment-metric-value">{formatCompactMoney(totalInvoiced)}</span>
          <span className="workspace-payment-metric-sub">{invoicedPct}% of contract</span>
        </div>

        {/* Card 3: Paid */}
        <div className="workspace-payment-metric-card">
          <span className="workspace-payment-metric-label">Paid</span>
          <span className="workspace-payment-metric-value paid">{formatCompactMoney(totalPaid)}</span>
          <span className="workspace-payment-metric-sub">{paidPct}% of contract</span>
        </div>

        {/* Card 4: Outstanding */}
        <div className="workspace-payment-metric-card">
          <span className="workspace-payment-metric-label">Outstanding</span>
          <span className="workspace-payment-metric-value outstanding">{formatCompactMoney(totalOutstanding)}</span>
          <span className={`workspace-payment-metric-sub ${totalOverdue > 0 ? "overdue" : ""}`}>
            {totalOverdue > 0 ? "Overdue" : "All current"}
          </span>
        </div>
      </div>

      {/* Figma Frame 2147225072 / 2147225065: Schedule Container */}
      <div className="workspace-payment-schedule-container">
        <header className="workspace-payment-schedule-header">
          <h4 className="workspace-payment-schedule-title">PAYMENT SCHEDULE</h4>
          <div className="workspace-payment-schedule-actions">
            <button
              type="button"
              className="workspace-payment-btn-record"
              onClick={() => setRequestPaymentModal(true)}
            >
              Request Client Payment
            </button>
            <button
              type="button"
              className="workspace-payment-btn-record"
              onClick={() => handleOpenRecord()}
            >
              <Plus size={16} />
              Record Payment
            </button>
          </div>
        </header>

        <div className="workspace-payment-table-panel">
          <div className="workspace-payment-table-wrapper">
            {/* Table Header (Frame 57 with E4ECFB pills) */}
            <div className="workspace-payment-table-head">
              <div className="workspace-payment-col workspace-payment-col-stage">
                <span className="workspace-payment-head-pill">STAGE</span>
              </div>
              <div className="workspace-payment-col workspace-payment-col-date">
                <span className="workspace-payment-head-pill">TRANSACTION DATE</span>
              </div>
              <div className="workspace-payment-col workspace-payment-col-due">
                <span className="workspace-payment-head-pill">DUE DATE</span>
              </div>
              <div className="workspace-payment-col workspace-payment-col-amount">
                <span className="workspace-payment-head-pill">AMOUNT</span>
              </div>
              <div className="workspace-payment-col workspace-payment-col-invoiced">
                <span className="workspace-payment-head-pill">INVOICED</span>
              </div>
              <div className="workspace-payment-col workspace-payment-col-paid">
                <span className="workspace-payment-head-pill">PAID</span>
              </div>
              <div className="workspace-payment-col workspace-payment-col-status">
                <span className="workspace-payment-head-pill">STATUS</span>
              </div>
              <div className="workspace-payment-col workspace-payment-col-action"></div>
            </div>

            {/* Table Rows (Frame 59) */}
            {rows.map((x) => {
              const isOverdue =
                x.status === "overdue" || (isOverdueDate(x.dueDate) && (x.outstanding || 0) > 0);
              const statusKey =
                x.status === "paid" ? "paid" : isOverdue ? "overdue" : x.status === "partially_paid" ? "partial" : "upcoming";
              const statusLabel =
                x.status === "paid"
                  ? "PAID"
                  : isOverdue
                  ? "OVERDUE"
                  : x.status === "partially_paid"
                  ? "PARTIAL"
                  : x.status
                  ? x.status.toUpperCase()
                  : "UPCOMING";

              return (
                <div key={x.id} className="workspace-payment-table-row">
                  {/* STAGE */}
                  <div className="workspace-payment-col workspace-payment-col-stage">
                    <div className="workspace-payment-stage-name" title={x.milestone || "General Milestone"}>
                      {x.milestone || "General Milestone"}
                    </div>
                    <div className="workspace-payment-stage-sub">
                      <span className="workspace-payment-stage-dot" />
                      <span>{x.transactionReference?.startsWith("SIM-") || x.paymentMethod === "upi" ? "Client Dashboard" : "Manual Entry"}</span>
                    </div>
                  </div>

                  {/* TRANSACTION DATE */}
                  <div className="workspace-payment-col workspace-payment-col-date">
                    <span className="workspace-payment-cell-text">{date(x.issueDate)}</span>
                  </div>

                  {/* DUE DATE */}
                  <div className="workspace-payment-col workspace-payment-col-due">
                    <span className={`workspace-payment-cell-text ${isOverdue ? "overdue" : ""}`}>
                      {x.dueDate ? date(x.dueDate) : "Upcoming"}
                    </span>
                  </div>

                  {/* AMOUNT */}
                  <div className="workspace-payment-col workspace-payment-col-amount">
                    <span className="workspace-payment-cell-amount">{formatCompactMoney(x.totalAmount)}</span>
                  </div>

                  {/* INVOICED */}
                  <div className="workspace-payment-col workspace-payment-col-invoiced">
                    {x.invoiceNumber ? (
                      <button
                        type="button"
                        className="workspace-payment-invoice-link"
                        onClick={() => setDrawerInvoice(x)}
                        title="View invoice details"
                      >
                        {x.invoiceNumber}
                      </button>
                    ) : (
                      <span className="workspace-payment-invoice-no">No</span>
                    )}
                  </div>

                  {/* PAID */}
                  <div className="workspace-payment-col workspace-payment-col-paid">
                    <span className="workspace-payment-cell-paid">
                      {x.totalPaid && x.totalPaid > 0 ? formatCompactMoney(x.totalPaid) : "—"}
                    </span>
                  </div>

                  {/* STATUS */}
                  <div className="workspace-payment-col workspace-payment-col-status">
                    <span className={`workspace-payment-badge ${statusKey}`}>
                      {statusLabel}
                    </span>
                  </div>

                  {/* Action Menu (3-dots) */}
                  <div className="workspace-payment-col workspace-payment-col-action workspace-payment-menu-container">
                    <button
                      type="button"
                      className="workspace-payment-action-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuId(activeMenuId === x.id ? null : x.id);
                      }}
                      aria-label="Payment row actions"
                    >
                      <MoreHorizontal size={18} />
                    </button>

                    {activeMenuId === x.id && (
                      <ActionMenu>
                        <div className="workspace-payment-menu-dropdown">
                          <button
                            type="button"
                            className="workspace-payment-menu-item"
                            onClick={() => {
                              setActiveMenuId(null);
                              setDrawerInvoice(x);
                            }}
                          >
                            <Eye size={14} />
                            View Transaction Details
                          </button>
                          <button
                            type="button"
                            className="workspace-payment-menu-item"
                            onClick={() => handleOpenRecord(x)}
                          >
                            <Plus size={14} />
                            Record Payment
                          </button>
                          <button
                            type="button"
                            className="workspace-payment-menu-item"
                            onClick={() => handleDownloadPdf(x)}
                          >
                            <Download size={14} />
                            Download Invoice PDF
                          </button>
                        </div>
                      </ActionMenu>
                    )}
                  </div>
                </div>
              );
            })}

            {!rows.length && (
              <div className="workspace-payment-empty">
                No invoices or payment records are linked to this project. Click Record Payment to add a transaction.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Payment Details Slide Drawer */}
      {drawerInvoice && (
        <PaymentDetailsDrawer
          invoice={drawerInvoice}
          project={p}
          boqs={b}
          onClose={() => setDrawerInvoice(null)}
          onRecordPayment={() => {
            const current = drawerInvoice;
            setDrawerInvoice(null);
            handleOpenRecord(current);
          }}
        />
      )}

      {/* Record Payment Modal */}
      {modal && (
        <RecordPaymentModal
          invoices={rows}
          initialInvoice={recordModalInvoice}
          close={() => {
            setModal(false);
            setRecordModalInvoice(null);
          }}
          load={load}
        />
      )}

      {/* Request Client Payment Modal */}
      {requestPaymentModal && (
        <RequestClientPaymentModal
          project={p}
          invoices={rows}
          close={() => setRequestPaymentModal(false)}
          load={load}
          showToast={showToast}
        />
      )}
    </div>
  );
}

function PaymentDetailsDrawer({
  invoice,
  project,
  boqs,
  onClose,
  onRecordPayment,
}: {
  invoice: Invoice;
  project: Project;
  boqs: Boq[];
  onClose: () => void;
  onRecordPayment: () => void;
}) {
  const isPaid = invoice.status === "paid";
  const isOverdue =
    invoice.status === "overdue" ||
    (invoice.dueDate && new Date(invoice.dueDate).getTime() < Date.now() && (invoice.outstanding || 0) > 0);
  const boqRef = boqs[0]?.boqNumber || project.projectCode || "BOQ-2024-004";
  const txnId = invoice.transactionReference || `TXN-${(invoice.id || "8F72A91C").slice(0, 8).toUpperCase()}`;
  const isClientDashboard = invoice.transactionReference?.startsWith("SIM-") || invoice.paymentMethod === "upi";

  const statusLabel = isPaid
    ? "PAID"
    : isOverdue
    ? "OVERDUE"
    : invoice.status === "partially_paid"
    ? "PARTIALLY PAID"
    : "ACTIVE";
  const statusClass = isPaid
    ? "paid"
    : isOverdue
    ? "overdue"
    : invoice.status === "partially_paid"
    ? "partial"
    : "active";

  return (
    <div className="workspace-payment-drawer-backdrop" onClick={onClose}>
      <div
        className="workspace-payment-drawer-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (Figma Frame 2147225093) */}
        <div className="workspace-payment-drawer-header">
          <div className="workspace-payment-drawer-title-group">
            <span className="workspace-payment-drawer-subtitle">TRANSACTION RECORD</span>
            <h3 className="workspace-payment-drawer-title">Payment Details</h3>
          </div>
          <button
            type="button"
            className="workspace-payment-drawer-close"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Card (Figma Frame 2147225027) */}
        <div className="workspace-payment-drawer-card">
          {/* Status Badges Row (Frame 2147225412) */}
          <div className="workspace-payment-drawer-badges">
            <span className={`workspace-payment-badge ${statusClass}`}>
              {statusLabel}
            </span>
            <span className="workspace-payment-drawer-source-badge">
              <span className="workspace-payment-stage-dot" />
              {isClientDashboard ? "CLIENT DASHBOARD" : "MANUAL ENTRY"}
            </span>
          </div>

          {/* Amount Frame (Frame 2147225413) */}
          <div className="workspace-payment-drawer-amount-block">
            <div className="workspace-payment-drawer-amount-val">
              {formatCompactMoney(invoice.totalPaid && invoice.totalPaid > 0 ? invoice.totalPaid : invoice.totalAmount)}
            </div>
            <div className="workspace-payment-drawer-amount-lbl">
              {invoice.totalPaid && invoice.totalPaid > 0 ? "Amount Received" : "Payment Amount"}
              {invoice.outstanding > 0 ? ` · ${money(invoice.outstanding)} outstanding` : " · Fully reconciled & settled"}
            </div>
          </div>

          <div className="workspace-payment-drawer-divider" />

          {/* Transaction Metadata Grid (Frame 2147225081) */}
          <div>
            <h4 className="workspace-payment-drawer-section-title">Transaction Metadata</h4>
            <div className="workspace-payment-drawer-grid">
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Transaction Type</span>
                <span className="workspace-payment-drawer-field-val">
                  {invoice.milestone || "Milestone Payment"}
                </span>
              </div>
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Payment Method</span>
                <span className="workspace-payment-drawer-field-val">
                  {words(invoice.paymentMethod || "bank_transfer").toUpperCase()}
                </span>
              </div>
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Transaction ID</span>
                <span className="workspace-payment-drawer-field-val">{txnId}</span>
              </div>
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Transaction Date</span>
                <span className="workspace-payment-drawer-field-val">
                  {date(invoice.paidAt || invoice.issueDate)}
                </span>
              </div>
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Transaction Time</span>
                <span className="workspace-payment-drawer-field-val">
                  {invoice.paidAt ? formatTime(invoice.paidAt) : "03:42 PM"}
                </span>
              </div>
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Linked Invoice</span>
                <span className="workspace-payment-drawer-field-val link">
                  {invoice.invoiceNumber}
                </span>
              </div>
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Linked BOQ</span>
                <span className="workspace-payment-drawer-field-val link">{boqRef}</span>
              </div>
              <div className="workspace-payment-drawer-field">
                <span className="workspace-payment-drawer-field-label">Due Date</span>
                <span className="workspace-payment-drawer-field-val">{date(invoice.dueDate)}</span>
              </div>
            </div>
          </div>

          <div className="workspace-payment-drawer-divider" />

          {/* Payment History / Timeline (Frame 2147225417) */}
          <div>
            <h4 className="workspace-payment-drawer-section-title">Payment Timeline</h4>
            <div className="workspace-payment-timeline">
              <div className="workspace-payment-timeline-item">
                <div className="workspace-payment-timeline-node">
                  <div className="workspace-payment-timeline-dot success">
                    <div className="workspace-payment-timeline-dot-inner" />
                  </div>
                  <div className="workspace-payment-timeline-line" />
                </div>
                <div className="workspace-payment-timeline-content">
                  <span className="workspace-payment-timeline-title">Payment Initiated</span>
                  <span className="workspace-payment-timeline-time">
                    {date(invoice.issueDate)} · 10:00 AM
                  </span>
                </div>
              </div>

              <div className="workspace-payment-timeline-item">
                <div className="workspace-payment-timeline-node">
                  <div className={`workspace-payment-timeline-dot ${invoice.totalPaid > 0 ? "success" : ""}`}>
                    <div className="workspace-payment-timeline-dot-inner" />
                  </div>
                  <div className="workspace-payment-timeline-line" />
                </div>
                <div className="workspace-payment-timeline-content">
                  <span className="workspace-payment-timeline-title">
                    {invoice.totalPaid > 0
                      ? `${words(invoice.paymentMethod || "bank_transfer").toUpperCase()} payment processing`
                      : "Awaiting Client Payment"}
                  </span>
                  <span className="workspace-payment-timeline-time">
                    {invoice.paidAt
                      ? `${date(invoice.paidAt)} · ${formatTime(invoice.paidAt)}`
                      : `Due by ${date(invoice.dueDate)}`}
                  </span>
                </div>
              </div>

              <div className="workspace-payment-timeline-item">
                <div className="workspace-payment-timeline-node">
                  <div className={`workspace-payment-timeline-dot ${isPaid ? "success" : ""}`}>
                    <div className="workspace-payment-timeline-dot-inner" />
                  </div>
                </div>
                <div className="workspace-payment-timeline-content">
                  <span className="workspace-payment-timeline-title">
                    {isPaid
                      ? `Payment linked to Invoice ${invoice.invoiceNumber}`
                      : "Pending full reconciliation"}
                  </span>
                  <span className="workspace-payment-timeline-time">
                    {isPaid
                      ? invoice.paidAt
                        ? date(invoice.paidAt)
                        : "Payment cleared & settled"
                      : `${money(invoice.outstanding)} balance pending`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="workspace-payment-drawer-divider" />

          {/* Payment Receipt */}
          <div>
            <h4 className="workspace-payment-drawer-section-title">Payment Receipt</h4>
            {invoice.receiptUrl ? (
              <a
                href={invoice.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="workspace-payment-receipt-link"
              >
                <Paperclip size={14} /> View / Download Receipt
              </a>
            ) : (
              <span style={{ fontSize: "12px", color: "var(--text-tertiary)", fontFamily: "'Urbanist', sans-serif" }}>
                No receipt document attached to this invoice.
              </span>
            )}
          </div>

          {/* Notes */}
          <div>
            <h4 className="workspace-payment-drawer-section-title">Notes</h4>
            <p className="workspace-payment-notes-box">
              {invoice.notes || "No additional transaction notes recorded."}
            </p>
          </div>

          {/* Actions Footer */}
          <div className="workspace-payment-drawer-footer">
            {invoice.outstanding > 0 && (
              <button
                type="button"
                className="workspace-payment-drawer-btn-primary"
                onClick={onRecordPayment}
              >
                Record Payment
              </button>
            )}
            <button
              type="button"
              className="workspace-payment-drawer-btn-secondary"
              onClick={onClose}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function RecordPaymentModal({
  invoices,
  initialInvoice,
  close,
  load,
}: {
  invoices: Invoice[];
  initialInvoice: Invoice | null;
  close: () => void;
  load: () => void;
}) {
  const [invoiceId, setInvoiceId] = useState(initialInvoice?.id || (invoices[0]?.id || ""));
  const [milestone, setMilestone] = useState(initialInvoice?.milestone || "");
  const [amount, setAmount] = useState(
    initialInvoice
      ? String(initialInvoice.outstanding || initialInvoice.totalAmount)
      : invoices[0]
      ? String(invoices[0].outstanding || invoices[0].totalAmount)
      : ""
  );
  const [method, setMethod] = useState("bank_transfer");
  const [paidDate, setPaidDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [paidTime, setPaidTime] = useState("12:00");
  const [reference, setReference] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptFileName, setReceiptFileName] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInvoiceChange = (id: string) => {
    setInvoiceId(id);
    const selected = invoices.find((x) => x.id === id);
    if (selected) {
      if (selected.milestone) setMilestone(selected.milestone);
      setAmount(String(selected.outstanding || selected.totalAmount));
    }
  };

  const handleReceiptUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    setError("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await apiFetch("/api/v1/projects/upload-image", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to upload receipt");
      setReceiptUrl(data.data.url);
      setReceiptFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload receipt");
    } finally {
      setUploadingReceipt(false);
    }
  };

  const submit = async () => {
    if (!invoiceId || !amount) return setError("Invoice and amount are required.");
    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) return setError("Please enter a valid positive payment amount.");
    setLoading(true);
    setError("");
    try {
      const combinedDateTime = paidDate ? `${paidDate}T${paidTime || "00:00"}:00.000Z` : undefined;
      await recordPayment(invoiceId, {
        amount: numAmount,
        method,
        paidAt: combinedDateTime,
        reference,
        notes,
        receiptUrl: receiptUrl || undefined,
        milestone: milestone || undefined,
      });
      load();
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to record payment");
      setLoading(false);
    }
  };

  return (
    <div className="workspace-record-modal-backdrop" onMouseDown={close}>
      <div
        className="workspace-record-modal-container"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Header (Figma Frame 2147225093) */}
        <div className="workspace-record-modal-header">
          <div className="workspace-record-modal-title-group">
            <h3 className="workspace-record-modal-title">Record Payment</h3>
            <p className="workspace-record-modal-subtitle">
              Add a payment received from the client manually.
            </p>
          </div>
          <button
            type="button"
            className="workspace-record-modal-close"
            onClick={close}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        {/* Inner Card (Figma Frame 2147225027) */}
        <div className="workspace-record-modal-card">
          {error && (
            <div className="workspace-record-error">
              {error}
            </div>
          )}

          <div className="workspace-record-grid">
            {/* Field 1: Payment For (Milestone) */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Payment For (Milestone)
              </label>
              <input
                type="text"
                className="workspace-record-input"
                value={milestone}
                onChange={(e) => setMilestone(e.target.value)}
                placeholder="e.g. Milestone 2 — BOQ Approval"
              />
            </div>

            {/* Field 2: Linked Invoice * */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Linked Invoice <span className="workspace-record-req">*</span>
              </label>
              <select
                className="workspace-record-input"
                value={invoiceId}
                onChange={(e) => handleInvoiceChange(e.target.value)}
              >
                <option value="">Select Invoice</option>
                {invoices.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.invoiceNumber} — {money(x.outstanding)} due ({words(x.status)})
                  </option>
                ))}
              </select>
            </div>

            {/* Field 3: Amount Received (₹) * */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Amount Received (₹) <span className="workspace-record-req">*</span>
              </label>
              <input
                type="number"
                className="workspace-record-input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter payment amount"
                min="1"
                required
              />
            </div>

            {/* Field 4: Payment Method * */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Payment Method <span className="workspace-record-req">*</span>
              </label>
              <select
                className="workspace-record-input"
                value={method}
                onChange={(e) => setMethod(e.target.value)}
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="cheque">Cheque</option>
                <option value="cash">Cash</option>
                <option value="card">Credit / Debit Card</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Field 5: Reference / Cheque / UTR ID */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Reference / Cheque / UTR ID
              </label>
              <input
                type="text"
                className="workspace-record-input"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Enter transaction/reference ID"
              />
            </div>

            {/* Field 6: Payment Date * */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Payment Date <span className="workspace-record-req">*</span>
              </label>
              <input
                type="date"
                className="workspace-record-input"
                value={paidDate}
                onChange={(e) => setPaidDate(e.target.value)}
                required
              />
            </div>

            {/* Field 7: Payment Time */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Payment Time
              </label>
              <input
                type="time"
                className="workspace-record-input"
                value={paidTime}
                onChange={(e) => setPaidTime(e.target.value)}
              />
            </div>

            {/* Field 8: Receipt / Proof of Payment */}
            <div className="workspace-record-field">
              <label className="workspace-record-label">
                Receipt / Proof of Payment
              </label>
              <div className="workspace-record-file-box">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleReceiptUpload}
                  style={{ display: "none" }}
                />
                <button
                  type="button"
                  className="workspace-record-file-btn"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingReceipt}
                >
                  Choose File
                </button>
                <span className="workspace-record-file-name">
                  {uploadingReceipt
                    ? "Uploading…"
                    : receiptFileName
                    ? receiptFileName
                    : "No file chosen"}
                </span>
                {receiptUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptUrl("");
                      setReceiptFileName("");
                    }}
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "var(--danger-solid)",
                      cursor: "pointer",
                      marginLeft: "auto",
                      display: "flex",
                      alignItems: "center",
                    }}
                    title="Remove attachment"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {/* Field 9: Notes / Remarks (Full Width) */}
            <div className="workspace-record-field full-width">
              <label className="workspace-record-label">
                Notes / Remarks
              </label>
              <textarea
                className="workspace-record-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes about this payment..."
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Modal Footer (Frame 2147225069) */}
        <div className="workspace-record-modal-footer">
          <button
            type="button"
            className="workspace-record-btn-cancel"
            onClick={close}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="workspace-record-btn-submit"
            onClick={submit}
            disabled={loading || uploadingReceipt}
          >
            {loading ? "Recording…" : "Record Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}

function RequestClientPaymentModal({
  project,
  invoices,
  close,
  load,
  showToast,
}: {
  project: Project;
  invoices: Invoice[];
  close: () => void;
  load: () => void;
  showToast?: (msg: string) => void;
}) {
  const payableInvoices = invoices.filter((invoice) => (invoice.type || "invoice") === "invoice" && invoice.status !== "void" && invoice.outstanding > 0);
  const [invoiceId, setInvoiceId] = useState(payableInvoices[0]?.id || "");
  const selectedInvoice = payableInvoices.find((invoice) => invoice.id === invoiceId) || payableInvoices[0];
  const [title, setTitle] = useState(selectedInvoice ? `Payment for ${selectedInvoice.invoiceNumber}` : "");
  const [amount, setAmount] = useState(selectedInvoice ? String(selectedInvoice.outstanding) : "");
  const [deadline, setDeadline] = useState(() => {
    const due = new Date();
    due.setDate(due.getDate() + 7);
    return `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`;
  });
  const [availability, setAvailability] = useState<"checking" | "available" | "unavailable">("checking");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [paymentLink, setPaymentLink] = useState("");

  useEffect(() => {
    apiFetch(`/api/v1/projects/${encodeURIComponent(project.id)}/payment-links/availability`, { credentials: "include", cache: "no-store" })
      .then((res) => res.json().then((payload) => ({ res, payload })))
      .then(({ res, payload }) => setAvailability(res.ok && payload.data?.available ? "available" : "unavailable"))
      .catch(() => setAvailability("unavailable"));
  }, [project.id]);

  const handleInvoiceChange = (id: string) => {
    setInvoiceId(id);
    const selected = payableInvoices.find((invoice) => invoice.id === id);
    if (selected) {
      setAmount(String(selected.outstanding));
      setTitle(`Payment for ${selected.invoiceNumber}`);
    }
  };

  const requestPayment = async () => {
    if (!invoiceId || !title.trim() || !amount || !deadline) {
      setError("Complete all payment request fields.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const res = await apiFetch(`/api/v1/projects/${encodeURIComponent(project.id)}/payment-links`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), invoiceId, amount: Number(amount), deadline }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok) throw new Error(payload?.error?.message || "Payment link could not be created.");
      setPaymentLink(String(payload.data?.shortUrl || ""));
      showToast?.("Payment link created and sent to the client by Razorpay.");
      load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Payment link could not be created.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(paymentLink);
      showToast?.("Payment link copied.");
    } catch {
      setError("Could not copy the payment link. Select and copy it manually.");
    }
  };

  const goCreateInvoice = () => location.assign(`/invoices?create=true&projectId=${encodeURIComponent(project.id)}`);

  return (
    <div className="workspace-doc-modal-backdrop" onClick={() => !isSubmitting && close()}>
      <div className="workspace-doc-modal-card workspace-request-payment-modal" role="dialog" aria-modal="true" aria-labelledby="request-payment-title" onClick={(e) => e.stopPropagation()}>
        <div className="workspace-doc-modal-header">
          <div>
            <h3 id="request-payment-title" className="workspace-doc-modal-title">Request Client Payment</h3>
            <p className="workspace-request-payment-subtitle">Create a Razorpay payment link and email it to the client.</p>
          </div>
          <button type="button" className="workspace-doc-modal-close" onClick={close} disabled={isSubmitting} aria-label="Close modal"><X size={18} /></button>
        </div>

        <div className="workspace-request-payment-content">
          {availability === "checking" ? (
            <div className="workspace-request-payment-notice">Checking Razorpay connection…</div>
          ) : availability === "unavailable" ? (
            <div className="workspace-request-payment-notice is-warning" role="alert">
              <span>Your Razorpay is not integrated, so this action cannot be performed.</span>
              <button type="button" onClick={() => location.assign("/integrations")}>Connect Razorpay</button>
            </div>
          ) : null}

          {error && <div className="workspace-doc-modal-error" role="alert">{error}</div>}

          {paymentLink ? (
            <div className="workspace-request-payment-success">
              <strong>Payment link created and emailed to the client.</strong>
              <a href={paymentLink} target="_blank" rel="noreferrer">{paymentLink}</a>
              <button type="button" className="workspace-doc-btn-upload" onClick={copyLink}>Copy Payment Link</button>
            </div>
          ) : payableInvoices.length === 0 ? (
            <div className="workspace-request-payment-empty">
              <p>This project has no invoices with an outstanding balance. Create an invoice, then return here to request payment.</p>
            </div>
          ) : (
            <div className="workspace-request-payment-fields">
              <label className="workspace-doc-modal-label">
                <span>Title <span className="required">*</span></span>
                <input className="workspace-doc-modal-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={180} placeholder="Payment request title" />
              </label>
              <label className="workspace-doc-modal-label">
                <span>Linked Invoice <span className="required">*</span></span>
                <select className="workspace-doc-modal-select" value={invoiceId} onChange={(e) => handleInvoiceChange(e.target.value)}>
                  {payableInvoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} — {money(invoice.outstanding)} outstanding</option>
                  ))}
                </select>
              </label>
              <label className="workspace-doc-modal-label">
                <span>Amount to Pay <span className="required">*</span></span>
                <input className="workspace-doc-modal-input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min="0.01" max={selectedInvoice?.outstanding || undefined} step="0.01" />
                <small>Outstanding invoice balance: {money(selectedInvoice?.outstanding || 0)}</small>
              </label>
              <label className="workspace-doc-modal-label">
                <span>Deadline <span className="required">*</span></span>
                <input className="workspace-doc-modal-input" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </label>
            </div>
          )}
        </div>

        <div className="workspace-doc-modal-actions workspace-request-payment-actions">
          <button type="button" className="workspace-doc-btn-cancel" onClick={close} disabled={isSubmitting}>Cancel</button>
          {paymentLink ? (
            <button type="button" className="workspace-payment-btn-record" onClick={close}>Done</button>
          ) : payableInvoices.length === 0 ? (
            <button type="button" className="workspace-payment-btn-record" onClick={goCreateInvoice}>Create / Add Invoice</button>
          ) : (
            <button type="button" className="workspace-payment-btn-record" onClick={() => void requestPayment()} disabled={isSubmitting || availability !== "available"}>
              {isSubmitting ? "Creating Payment Link…" : "Request Payment"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function parseActivityLogItem(x: any) {
  const author = x.user || x.actor || x.userName || (x.userId ? `User ${String(x.userId).slice(0, 4)}` : "System");
  const isSystem = author.toLowerCase().includes("system");
  const initials = author
    .split(/\s+/)
    .map((p: string) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "SY";

  const rawCat = (x.category || x.type || "ACTIVITY").toUpperCase();
  const category = rawCat === "INVITE" ? "INVITATION" : rawCat;

  let verb = "updated";
  let target = x.title || x.action || "Project";

  if (x.type === "boq") {
    verb = x.status === "approved" ? "approved" : x.status === "ready" ? "finalized" : "updated";
    target = x.title || "BOQ Revision";
  } else if (x.type === "task") {
    verb = x.status === "completed" ? "completed" : "updated";
    target = (x.title || "Task").replace(/^Task:\s*/i, "");
  } else if (x.type === "approval") {
    verb = x.status === "approved" ? "approved" : x.status === "rejected" ? "rejected" : "submitted";
    target = (x.title || "Approval").replace(/^Approval:\s*/i, "");
  } else if (x.type === "invoice") {
    verb = x.status === "paid" ? "recorded payment for" : "issued";
    target = x.title || "Invoice";
  } else if (x.type === "invite") {
    verb = "sent invitation to";
    target = x.description?.replace(/^Invitation sent to\s*/i, "").replace(/\s*\(.*\)$/, "") || "Client";
  } else if (x.type === "project") {
    verb = "initiated";
    target = x.title?.replace(/^Project\s*/i, "") || "Project";
  } else {
    target = x.title || x.name || "Project Update";
  }

  const timeAgo = formatActivityTimeAgo(x.createdAt || x.timestamp);

  return { author, verb, target, timeAgo, category, initials, isSystem };
}

function formatActivityTimeAgo(dateStr: string) {
  if (!dateStr) return "Recently";
  const diff = Date.now() - new Date(dateStr).getTime();
  if (isNaN(diff) || diff < 0) return "Just now";
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min${mins > 1 ? "s" : ""} ago`;
  const hours = Math.floor(mins / 3600000);
  if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function Activity({ pId }: { pId: string }) {
  const [acts, setActs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    apiFetch(`/api/v1/projects/${encodeURIComponent(pId)}/activities`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        setActs(d.data?.items || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [pId]);

  const filteredActs = useMemo(() => {
    if (filter === "all") return acts;
    return acts.filter((a) => (a.category || a.type || "").toLowerCase() === filter.toLowerCase());
  }, [acts, filter]);

  if (loading) return <div className="blank"><InlineLoader label="Loading activity…" /></div>;

  return (
    <section className="tab-panel activity">
      <div className="workspace-activity-container">
        <header className="workspace-activity-header">
          <h4 className="workspace-activity-title">Project Activity Log ({acts.length})</h4>
          <div className="workspace-activity-filters">
            {["all", "boq", "invoice", "task", "approval"].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`workspace-activity-filter-btn ${filter === cat ? "active" : ""}`}
              >
                {cat === "all" ? "All Activity" : cat}
              </button>
            ))}
          </div>
        </header>

        <div className="workspace-activity-card">
          {filteredActs.map((x, i) => {
            const parsed = parseActivityLogItem(x);
            return (
              <div key={x.id || i} style={{ width: "100%" }}>
                <div className="workspace-activity-row">
                  <div className={`workspace-activity-avatar ${parsed.isSystem ? "avatar-system" : "avatar-user"}`}>
                    {parsed.initials}
                  </div>
                  <div className="workspace-activity-info">
                    <div className="workspace-activity-line1">
                      <span className="workspace-activity-author">{parsed.author}</span>
                      <span className="workspace-activity-verb">{parsed.verb}</span>
                      <span className="workspace-activity-target">{parsed.target}</span>
                    </div>
                    <div className="workspace-activity-line2">
                      <span className="workspace-activity-time">{parsed.timeAgo}</span>
                      <span className="workspace-activity-dot">•</span>
                      <span className="workspace-activity-category">{parsed.category}</span>
                    </div>
                  </div>
                </div>
                {i < filteredActs.length - 1 && <hr className="workspace-activity-divider" />}
              </div>
            );
          })}

          {!filteredActs.length && (
            <div className="workspace-activity-empty">No activity recorded for this filter.</div>
          )}
        </div>
      </div>
    </section>
  );
}

function Modal({ title, close, children, className = "" }: { title: string; close: () => void; children: React.ReactNode; className?: string }) {
  return (
    <div className="workspace-modal-bg" onMouseDown={close}>
      <section className={`workspace-modal ${className}`} onMouseDown={(e) => e.stopPropagation()}>
        <header>
          <h3>{title}</h3>
          <button onClick={close} aria-label="Close modal">
            <X />
          </button>
        </header>
        <div className="workspace-form-modal-content">{children}</div>
      </section>
    </div>
  );
}

/* =========================================================================
   Client Invite & Manage Access Modal (Figma Frames 2147225093 / 2147225027 / 2147225569)
   ========================================================================= */
function ClientInviteModal({
  project,
  invitation,
  onClose,
  onReload,
  showToast,
  openEditProject,
  initialMode,
}: {
  project: Project;
  invitation: ClientInvitation | null;
  onClose: () => void;
  onReload: () => void;
  showToast: (msg: string) => void;
  openEditProject?: () => void;
  initialMode?: "invite" | "manage";
}) {
  const [currentInv, setCurrentInv] = useState<ClientInvitation | null>(invitation);
  const isManaging = initialMode === "manage" || (initialMode !== "invite" && !!currentInv && (currentInv.status === "pending" || currentInv.status === "accepted"));
  const [email, setEmail] = useState(currentInv?.email || project.clientEmail || "");
  const [clientName, setClientName] = useState(currentInv?.clientName || project.clientName || "");
  const [message, setMessage] = useState(currentInv?.message || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const projectCodeDisplay = project.projectCode || (project.id ? "PRJ-" + project.id.slice(0, 4).toUpperCase() : "AST-0000001");

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Client email is required before sending an invitation.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}/client-invite`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          clientName: clientName.trim() || project.clientName,
          message: message.trim() || undefined,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error?.message || "Unable to send the invitation. Please try again.");
      }

      showToast(payload.data?.message || "Client invitation sent successfully.");
      onReload();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send client invitation.");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndSendUpdates = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!email.trim()) {
      setError("Client email is required.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}/client-invite`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          clientName: clientName.trim() || project.clientName,
          message: message.trim() || undefined,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          const resendRes = await apiFetch(`/api/v1/projects/${project.id}/client-invite/resend`, {
            method: "POST",
            credentials: "include",
          });
          const resendPayload = await resendRes.json();
          if (!resendRes.ok) {
            throw new Error(resendPayload.error?.message || "Failed to send updates.");
          }
          showToast(resendPayload.data?.message || "Client invitation updated and resent successfully.");
          onReload();
          onClose();
          return;
        }
        throw new Error(payload.error?.message || "Failed to save client access updates.");
      }

      showToast(payload.data?.message || "Client access saved and invitation sent successfully.");
      onReload();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save client access.");
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = async () => {
    if (!confirm("Are you sure you want to revoke client access for this project? The client will no longer be able to access the shared project dashboard.")) {
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}/client-invite`, {
        method: "DELETE",
        credentials: "include",
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error?.message || "Failed to revoke client access.");
      }
      showToast(payload.data?.message || "Client access has been revoked successfully.");
      onReload();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke client access.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="workspace-client-modal-backdrop" onClick={onClose}>
      <div className="workspace-client-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header (Frame 2147225093) */}
        <div className="workspace-client-modal-header">
          <div className="workspace-client-modal-titles">
            <h3 className="workspace-client-modal-title">
              {isManaging ? "Manage Client Access" : "Invite Client"}
            </h3>
            <p className="workspace-client-modal-subtitle">
              {isManaging
                ? "Configure client viewing privileges for this shared project dashboard."
                : "Invite your client to access the shared project dashboard"}
            </p>
          </div>
          <button
            type="button"
            className="workspace-client-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Card (Frame 2147225027) */}
        <div className="workspace-client-inner-card">
          {/* Metadata Banner (Frame 2147225360) */}
          <div className="workspace-client-meta-banner">
            <div className="workspace-client-meta-col">
              <span className="workspace-client-meta-label">ID</span>
              <span className="workspace-client-meta-value">{projectCodeDisplay}</span>
            </div>
            <div className="workspace-client-meta-col">
              <span className="workspace-client-meta-label">PROJECT</span>
              <span className="workspace-client-meta-value">{project.name}</span>
            </div>
          </div>

          {/* If managing an existing invite/access, show status badge */}
          {isManaging && currentInv && (
            <div className={`workspace-client-status-chip ${currentInv.status === "accepted" ? "chip-active" : ""}`}>
              {currentInv.status === "accepted" ? (
                <>
                  <CheckCircle2 size={14} /> Active Client Access
                </>
              ) : (
                <>
                  <Clock size={14} /> Pending Invitation (sent to {currentInv.email})
                </>
              )}
            </div>
          )}

          {error && <div className="workspace-client-error">{error}</div>}

          {/* Section Heading */}
          <h4 className="workspace-client-section-heading">Client Information</h4>

          {/* 2-Column Form Fields (Frame 2147225425) */}
          <div className="workspace-client-form-grid">
            <div className="workspace-client-field">
              <label className="workspace-client-label">
                Client Name <span className="required-star">*</span>
              </label>
              <input
                type="text"
                className="workspace-client-input"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Client Name"
                disabled={loading}
              />
            </div>
            <div className="workspace-client-field">
              <label className="workspace-client-label">
                Client Email <span className="required-star">*</span>
              </label>
              <input
                type="email"
                className="workspace-client-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="client@email.com"
                required
                disabled={loading}
                autoFocus={!project.clientEmail}
              />
            </div>
          </div>

          {/* Full-width Personal Message Field */}
          <div className="workspace-client-field" style={{ width: "100%" }}>
            <label className="workspace-client-label">Personal Message</label>
            <textarea
              className="workspace-client-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Add notes for your client..."
              rows={3}
              disabled={loading}
            />
          </div>
        </div>

        {/* Footer (Frame 2147225069 / Frame 2147225569) */}
        {isManaging ? (
          <div className="workspace-client-modal-footer">
            <button
              type="button"
              className="workspace-client-btn-revoke"
              onClick={handleRevoke}
              disabled={loading}
            >
              <Trash2 size={16} />
              <span>Revoke Access</span>
            </button>
            <div className="workspace-client-footer-actions">
              <button
                type="button"
                className="workspace-client-btn-cancel"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="workspace-client-btn-primary"
                onClick={handleSaveAndSendUpdates}
                disabled={loading || !email.trim()}
              >
                {loading ? "Saving..." : "Save & Send Updates"}
              </button>
            </div>
          </div>
        ) : (
          <div className="workspace-client-modal-footer">
            <button
              type="button"
              className="workspace-client-btn-cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="button"
              className="workspace-client-btn-primary"
              onClick={handleSend}
              disabled={loading || !email.trim()}
            >
              {loading ? "Sending..." : "Send Invitation"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function ManageClientAccessModal(props: {
  project: Project;
  invitation: ClientInvitation | null;
  onClose: () => void;
  onReload: () => void;
  showToast: (msg: string) => void;
  openEditProject?: () => void;
}) {
  return <ClientInviteModal {...props} initialMode="manage" />;
}

/* =========================================================================
   Review Pending Actions Modal
   ========================================================================= */
function ReviewPendingModal({
  projectId,
  projectName,
  onClose,
  onGoToActivities,
}: {
  projectId: string;
  projectName: string;
  onClose: () => void;
  onGoToActivities: () => void;
}) {
  const [approvals, setApprovals] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiFetch(`/api/v1/activities/approvals?pageSize=50&projectId=${projectId}`).then((r) => r.json()).catch(() => null),
      apiFetch(`/api/v1/activities/tasks?pageSize=50&projectId=${projectId}&status=open`).then((r) => r.json()).catch(() => null),
    ])
      .then(([aRes, tRes]) => {
        const allApprovals = aRes?.data?.items || [];
        const pendingApprovals = allApprovals.filter((a: any) => ["draft", "sent", "in_review"].includes(a.status));
        setApprovals(pendingApprovals);

        const allTasks = tRes?.data?.items || [];
        const openTasks = allTasks.filter((t: any) => ["not_started", "in_progress", "blocked"].includes(t.status));
        setTasks(openTasks);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [projectId]);

  const totalCount = approvals.length + tasks.length;

  return (
    <Modal title="Review Pending Actions" close={onClose} className="workspace-form-modal workspace-review-modal">
      <p style={{ margin: "4px 0 12px", fontSize: "12px", color: "var(--text-tertiary)" }}>
        Pending actions and deliverables for <strong>{projectName}</strong>
      </p>

      {loading ? (
        <div style={{ padding: "30px", textAlign: "center", color: "var(--text-tertiary)", fontSize: "12px" }}>
          <InlineLoader label="Loading pending actions…" />
        </div>
      ) : totalCount === 0 ? (
        <div style={{ padding: "32px 16px", textAlign: "center" }}>
          <CheckCircle2 size={36} color="var(--success-solid)" style={{ margin: "0 auto 10px" }} />
          <h4 style={{ margin: "0 0 4px", fontSize: "14px", color: "var(--text-strong)" }}>All caught up!</h4>
          <p style={{ margin: 0, fontSize: "12px", color: "var(--text-tertiary)" }}>
            There are no pending approvals or open tasks for this project.
          </p>
        </div>
      ) : (
        <div style={{ maxHeight: "360px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
          {approvals.length > 0 && (
            <div>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-tertiary)", textTransform: "uppercase", marginBottom: "6px" }}>
                Pending Approvals ({approvals.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {approvals.map((a) => (
                  <div
                    key={a.id}
                    style={{
                      padding: "10px",
                      background: "var(--surface-1)",
                      border: "1px solid var(--border-default)",
                      borderRadius: "6px",
                      fontSize: "12px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <strong style={{ display: "block", color: "var(--text-strong)" }}>{a.name}</strong>
                      <span style={{ fontSize: "11px", color: "var(--text-tertiary)" }}>
                        Approver: {a.approverName || "Assigned"} {a.dueDate ? `· Due ${date(a.dueDate)}` : ""}
                      </span>
                    </div>
                    <span className="tag" style={{ background: "var(--x-bg-fef3c7)", color: "var(--warning-fg)", fontSize: "10px" }}>
                      {words(a.status)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tasks.length > 0 && (
            <div>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-tertiary)", textTransform: "uppercase", marginBottom: "6px" }}>
                Open Tasks ({tasks.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {tasks.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      padding: "10px",
                      background: "var(--surface-1)",
                      border: "1px solid var(--border-default)",
                      borderRadius: "6px",
                      fontSize: "12px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <strong style={{ display: "block", color: "var(--text-strong)" }}>{t.title || t.name}</strong>
                      <span style={{ fontSize: "11px", color: "var(--text-tertiary)" }}>
                        Priority: {t.priority || "Medium"} {t.dueDate ? `· Due ${date(t.dueDate)}` : ""}
                      </span>
                    </div>
                    <span className="tag" style={{ fontSize: "10px" }}>
                      {words(t.status)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <footer>
        <button type="button" onClick={onGoToActivities}>
          View in Activity Log
        </button>
        <button type="button" className="primary" onClick={onClose}>
          Close
        </button>
      </footer>
    </Modal>
  );
}

/* =========================================================================
   Edit Project Modal
   ========================================================================= */
function EditProjectModal({
  project,
  onClose,
  onSaved,
  showToast,
}: {
  project: Project;
  onClose: () => void;
  onSaved: () => void;
  showToast: (msg: string) => void;
}) {
  const meta = project.metadata || {};
  const [activeSection, setActiveSection] = useState<"general" | "location" | "client" | "timeline" | "commercial" | "team">("general");

  const [form, setForm] = useState({
    name: project.name || "",
    clientName: project.clientName || "",
    clientContact: project.clientContact || "",
    clientEmail: project.clientEmail || "",
    projectType: project.projectType || "Commercial",
    status: project.status || "planning",
    location: project.location || "",
    description: project.description || "",
    areaSqft: project.areaSqft ? String(project.areaSqft) : "",
    tags: visibleTags(project.tags).join(", "),
    projectValue: project.projectValue ? String(project.projectValue) : "",
    approvedBudget: project.approvedBudget ? String(project.approvedBudget) : "",
    startDate: project.startDate ? project.startDate.split("T")[0] : "",
    targetCompletionDate: project.targetCompletionDate ? project.targetCompletionDate.split("T")[0] : "",
    // Metadata fields for 6 cards
    propertyName: project.propertyName || meta.propertyName || project.name || "",
    address: project.address || meta.address || project.location || "",
    city: project.city || meta.city || "",
    state: project.state || meta.state || "",
    country: project.country || meta.country || "India",
    postalCode: project.postalCode || meta.postalCode || "",
    siteAccessNotes: project.siteAccessNotes || meta.siteAccessNotes || "",
    organization: project.organization || meta.organization || "",
    billingContact: project.billingContact || meta.billingContact || project.clientName || "",
    communicationPreference: project.communicationPreference || meta.communicationPreference || "Email",
    actualStartDate: project.actualStartDate ? project.actualStartDate.split("T")[0] : (meta.actualStartDate ? meta.actualStartDate.split("T")[0] : ""),
    currentPhase: project.currentPhase || meta.currentPhase || "Planning",
    priority: project.priority || meta.priority || "Medium",
    currency: project.currency || meta.currency || "INR (₹)",
    taxConfiguration: project.taxConfiguration || meta.taxConfiguration || "GST 18%",
    targetMargin: project.targetMargin ? String(project.targetMargin) : (meta.targetMargin ? String(meta.targetMargin) : "20"),
    paymentTerms: project.paymentTerms || meta.paymentTerms || "Net 30",
    contractReference: project.contractReference || meta.contractReference || "",
    projectManager: project.projectManager || meta.projectManager || "",
    leadDesigner: project.leadDesigner || meta.leadDesigner || "",
    estimator: project.estimator || meta.estimator || "",
    procurementOwner: project.procurementOwner || meta.procurementOwner || "",
    financeOwner: project.financeOwner || meta.financeOwner || "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (key: string, val: string) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.clientName.trim()) {
      setError("Project Name and Client Name are required.");
      return;
    }

    setSaving(true);
    setError("");

    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      clientName: form.clientName.trim(),
      clientContact: form.clientContact.trim() || null,
      clientEmail: form.clientEmail.trim() || null,
      projectType: form.projectType,
      status: form.status,
      location: form.location.trim() || null,
      description: form.description.trim() || null,
      areaSqft: form.areaSqft ? Number(form.areaSqft) : null,
      // Keep the hidden stage:* markers so editing tags never resets the workflow stage.
      tags: [
        ...Array.from(new Set(form.tags.split(",").map((t) => t.trim().slice(0, 40)).filter((t) => t && !t.startsWith("stage:")))).slice(0, 19),
        ...(project.tags ?? []).filter((t) => typeof t === "string" && t.startsWith("stage:")),
      ],
      projectValue: form.projectValue ? Number(form.projectValue) : null,
      approvedBudget: form.approvedBudget ? Number(form.approvedBudget) : null,
      startDate: form.startDate || null,
      targetCompletionDate: form.targetCompletionDate || null,
      metadata: {
        propertyName: form.propertyName.trim() || form.name.trim(),
        address: form.address.trim() || form.location.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        country: form.country.trim(),
        postalCode: form.postalCode.trim(),
        siteAccessNotes: form.siteAccessNotes.trim(),
        organization: form.organization.trim(),
        billingContact: form.billingContact.trim(),
        communicationPreference: form.communicationPreference,
        actualStartDate: form.actualStartDate || null,
        currentPhase: form.currentPhase,
        priority: form.priority,
        currency: form.currency,
        taxConfiguration: form.taxConfiguration,
        targetMargin: form.targetMargin ? Number(form.targetMargin) : null,
        paymentTerms: form.paymentTerms,
        contractReference: form.contractReference.trim(),
        projectManager: form.projectManager.trim(),
        leadDesigner: form.leadDesigner.trim(),
        estimator: form.estimator.trim(),
        procurementOwner: form.procurementOwner.trim(),
        financeOwner: form.financeOwner.trim(),
      },
    };

    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error?.message || "Failed to update project.");
      }

      showToast("Project details updated successfully.");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update project.");
    } finally {
      setSaving(false);
    }
  };

  const sections = [
    { key: "general", label: "General" },
    { key: "location", label: "Location" },
    { key: "client", label: "Client" },
    { key: "timeline", label: "Timeline" },
    { key: "commercial", label: "Commercial" },
    { key: "team", label: "Team" },
  ] as const;

  return (
    <div className="workspace-modal-bg" onMouseDown={onClose}>
      <section
        className="workspace-modal"
        style={{ width: "min(650px, calc(100vw - 32px))", padding: "20px" }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header style={{ borderBottom: "1px solid var(--border-default)", paddingBottom: "12px", marginBottom: "14px" }}>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>Edit Project Details</h3>
            <p style={{ margin: "4px 0 0", color: "var(--text-tertiary)", fontSize: "12px" }}>
              Update project attributes, commercial settings, schedule, and assigned owners.
            </p>
          </div>
          <button onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </header>

        {/* Section Navigation Tabs */}
        <div style={{ display: "flex", gap: "6px", background: "var(--surface-3)", padding: "3px", borderRadius: "6px", marginBottom: "14px", overflowX: "auto" }}>
          {sections.map((sec) => (
            <button
              key={sec.key}
              type="button"
              onClick={() => setActiveSection(sec.key)}
              style={{
                border: 0,
                background: activeSection === sec.key ? "var(--surface-1)" : "transparent",
                color: activeSection === sec.key ? "var(--link)" : "var(--text-tertiary)",
                fontSize: "11px",
                fontWeight: 650,
                padding: "6px 12px",
                borderRadius: "4px",
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
            >
              {sec.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ padding: "8px 12px", background: "var(--danger-bg)", color: "var(--danger-solid)", borderRadius: "6px", fontSize: "12px", marginBottom: "12px" }}>
              {error}
            </div>
          )}

          <div style={{ maxHeight: "380px", overflowY: "auto", paddingRight: "4px" }}>
            {activeSection === "general" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label className="modal-label" style={{ gridColumn: "span 2", marginTop: 0 }}>
                  Project Name *
                  <input type="text" value={form.name} onChange={(e) => update("name", e.target.value)} required />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Project Type *
                  <select
                    value={form.projectType}
                    onChange={(e) => update("projectType", e.target.value)}
                    style={{ width: "100%", marginTop: "6px", padding: "10px", border: "1px solid var(--x-border-dbe4ef)", borderRadius: "6px", background: "var(--surface-1)" }}
                  >
                    <option value="Residential">Residential</option>
                    <option value="Commercial">Commercial</option>
                    <option value="Hospitality">Hospitality</option>
                    <option value="Retail">Retail</option>
                    <option value="Office">Office</option>
                  </select>
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Status *
                  <select
                    value={form.status}
                    onChange={(e) => update("status", e.target.value)}
                    style={{ width: "100%", marginTop: "6px", padding: "10px", border: "1px solid var(--x-border-dbe4ef)", borderRadius: "6px", background: "var(--surface-1)" }}
                  >
                    <option value="planning">Planning</option>
                    <option value="active">Active</option>
                    <option value="in_progress">In Progress</option>
                    <option value="on_hold">On Hold</option>
                    <option value="completed">Completed</option>
                  </select>
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Area (sqft)
                  <input type="number" value={form.areaSqft} onChange={(e) => update("areaSqft", e.target.value)} placeholder="e.g. 2400" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Tags
                  <input value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder="e.g. Luxury, Turnkey" maxLength={400} />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Approved Budget (₹)
                  <input type="number" value={form.approvedBudget} onChange={(e) => update("approvedBudget", e.target.value)} placeholder="e.g. 5000000" />
                </label>
                <label className="modal-label" style={{ gridColumn: "span 2", marginTop: 0 }}>
                  Description
                  <textarea
                    value={form.description}
                    onChange={(e) => update("description", e.target.value)}
                    rows={2}
                    style={{ width: "100%", marginTop: "6px", padding: "10px", border: "1px solid var(--x-border-dbe4ef)", borderRadius: "6px", font: "inherit", fontSize: "12px", outline: "none" }}
                  />
                </label>
              </div>
            )}

            {activeSection === "location" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label className="modal-label" style={{ gridColumn: "span 2", marginTop: 0 }}>
                  Property / Building Name
                  <input type="text" value={form.propertyName} onChange={(e) => update("propertyName", e.target.value)} placeholder="e.g. Tower B, Emerald Heights" />
                </label>
                <label className="modal-label" style={{ gridColumn: "span 2", marginTop: 0 }}>
                  Address / Location
                  <input type="text" value={form.address} onChange={(e) => { update("address", e.target.value); update("location", e.target.value); }} placeholder="e.g. 402, High Street" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  City
                  <input type="text" value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="e.g. Mumbai" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  State
                  <input type="text" value={form.state} onChange={(e) => update("state", e.target.value)} placeholder="e.g. Maharashtra" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Country
                  <input type="text" value={form.country} onChange={(e) => update("country", e.target.value)} placeholder="India" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Postal / PIN Code
                  <input type="text" value={form.postalCode} onChange={(e) => update("postalCode", e.target.value)} placeholder="e.g. 400001" />
                </label>
                <label className="modal-label" style={{ gridColumn: "span 2", marginTop: 0 }}>
                  Site Access Notes
                  <textarea
                    value={form.siteAccessNotes}
                    onChange={(e) => update("siteAccessNotes", e.target.value)}
                    rows={2}
                    placeholder="e.g. Service elevator available 9am to 6pm, guard check required at gate."
                    style={{ width: "100%", marginTop: "6px", padding: "10px", border: "1px solid var(--x-border-dbe4ef)", borderRadius: "6px", font: "inherit", fontSize: "12px", outline: "none" }}
                  />
                </label>
              </div>
            )}

            {activeSection === "client" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Client Name *
                  <input type="text" value={form.clientName} onChange={(e) => update("clientName", e.target.value)} required />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Organization / Company
                  <input type="text" value={form.organization} onChange={(e) => update("organization", e.target.value)} placeholder="e.g. Acme Corp" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Phone Contact
                  <input type="text" value={form.clientContact} onChange={(e) => update("clientContact", e.target.value)} placeholder="+91 98765 43210" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Client Email
                  <input type="email" value={form.clientEmail} onChange={(e) => update("clientEmail", e.target.value)} placeholder="client@example.com" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Billing Contact
                  <input type="text" value={form.billingContact} onChange={(e) => update("billingContact", e.target.value)} placeholder="Name of accounts contact" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Communication Preference
                  <select
                    value={form.communicationPreference}
                    onChange={(e) => update("communicationPreference", e.target.value)}
                    style={{ width: "100%", marginTop: "6px", padding: "10px", border: "1px solid var(--x-border-dbe4ef)", borderRadius: "6px", background: "var(--surface-1)" }}
                  >
                    <option value="Email">Email</option>
                    <option value="Phone">Phone</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="In-person">In-person</option>
                  </select>
                </label>
              </div>
            )}

            {activeSection === "timeline" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Planned Start Date
                  <input type="date" value={form.startDate} onChange={(e) => update("startDate", e.target.value)} />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Actual Start Date
                  <input type="date" value={form.actualStartDate} onChange={(e) => update("actualStartDate", e.target.value)} />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Target Completion Date
                  <input type="date" value={form.targetCompletionDate} onChange={(e) => update("targetCompletionDate", e.target.value)} />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Current Phase
                  <input type="text" value={form.currentPhase} onChange={(e) => update("currentPhase", e.target.value)} placeholder="e.g. Design & Approvals" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Priority
                  <select
                    value={form.priority}
                    onChange={(e) => update("priority", e.target.value)}
                    style={{ width: "100%", marginTop: "6px", padding: "10px", border: "1px solid var(--x-border-dbe4ef)", borderRadius: "6px", background: "var(--surface-1)" }}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </label>
              </div>
            )}

            {activeSection === "commercial" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Project Value (₹)
                  <input type="number" value={form.projectValue} onChange={(e) => update("projectValue", e.target.value)} placeholder="e.g. 6500000" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Approved Budget (₹)
                  <input type="number" value={form.approvedBudget} onChange={(e) => update("approvedBudget", e.target.value)} placeholder="e.g. 5000000" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Currency
                  <input type="text" value={form.currency} onChange={(e) => update("currency", e.target.value)} placeholder="INR (₹)" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Tax Configuration
                  <input type="text" value={form.taxConfiguration} onChange={(e) => update("taxConfiguration", e.target.value)} placeholder="GST 18%" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Target Margin (%)
                  <input type="number" value={form.targetMargin} onChange={(e) => update("targetMargin", e.target.value)} placeholder="20" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Payment Terms
                  <input type="text" value={form.paymentTerms} onChange={(e) => update("paymentTerms", e.target.value)} placeholder="Net 30 / Milestone based" />
                </label>
                <label className="modal-label" style={{ gridColumn: "span 2", marginTop: 0 }}>
                  Contract Reference
                  <input type="text" value={form.contractReference} onChange={(e) => update("contractReference", e.target.value)} placeholder="e.g. CTR-2026-901" />
                </label>
              </div>
            )}

            {activeSection === "team" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Project Manager
                  <input type="text" value={form.projectManager} onChange={(e) => update("projectManager", e.target.value)} placeholder="e.g. Rajesh Kumar" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Lead Designer
                  <input type="text" value={form.leadDesigner} onChange={(e) => update("leadDesigner", e.target.value)} placeholder="e.g. Ananya Sharma" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Estimator
                  <input type="text" value={form.estimator} onChange={(e) => update("estimator", e.target.value)} placeholder="e.g. Sunil Verma" />
                </label>
                <label className="modal-label" style={{ marginTop: 0 }}>
                  Procurement Owner
                  <input type="text" value={form.procurementOwner} onChange={(e) => update("procurementOwner", e.target.value)} placeholder="e.g. Vikas Patel" />
                </label>
                <label className="modal-label" style={{ gridColumn: "span 2", marginTop: 0 }}>
                  Finance / Billing Owner
                  <input type="text" value={form.financeOwner} onChange={(e) => update("financeOwner", e.target.value)} placeholder="e.g. Neha Gupta" />
                </label>
              </div>
            )}
          </div>

          <footer style={{ marginTop: "16px", paddingTop: "12px", borderTop: "1px solid var(--border-default)" }}>
            <button type="button" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={saving}>
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

/* =========================================================================
   Project More Actions Menu
   ========================================================================= */
function ProjectMoreMenu({
  project,
  onClose,
  onReload,
  showToast,
}: {
  project: Project;
  onClose: () => void;
  onReload: () => void;
  showToast: (msg: string) => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener("click", handleOutside);
    return () => window.removeEventListener("click", handleOutside);
  }, [onClose]);

  const handleDuplicate = async () => {
    onClose();
    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}/duplicate`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to duplicate project.");
      showToast("Project duplicated successfully.");
      onReload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to duplicate project.");
    }
  };

  const handleExport = () => {
    onClose();
    window.open(`/api/v1/projects/export?id=${project.id}`, "_blank");
  };

  const handleToggleHold = async () => {
    onClose();
    const nextStatus = project.status === "on_hold" ? "active" : "on_hold";
    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}/status`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to update project status.");
      showToast(nextStatus === "on_hold" ? "Project put on hold." : "Project resumed.");
      onReload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update project status.");
    }
  };

  const handleMarkCompleted = async () => {
    onClose();
    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}/status`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "completed" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to mark completed.");
      showToast("Project marked as completed.");
      onReload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to mark completed.");
    }
  };

  const handleArchive = async () => {
    if (!confirm(`Are you sure you want to archive "${project.name}"?`)) return;
    onClose();
    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}/archive`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to archive project.");
      showToast("Project archived.");
      setTimeout(() => location.assign("/projects"), 800);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to archive project.");
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${project.name}"? This action cannot be undone.`)) return;
    onClose();
    try {
      const res = await apiFetch(`/api/v1/projects/${project.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || "Failed to delete project.");
      showToast("Project deleted.");
      setTimeout(() => location.assign("/projects"), 800);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete project.");
    }
  };

  return (
    <div
      ref={menuRef}
      style={{
        position: "absolute",
        top: "calc(100% + 6px)",
        right: 0,
        background: "var(--surface-1)",
        border: "1px solid var(--x-border-dce4ef)",
        borderRadius: "8px",
        boxShadow: "0 10px 25px color-mix(in srgb, var(--x-bg-1c2f4d) 12%, transparent)",
        zIndex: 100,
        minWidth: "190px",
        padding: "6px 0",
        display: "flex",
        flexDirection: "column",
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={handleDuplicate}
        style={{
          border: 0,
          background: "transparent",
          padding: "9px 14px",
          textAlign: "left",
          fontSize: "12px",
          color: "var(--text-strong)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <Copy size={14} color="var(--text-tertiary)" /> Duplicate Project
      </button>

      <button
        onClick={handleExport}
        style={{
          border: 0,
          background: "transparent",
          padding: "9px 14px",
          textAlign: "left",
          fontSize: "12px",
          color: "var(--text-strong)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <Download size={14} color="var(--text-tertiary)" /> Export Project
      </button>

      <button
        onClick={handleToggleHold}
        style={{
          border: 0,
          background: "transparent",
          padding: "9px 14px",
          textAlign: "left",
          fontSize: "12px",
          color: "var(--text-strong)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        {project.status === "on_hold" ? (
          <>
            <PlayCircle size={14} color="var(--success-solid)" /> Resume Project
          </>
        ) : (
          <>
            <PauseCircle size={14} color="var(--warning-solid)" /> Put On Hold
          </>
        )}
      </button>

      <button
        onClick={handleMarkCompleted}
        style={{
          border: 0,
          background: "transparent",
          padding: "9px 14px",
          textAlign: "left",
          fontSize: "12px",
          color: "var(--text-strong)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <Check size={14} color="var(--success-solid)" /> Mark Completed
      </button>

      <div style={{ height: "1px", background: "var(--surface-3)", margin: "4px 0" }} />

      <button
        onClick={handleArchive}
        style={{
          border: 0,
          background: "transparent",
          padding: "9px 14px",
          textAlign: "left",
          fontSize: "12px",
          color: "var(--text-tertiary)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <Archive size={14} color="var(--text-tertiary)" /> Archive Project
      </button>

      <button
        onClick={handleDelete}
        style={{
          border: 0,
          background: "transparent",
          padding: "9px 14px",
          textAlign: "left",
          fontSize: "12px",
          color: "var(--danger-solid)",
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "8px",
        }}
      >
        <Trash2 size={14} color="var(--danger-solid)" /> Delete Project
      </button>
    </div>
  );
}
