"use client";

import {
    Plus,
    Search,
    ChevronDown,
    ChevronRight,
    Edit3,
    Trash2,
    MoreHorizontal,
    MoreVertical,
    X,
    Check,
    AlertCircle,
    Calendar,
    Clock,
    Flag,
    MessageSquare,
    ArrowLeft,
    Download,
    Upload,
    Filter,
    Grid2X2,
    LayoutList,
    Columns3,
    Loader2,
    FolderKanban,
    Eye,
    TrendingUp,
    TrendingDown,
    ChevronLeft,
    ChevronUp,
    ChevronsUpDown,
    CheckSquare,
    CheckCircle,
    AlertTriangle,
    Paperclip,
} from "lucide-react";
import BoqEmptyIllustration from "@/components/boqs/BoqEmptyIllustration";
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
    getActivitySummary,
    listActivityStages,
    createActivityStage,
    updateActivityStage,
    deleteActivityStage,
    listActivityTasks,
    createActivityTask,
    getActivityTask,
    updateActivityTask,
    deleteActivityTask,
    listActivityTaskComments,
    createActivityTaskComment,
    listActivityApprovals,
    createActivityApproval,
    getActivityApproval,
    updateActivityApproval,
    decideActivityApproval,
    listActivityApprovalComments,
    createActivityApprovalComment,
} from "@/lib/api/auth";
import { resolveProjectCanonicalStage } from "@/lib/domain/project-stages";
import { apiRequest, getApiErrorMessage } from "@/lib/api/client";
import { getWorkspaceUsers } from "@/lib/api/auth";
import DashboardRail from "@/components/DashboardRail";
import DashboardHeader from "@/components/DashboardHeader";
import BulkActionBar from "@/components/ui/BulkActionBar";
import "./activities-redesign.css";
import { toast } from "@/components/ui/Toast";
import TableEmptyState from "@/components/shared/TableEmptyState";
import ActionMenu from "@/components/ui/ActionMenu";
import { approvalTrends } from "@/lib/activities/approvalTrends";
import StageList from "@/components/activities/StageList";
import type { ClientApprover } from "@/lib/activities/approvers";

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

type ActivityStage = {
    id: string;
    name: string;
    color: string | null;
    sortOrder: number;
    terminalType: "completed" | "lost" | null;
    createdAt: string;
    updatedAt: string;
};

type ActivityTask = {
    id: string;
    projectId: string;
    stageId: string;
    name: string;
    description: string | null;
    assignedTo: string | null;
    ownerId: string | null;
    dueDate: string | null;
    priority: "low" | "medium" | "high" | "critical";
    status: "not_started" | "in_progress" | "blocked" | "completed" | "cancelled";
    attachments: Record<string, unknown>[];
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    project?: { projectCode: string | null; name: string };
    stage?: { name: string; color: string | null };
};

type ActivityApproval = {
    id: string;
    projectId: string;
    stageId: string;
    name: string;
    description: string | null;
    approverId: string | null;
    approverName: string | null;
    approverRole?: string | null;
    dueDate: string;
    status: "draft" | "sent" | "in_review" | "approved" | "changes_required" | "rejected" | "cancelled";
    requestedAt: string | null;
    decidedAt: string | null;
    attachments: Record<string, unknown>[];
    requestedBy: string;
    requesterName?: string | null;
    customDueSubtext?: string | null;
    createdAt: string;
    updatedAt: string;
    project?: { projectCode: string | null; name: string };
    stage?: { name: string; color: string | null };
};

type ActivityComment = {
    id: string;
    entityType: "task" | "approval";
    entityId: string;
    body: string;
    attachments: Record<string, unknown>[];
    authorId: string;
    createdAt: string;
};

type ActivitySummary = {
    stages: number;
    tasks: {
        total: number;
        overdue: number;
        inProgress: number;
        completed: number;
    };
    approvals: {
        total: number;
        overdue: number;
        inReview: number;
        approved: number;
    };
};

type StageForm = { name: string; color: string; terminalType: "completed" | "lost" | "" };
type TaskForm = {
    name: string;
    projectId: string;
    stageId: string;
    description: string;
    ownerId: string;
    dueDate: string;
    priority: "low" | "medium" | "high" | "critical";
    status: "not_started" | "in_progress" | "blocked" | "completed" | "cancelled";
};
type ApprovalForm = {
    name: string;
    projectId: string;
    stageId: string;
    description: string;
    approverId: string;
    approverName: string;
    dueDate: string;
    status: "draft" | "sent" | "in_review";
};

type TeamMember = {
    id: string;
    name: string;
    role?: string;
};

type ProjectItem = {
    id: string;
    projectCode: string | null;
    name: string;
    clientName: string;
    projectType?: string;
    status: string;
    projectValue?: number | null;
    approvedBudget?: number | null;
    startDate?: string | null;
    targetCompletionDate?: string | null;
    assignedDesignerId?: string | null;
    tags?: string[];
    designerName?: string;
    currentStageId?: string | null;
    workflowStage?: string;
    stage?: string;
    stageId?: string;
    metadata?: Record<string, unknown>;
};

const blankStage: StageForm = { name: "", color: "#2563eb", terminalType: "" };
const blankTask: TaskForm = { name: "", projectId: "", stageId: "", description: "", ownerId: "", dueDate: "", priority: "medium", status: "not_started" };
const blankApproval: ApprovalForm = { name: "", projectId: "", stageId: "", description: "", approverId: "", approverName: "", dueDate: "", status: "draft" };

const today = () => new Date().toISOString().slice(0, 10);
const money = (n?: number | null) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
const formatCardDate = (x?: string | null) => {
    if (!x) return "—";
    try {
        const d = new Date(x.includes("T") ? x : `${x}T00:00:00`);
        return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" }).format(d);
    } catch {
        return "—";
    }
};
const getInitials = (name?: string | null) => {
    if (!name) return "—";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export default function ActivitiesPage() {
    const router = useRouter();
    const [stages, setStages] = useState<ActivityStage[]>([]);
    const [loadingStages, setLoadingStages] = useState(true);
    const [stageQuery, setStageQuery] = useState("");
    const [stageFilter, setStageFilter] = useState("all");
    const [stageMenu, setStageMenu] = useState<string | null>(null);
    const [createStage, setCreateStage] = useState(false);
    const [editStage, setEditStage] = useState<ActivityStage | null>(null);
    const [stageForm, setStageForm] = useState<StageForm>(blankStage);
    const [stageError, setStageError] = useState("");
    const [isSubmittingStage, setIsSubmittingStage] = useState(false);

    const [projects, setProjects] = useState<ProjectItem[]>([]);
    const [loadingProjects, setLoadingProjects] = useState(true);
    const [draggedProjectId, setDraggedProjectId] = useState<string | null>(null);
    const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);
    const movingProjectIds = useRef(new Set<string>());

    const [tasks, setTasks] = useState<ActivityTask[]>([]);
    const [loadingTasks, setLoadingTasks] = useState(true);
    const [taskQuery, setTaskQuery] = useState("");
    const [taskFilter, setTaskFilter] = useState("all");
    const [taskPriorityFilter, setTaskPriorityFilter] = useState("all");
    const [taskProjectFilter, setTaskProjectFilter] = useState("all");
    const [taskStageFilter, setTaskStageFilter] = useState("all");
    const [taskAssigneeFilter, setTaskAssigneeFilter] = useState("all");
    const [taskSortField, setTaskSortField] = useState<string>("updatedAt");
    const [taskSortDirection, setTaskSortDirection] = useState<"asc" | "desc">("desc");
    const [taskFilterOpen, setTaskFilterOpen] = useState(false);
    const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
    const [taskPage, setTaskPage] = useState(1);
    const [taskPageSize, setTaskPageSize] = useState(10);
    const [taskMenu, setTaskMenu] = useState<string | null>(null);
    const [createTask, setCreateTask] = useState(false);
    const [taskDetail, setTaskDetail] = useState<ActivityTask | null>(null);
    const [taskForm, setTaskForm] = useState<TaskForm>(blankTask);
    const [isSubmittingTask, setIsSubmittingTask] = useState(false);
    const [taskProjects, setTaskProjects] = useState<Array<{ id: string; name: string; projectCode: string | null }>>([]);
    const [taskStages, setTaskStages] = useState<ActivityStage[]>([]);
    const [taskError, setTaskError] = useState("");
    const [taskComments, setTaskComments] = useState<ActivityComment[]>([]);
    const [taskCommentText, setTaskCommentText] = useState("");
    const [sendingTaskComment, setSendingTaskComment] = useState(false);

    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
    /** Names of everyone in the workspace by ID, for display only */
    const [memberNames, setMemberNames] = useState<Record<string, string>>({});
    const [taskAttachments, setTaskAttachments] = useState<Array<{ name: string; size: number; type: string }>>([]);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [approvals, setApprovals] = useState<ActivityApproval[]>([]);
    const [loadingApprovals, setLoadingApprovals] = useState(true);
    const [approvalQuery, setApprovalQuery] = useState("");
    const [approvalFilter, setApprovalFilter] = useState("all");
    const [approvalProjectFilter, setApprovalProjectFilter] = useState("all");
    const [approvalStageFilter, setApprovalStageFilter] = useState("all");
    const [approvalSortField, setApprovalSortField] = useState<"name" | "project" | "dueDate" | "status" | "requestedAt">("name");
    const [approvalSortDirection, setApprovalSortDirection] = useState<"asc" | "desc">("asc");
    const [approvalFilterOpen, setApprovalFilterOpen] = useState(false);
    const [approvalPage, setApprovalPage] = useState(1);
    const [approvalPageSize, setApprovalPageSize] = useState(10);
    const [approvalMenu, setApprovalMenu] = useState<string | null>(null);
    const [createApproval, setCreateApproval] = useState(false);
    const [approvalDetail, setApprovalDetail] = useState<ActivityApproval | null>(null);
    const [approvalForm, setApprovalForm] = useState<ApprovalForm>(blankApproval);
    const [approvalProjects, setApprovalProjects] = useState<Array<{ id: string; name: string; projectCode: string | null }>>([]);
    const [approvalStages, setApprovalStages] = useState<ActivityStage[]>([]);
    const [approvalError, setApprovalError] = useState("");
    const [isSubmittingApproval, setIsSubmittingApproval] = useState(false);
    const [approvalComments, setApprovalComments] = useState<ActivityComment[]>([]);
    const [approvalCommentText, setApprovalCommentText] = useState("");
    const [sendingApprovalComment, setSendingApprovalComment] = useState(false);
    const [approvalAttachments, setApprovalAttachments] = useState<Array<{ name: string; size: number; type: string }>>([]);
    const [isApprovalDragging, setIsApprovalDragging] = useState(false);
    const approvalFileInputRef = useRef<HTMLInputElement>(null);

    const [feedbackAttachment, setFeedbackAttachment] = useState<{ name: string; size: number; type: string; url?: string } | null>(null);
    const feedbackFileInputRef = useRef<HTMLInputElement>(null);

    const handleFeedbackFileSelect = (files: FileList | null) => {
        if (!files || files.length === 0) return;
        const f = files[0];
        setFeedbackAttachment({
            name: f.name,
            size: f.size,
            type: f.type || "application/octet-stream",
        });
    };

    const removeFeedbackAttachment = () => {
        setFeedbackAttachment(null);
        if (feedbackFileInputRef.current) {
            feedbackFileInputRef.current.value = "";
        }
    };

    // Figma #67: clients can be approvers too
    const [clientApprovers, setClientApprovers] = useState<ClientApprover[]>([]);
    useEffect(() => {
        apiRequest<{ items?: ClientApprover[] }>("/api/v1/activities/approvers")
            .then(res => setClientApprovers(res?.items || []))
            .catch(() => undefined);
    }, []);

    const approvalChanges = useMemo(() => approvalTrends(approvals), [approvals]);
    const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

    const approverOptions = useMemo(() => {
        return teamMembers.map(m => ({ id: m.id, name: m.name, role: m.role || "Team" }));
    }, [teamMembers]);

    // The chosen project's clients come first
    const approverGroups = useMemo(() => {
        const asOption = (c: ClientApprover) => ({ id: c.userId || "", name: c.name, role: "Client" });
        const onProject = (c: ClientApprover) => c.projectIds.includes(approvalForm.projectId);
        return [
            { label: "Clients on this project", options: clientApprovers.filter(onProject).map(asOption) },
            { label: "Other clients", options: clientApprovers.filter(c => !onProject(c)).map(asOption) },
            { label: "Team", options: approverOptions },
        ].filter(group => group.options.length > 0);
    }, [clientApprovers, approverOptions, approvalForm.projectId]);

    const handleApprovalFileSelect = (files: FileList | null) => {
        if (!files || files.length === 0) return;
        const newFiles = Array.from(files).map(f => ({
            name: f.name,
            size: f.size,
            type: f.type,
        }));
        setApprovalAttachments(prev => [...prev, ...newFiles]);
    };

    const handleApprovalDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsApprovalDragging(true);
    };

    const handleApprovalDragLeave = () => {
        setIsApprovalDragging(false);
    };

    const handleApprovalDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsApprovalDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleApprovalFileSelect(e.dataTransfer.files);
        }
    };

    const removeApprovalAttachment = (index: number) => {
        setApprovalAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const [activeTab, setActiveTab] = useState<"stages" | "tasks" | "approvals">("stages");
    const [headerSearch, setHeaderSearch] = useState("");

    useEffect(() => {
        if (typeof window !== "undefined") {
            const sp = new URLSearchParams(window.location.search);
            const tab = sp.get("tab");
            if (tab === "tasks") setActiveTab("tasks");
            if (tab === "approvals") setActiveTab("approvals");
            if (sp.get("create") === "true" || sp.get("new") === "true") {
                if (tab === "tasks") setCreateTask(true);
                else if (tab === "approvals") setCreateApproval(true);
            }
        }
    }, []);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (taskDetail && !createTask) {
                    setTaskDetail(null);
                    return;
                }
                if (approvalDetail && !createApproval) {
                    setApprovalDetail(null);
                    return;
                }
                if ((createStage || editStage) && !isSubmittingStage) {
                    setCreateStage(false);
                    setEditStage(null);
                    setStageForm(blankStage);
                    setStageError("");
                    return;
                }
                if (createTask) {
                    setCreateTask(false);
                    setTaskDetail(null);
                    setTaskForm(blankTask);
                    setTaskAttachments([]);
                    setTaskError("");
                    return;
                }
                if (createApproval && !isSubmittingApproval) {
                    setCreateApproval(false);
                    setApprovalDetail(null);
                    setApprovalForm(blankApproval);
                    setApprovalAttachments([]);
                    setApprovalError("");
                    return;
                }
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [taskDetail, approvalDetail, createStage, editStage, isSubmittingStage, isSubmittingApproval, createTask, createApproval]);

    const [filterOpen, setFilterOpen] = useState(false);
    const [filterOnlyOverdue, setFilterOnlyOverdue] = useState(false);
    const [filterOnlyPendingApproval, setFilterOnlyPendingApproval] = useState(false);

    const [cardMenu, setCardMenu] = useState<string | null>(null);
    const [userInitials, setUserInitials] = useState("BO");
    const [userAvatar, setUserAvatar] = useState<string | null>(null);

    const loadStages = useCallback(async () => {
        setLoadingStages(true);
        try {
            const data = await listActivityStages();
            if (data.items && data.items.length > 0) {
                setStages(data.items);
            } else setStages([]);
        } catch {
            setStages([]);
            toast.error("Could not load activity stages");
        } finally {
            setLoadingStages(false);
        }
    }, []);

    const loadProjects = useCallback(async () => {
        setLoadingProjects(true);
        try {
            const payload = await apiRequest<{ items?: any[] }>("/api/v1/projects?pageSize=100&sortBy=updatedAt&sortOrder=desc");
            if (payload?.items && payload.items.length > 0) {
                const mapped: ProjectItem[] = payload.items.map((p: any) => ({
                    id: p.id,
                    projectCode: p.projectCode || null,
                    name: p.name,
                    clientName: p.clientName || "Client",
                    projectType: p.projectType,
                    status: p.status,
                    projectValue: p.projectValue,
                    approvedBudget: p.approvedBudget,
                    startDate: p.startDate,
                    targetCompletionDate: p.targetCompletionDate,
                    assignedDesignerId: p.assignedDesignerId,
                    tags: p.tags || [],
                    designerName: undefined,
                    currentStageId: p.currentStageId || p.current_stage_id || p.stageId || null,
                    stageId: p.currentStageId || p.stageId || p.current_stage_id || null,
                    workflowStage: p.workflowStage || p.metadata?.workflowStage || p.metadata?.stage,
                    stage: p.stage || p.metadata?.stage,
                    metadata: p.metadata,
                }));
                setProjects(mapped);
                setTaskProjects(mapped.map(p => ({ id: p.id, name: p.name, projectCode: p.projectCode })));
                setApprovalProjects(mapped.map(p => ({ id: p.id, name: p.name, projectCode: p.projectCode })));
            } else {
                setProjects([]);
                setTaskProjects([]);
                setApprovalProjects([]);
            }
        } catch {
            setProjects([]);
            setTaskProjects([]);
            setApprovalProjects([]);
        } finally {
            setLoadingProjects(false);
        }
    }, []);

    const mapTask = useCallback((t: any): ActivityTask => ({
        id: t.id,
        projectId: t.projectId || t.project_id || "",
        stageId: t.stageId || t.stage_id || "",
        name: t.name || "",
        description: t.description || null,
        assignedTo: t.assignedTo || t.assigned_to || null,
        ownerId: t.ownerId || t.owner_id || null,
        dueDate: t.dueDate || t.due_date || null,
        priority: t.priority || "medium",
        status: t.status || "not_started",
        attachments: t.attachments || [],
        createdBy: t.createdBy || t.created_by || "",
        createdAt: t.createdAt || t.created_at || "",
        updatedAt: t.updatedAt || t.updated_at || "",
        project: t.project || (t.projects ? { name: t.projects.name, projectCode: t.projects.project_code || t.projects.projectCode } : undefined),
        stage: t.stage || (t.activity_stages ? { name: t.activity_stages.name, color: t.activity_stages.color } : undefined),
    }), []);

    const mapApproval = useCallback((a: any): ActivityApproval => ({
        id: a.id,
        projectId: a.projectId || a.project_id || "",
        stageId: a.stageId || a.stage_id || "",
        name: a.name || "",
        description: a.description || null,
        approverId: a.approverId || a.approver_id || null,
        approverName: a.approverName || a.approver_name || null,
        approverRole: a.approverRole || a.approver_role || null,
        dueDate: a.dueDate || a.due_date || "",
        status: a.status || "draft",
        attachments: a.attachments || [],
        requestedBy: a.requestedBy || a.requested_by || "",
        requesterName: a.requesterName || a.requester_name || null,
        customDueSubtext: a.customDueSubtext || a.custom_due_subtext || null,
        requestedAt: a.requestedAt || a.requested_at || "",
        decidedAt: a.decidedAt || a.decided_at || null,
        createdAt: a.createdAt || a.created_at || "",
        updatedAt: a.updatedAt || a.updated_at || "",
        project: a.project || (a.projects ? { name: a.projects.name, projectCode: a.projects.project_code || a.projects.projectCode } : undefined),
        stage: a.stage || (a.activity_stages ? { name: a.activity_stages.name, color: a.activity_stages.color } : undefined),
    }), []);

    const loadTasks = useCallback(async () => {
        setLoadingTasks(true);
        try {
            const data = await listActivityTasks({ pageSize: 100 });
            const serverItems = (data.items || []).map(mapTask);
            setTasks(serverItems);
        } catch {
            toast.error("Could not load tasks");
        } finally {
            setLoadingTasks(false);
        }
    }, [mapTask]);

    const loadApprovals = useCallback(async () => {
        setLoadingApprovals(true);
        try {
            const data = await listActivityApprovals({ pageSize: 100 });
            const serverItems = (data.items || []).map(mapApproval);
            setApprovals(serverItems);
        } catch {
            toast.error("Could not load approvals");
        } finally {
            setLoadingApprovals(false);
        }
    }, [mapApproval]);

    const loadStagesForForms = useCallback(async () => {
        try {
            const data = await listActivityStages();
            const items = data.items || [];
            setTaskStages(items);
            setApprovalStages(items);
        } catch {
            setTaskStages([]);
            setApprovalStages([]);
            toast.error("Could not load activity stages");
        }
    }, []);

    const loadUserProfile = useCallback(async () => {
        try {
            const me = await apiRequest<{ id?: string; displayName?: string; email?: string; avatarUrl?: string }>("/api/v1/users/me");
            if (me) {
                const name = me.displayName || me.email || "BO";
                const parts = name.trim().split(/\s+/);
                const initials = parts.length > 1 ? (parts[0][0] + parts[1][0]).toUpperCase() : name.slice(0, 2).toUpperCase();
                setUserInitials(initials);
                if (me.avatarUrl) setUserAvatar(me.avatarUrl);
                if (me.id) {
                    const currentUserId = me.id;
                    const displayLabel = `${me.displayName || me.email} (You)`;
                    setTeamMembers(prev => {
                        const exists = prev.some(m => m.id === currentUserId);
                        if (exists) return prev;
                        return [{ id: currentUserId, name: displayLabel }, ...prev];
                    });
                }
            }
        } catch { }
    }, []);

    const loadMemberNames = useCallback(async () => {
        try {
            const { items } = await getWorkspaceUsers();
            const names: Record<string, string> = {};
            for (const user of items || []) {
                const name = user.displayName || user.email;
                if (!name) continue;
                names[user.id] = name;
                names[user.userId] = name;
            }
            setMemberNames(names);
        } catch { }
    }, []);

    useEffect(() => {
        loadStages();
        loadProjects();
        loadTasks();
        loadApprovals();
        loadStagesForForms();
        loadUserProfile();
        loadMemberNames();
    }, [loadStages, loadProjects, loadTasks, loadApprovals, loadStagesForForms, loadUserProfile, loadMemberNames]);

    useEffect(() => {
        const handleProjectsUpdated = () => {
            loadProjects();
        };
        const handleStagesUpdated = () => {
            loadStages();
            loadStagesForForms();
        };
        window.addEventListener("boq:projects-updated", handleProjectsUpdated);
        window.addEventListener("boq:stages-updated", handleStagesUpdated);
        const handleStorage = (e: StorageEvent) => {
            if (e.key === "boq:projects-updated") loadProjects();
            if (e.key === "boq:stages-updated") {
                loadStages();
                loadStagesForForms();
            }
        };
        window.addEventListener("storage", handleStorage);
        return () => {
            window.removeEventListener("boq:projects-updated", handleProjectsUpdated);
            window.removeEventListener("boq:stages-updated", handleStagesUpdated);
            window.removeEventListener("storage", handleStorage);
        };
    }, [loadProjects, loadStages, loadStagesForForms]);

    useEffect(() => {
        const close = () => {
            setStageMenu(null);
            setTaskMenu(null);
            setApprovalMenu(null);
            setCardMenu(null);
            setFilterOpen(false);
            setTaskFilterOpen(false);
            setApprovalFilterOpen(false);
        };
        document.addEventListener("click", close);
        return () => document.removeEventListener("click", close);
    }, []);

    const filteredStages = useMemo(() => {
        return stages.filter(s => {
            if (stageQuery && !s.name.toLowerCase().includes(stageQuery.trim().toLowerCase())) {
                return false;
            }
            if (stageFilter === "active") {
                return !s.terminalType;
            }
            if (stageFilter === "completed") {
                return s.terminalType === "completed";
            }
            if (stageFilter === "lost") {
                return s.terminalType === "lost";
            }
            return true;
        });
    }, [stages, stageQuery, stageFilter]);

    const isOverdue = (dueDate: string | null | undefined, status: string, type: "task" | "approval") => {
        if (!dueDate) return false;
        const todayStr = new Date().toISOString().slice(0, 10);
        if (type === "task") return dueDate < todayStr && !["completed", "cancelled"].includes(status);
        return dueDate < todayStr && !["approved", "rejected", "cancelled", "changes_required"].includes(status);
    };

    const formatTableDate = (x?: string | null) => {
        if (!x) return "—";
        try {
            const d = new Date(x.includes("T") ? x : `${x}T00:00:00`);
            const day = d.getDate().toString().padStart(2, "0");
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];
            const month = months[d.getMonth()] || "Sept";
            const year = d.getFullYear();
            return `${day} ${month} ${year}`;
        } catch {
            return x;
        }
    };

    const formatDateTime = (x?: string | null) => {
        if (!x) return "05 Aug 2026, 10:30 AM";
        try {
            const d = new Date(x.includes("T") ? x : `${x}T00:00:00`);
            const day = d.getDate().toString().padStart(2, "0");
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"];
            const month = months[d.getMonth()] || "Aug";
            const year = d.getFullYear();
            let hours = d.getHours();
            const minutes = d.getMinutes().toString().padStart(2, "0");
            const ampm = hours >= 12 ? "PM" : "AM";
            hours = hours % 12;
            hours = hours ? hours : 12;
            const formattedHours = hours.toString().padStart(2, "0");
            return `${day} ${month} ${year}, ${formattedHours}:${minutes} ${ampm}`;
        } catch {
            return x;
        }
    };

    const formatTimeOnly = (x?: string | null) => {
        if (!x) return "04:15 PM";
        try {
            const d = new Date(x.includes("T") ? x : `${x}T00:00:00`);
            let hours = d.getHours();
            const minutes = d.getMinutes().toString().padStart(2, "0");
            const ampm = hours >= 12 ? "PM" : "AM";
            hours = hours % 12;
            hours = hours ? hours : 12;
            const formattedHours = hours.toString().padStart(2, "0");
            return `${formattedHours}:${minutes} ${ampm}`;
        } catch {
            return "04:15 PM";
        }
    };

    const handleDownloadAttachment = (file: { name: string; url?: string }) => {
        try {
            if (file.url) {
                const a = document.createElement("a");
                a.href = file.url;
                a.download = file.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            } else {
                const blob = new Blob([`Attachment: ${file.name}\nDownloaded from BOQ SaaS Activities`], { type: "application/pdf" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = file.name;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }
            toast.info(`Downloading "${file.name}"...`);
        } catch {
            toast.error(`Could not download "${file.name}"`);
        }
    };

    const DownloadSvg = () => (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M2.25 14.25H15.75V15.75H2.25V14.25ZM9.75 9.8787L14.3033 5.32538L15.364 6.38604L9 12.75L2.63604 6.38604L3.6967 5.32538L8.25 9.8787V1.5H9.75V9.8787Z" fill="var(--x-text-1c1b1f)"/>
        </svg>
    );

    const getStagePillStyle = (stageName?: string) => {
        const lower = (stageName || "").toLowerCase();
        if (lower.includes("design")) {
            return { background: "color-mix(in srgb, var(--info-solid) 12%, transparent)", color: "var(--link)" };
        }
        if (lower.includes("execution") || lower.includes("build")) {
            return { background: "color-mix(in srgb, var(--x-text-9016a3) 12%, transparent)", color: "var(--x-text-9016a3)" };
        }
        if (lower.includes("initiat") || lower.includes("plan")) {
            return { background: "color-mix(in srgb, var(--success-solid) 12%, transparent)", color: "var(--success-solid)" };
        }
        if (lower.includes("estimat") || lower.includes("budget")) {
            return { background: "color-mix(in srgb, var(--x-text-fab000) 12%, transparent)", color: "var(--warning-solid)" };
        }
        if (lower.includes("approv") || lower.includes("review")) {
            return { background: "color-mix(in srgb, var(--x-text-ea580c) 12%, transparent)", color: "var(--x-text-ea580c)" };
        }
        return { background: "color-mix(in srgb, var(--info-solid) 12%, transparent)", color: "var(--link)" };
    };

    const getProjectName = (projectId?: string | null): string => {
        if (!projectId) return "—";
        const proj = projects.find(p => p.id === projectId);
        return proj?.name || "—";
    };

    const getProjectCode = (projectId?: string | null): string => {
        if (!projectId) return "—";
        const proj = projects.find(p => p.id === projectId);
        return proj?.projectCode || "—";
    };

    const getStageName = (stageId?: string | null): string => {
        if (!stageId) return "Design";
        const stage = stages.find(s => s.id === stageId);
        return stage ? stage.name : "Design";
    };

    // Figma #55: always a person's name, never their ID
    const getAssigneeName = useCallback((task: ActivityTask): string => {
        const person = task.assignedTo || task.ownerId;
        if (!person) return "Unassigned";
        const found = teamMembers.find(m => m.id === person || m.name.toLowerCase() === person.toLowerCase());
        if (found) return found.name;
        return memberNames[person] || (UUID_PATTERN.test(person) ? "Unassigned" : person);
    }, [teamMembers, memberNames]);

    // The real name, or "Unknown": never a stand-in person
    const getRequesterName = (approval: ActivityApproval): string =>
        approval.requesterName
        || teamMembers.find(m => m.id === approval.requestedBy)?.name.replace(" (You)", "")
        || memberNames[approval.requestedBy]
        || "Unknown";

    const getAssigneeInitials = (name?: string | null): string => {
        if (!name || name === "-" || name === "—" || name === "Unassigned" || name === "Unknown") return "—";
        const parts = name.trim().split(/\s+/);
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    };

    const getDueSubtext = (task: ActivityTask & { customDueSubtext?: string }) => {
        if (task.status === "completed") {
            return { text: "Completed", className: "completed" };
        }
        if (task.customDueSubtext) {
            const isOv = task.customDueSubtext.toLowerCase().includes("overdue");
            return { text: task.customDueSubtext, className: isOv ? "overdue" : "soon" };
        }
        if (!task.dueDate) {
            return { text: "—", className: "soon" };
        }
        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);
        const dueDate = new Date(task.dueDate.includes("T") ? task.dueDate : `${task.dueDate}T00:00:00`);
        dueDate.setHours(0, 0, 0, 0);

        const diffDays = Math.round((dueDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
            const abs = Math.abs(diffDays);
            return { text: `${abs} Day${abs > 1 ? "s" : ""} Overdue`, className: "overdue" };
        } else if (diffDays === 0) {
            return { text: "Due today", className: "overdue" };
        } else {
            return { text: `Due in ${diffDays} day${diffDays > 1 ? "s" : ""}`, className: "soon" };
        }
    };

    const kpiStats = useMemo(() => {
        const total = tasks.length;
        const overdue = tasks.filter(t => isOverdue(t.dueDate, t.status, "task")).length;
        const inProgress = tasks.filter(t => t.status === "in_progress").length;
        const completed = tasks.filter(t => t.status === "completed").length;

        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        const yesterdayStr = yesterdayDate.toISOString().slice(0, 10);
        const addedYesterday = tasks.filter(t => t.createdAt && t.createdAt.slice(0, 10) === yesterdayStr).length;

        return { total, overdue, inProgress, completed, addedYesterday };
    }, [tasks]);

    const taskAssigneeOptions = useMemo(() => {
        const map = new Map<string, string>();
        tasks.forEach(t => {
            const name = getAssigneeName(t);
            const id = t.assignedTo || t.ownerId;
            if (id && name && name !== "Unassigned") {
                map.set(id, name);
            }
        });
        return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
    }, [tasks, getAssigneeName]);

    const hasActiveTaskFilters = taskFilter !== "all" || taskPriorityFilter !== "all" || taskProjectFilter !== "all" || taskStageFilter !== "all" || taskAssigneeFilter !== "all";

    const resetTaskFilters = useCallback(() => {
        setTaskFilter("all");
        setTaskPriorityFilter("all");
        setTaskProjectFilter("all");
        setTaskStageFilter("all");
        setTaskAssigneeFilter("all");
        setTaskQuery("");
        setTaskPage(1);
    }, []);

    const filteredTasks = useMemo(() => {
        return tasks.filter(t => {
            if (taskQuery.trim()) {
                const q = taskQuery.toLowerCase();
                const nameMatch = t.name.toLowerCase().includes(q);
                const descMatch = (t.description || "").toLowerCase().includes(q);
                const projName = (t.project?.name || getProjectName(t.projectId)).toLowerCase();
                const projCode = (t.project?.projectCode || getProjectCode(t.projectId)).toLowerCase();
                const projMatch = projName.includes(q) || projCode.includes(q);
                const stageMatch = (t.stage?.name || getStageName(t.stageId)).toLowerCase().includes(q);
                const assigneeName = getAssigneeName(t).toLowerCase();
                const assigneeMatch = assigneeName.includes(q);
                if (!nameMatch && !descMatch && !projMatch && !stageMatch && !assigneeMatch) return false;
            }
            if (taskFilter !== "all" && t.status !== taskFilter) return false;
            if (taskPriorityFilter !== "all" && t.priority !== taskPriorityFilter) return false;
            if (taskProjectFilter !== "all" && t.projectId !== taskProjectFilter) return false;
            if (taskStageFilter !== "all" && t.stageId !== taskStageFilter) return false;
            if (taskAssigneeFilter !== "all") {
                if (taskAssigneeFilter === "unassigned") {
                    if (t.assignedTo || t.ownerId) return false;
                } else {
                    if (t.assignedTo !== taskAssigneeFilter && t.ownerId !== taskAssigneeFilter) return false;
                }
            }
            return true;
        });
    }, [tasks, taskQuery, taskFilter, taskPriorityFilter, taskProjectFilter, taskStageFilter, taskAssigneeFilter, getAssigneeName, getProjectName, getProjectCode, getStageName]);

    const sortedTasks = useMemo(() => {
        if (!taskSortField) return filteredTasks;
        return [...filteredTasks].sort((a, b) => {
            let valA: string | number = "";
            let valB: string | number = "";
            switch (taskSortField) {
                case "name":
                    valA = a.name.toLowerCase();
                    valB = b.name.toLowerCase();
                    break;
                case "project":
                    valA = (a.project?.name || getProjectName(a.projectId)).toLowerCase();
                    valB = (b.project?.name || getProjectName(b.projectId)).toLowerCase();
                    break;
                case "stage":
                    valA = (a.stage?.name || getStageName(a.stageId)).toLowerCase();
                    valB = (b.stage?.name || getStageName(b.stageId)).toLowerCase();
                    break;
                case "assignee":
                    valA = getAssigneeName(a).toLowerCase();
                    valB = getAssigneeName(b).toLowerCase();
                    break;
                case "dueDate":
                    valA = a.dueDate || "9999-99-99";
                    valB = b.dueDate || "9999-99-99";
                    break;
                case "priority": {
                    const pWeights: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };
                    valA = pWeights[a.priority] || 0;
                    valB = pWeights[b.priority] || 0;
                    break;
                }
                case "status":
                    valA = a.status;
                    valB = b.status;
                    break;
                case "updatedAt":
                    valA = a.updatedAt || a.createdAt || "";
                    valB = b.updatedAt || b.createdAt || "";
                    break;
            }
            if (valA < valB) return taskSortDirection === "asc" ? -1 : 1;
            if (valA > valB) return taskSortDirection === "asc" ? 1 : -1;
            return 0;
        });
    }, [filteredTasks, taskSortField, taskSortDirection, getAssigneeName, getProjectName, getStageName]);

    const totalTaskPages = Math.max(1, Math.ceil(sortedTasks.length / taskPageSize));
    const paginatedTasks = useMemo(() => {
        const start = (taskPage - 1) * taskPageSize;
        return sortedTasks.slice(start, start + taskPageSize);
    }, [sortedTasks, taskPage, taskPageSize]);

    const handleSort = (field: string) => {
        if (taskSortField === field) {
            setTaskSortDirection(prev => prev === "asc" ? "desc" : "asc");
        } else {
            setTaskSortField(field);
            setTaskSortDirection("asc");
        }
        setTaskPage(1);
    };

    const toggleSelectAll = useCallback(() => {
        const pageIds = paginatedTasks.map(t => t.id);
        const allSelected = pageIds.length > 0 && pageIds.every(id => selectedTaskIds.includes(id));
        if (allSelected) {
            setSelectedTaskIds(prev => prev.filter(id => !pageIds.includes(id)));
        } else {
            setSelectedTaskIds(prev => Array.from(new Set([...prev, ...pageIds])));
        }
    }, [paginatedTasks, selectedTaskIds]);

    const toggleSelectTask = useCallback((id: string) => {
        setSelectedTaskIds(prev =>
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
        );
    }, []);

    const getApprovalDueSubtext = (approval: ActivityApproval) => {
        if (approval.status === "approved") {
            const dateStr = approval.decidedAt || approval.updatedAt;
            return {
                text: dateStr ? `Approved on ${formatTableDate(dateStr)}` : "Approved",
                className: "approved",
                isOverdue: false
            };
        }
        if (approval.status === "rejected") {
            const dateStr = approval.decidedAt || approval.updatedAt;
            return {
                text: dateStr ? `Rejected on ${formatTableDate(dateStr)}` : "Rejected",
                className: "rejected",
                isOverdue: false
            };
        }
        if (approval.customDueSubtext) {
            const isOv = approval.customDueSubtext.toLowerCase().includes("overdue");
            return { text: approval.customDueSubtext, className: isOv ? "overdue" : "soon", isOverdue: isOv };
        }
        if (!approval.dueDate) {
            return { text: "—", className: "soon", isOverdue: false };
        }
        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);
        const dueDate = new Date(approval.dueDate.includes("T") ? approval.dueDate : `${approval.dueDate}T00:00:00`);
        dueDate.setHours(0, 0, 0, 0);

        const diffDays = Math.round((dueDate.getTime() - todayDate.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) {
            const abs = Math.abs(diffDays);
            return { text: `${abs} day${abs > 1 ? "s" : ""} overdue`, className: "overdue", isOverdue: true };
        } else if (diffDays === 0) {
            return { text: "Due today", className: "overdue", isOverdue: true };
        } else {
            return { text: `in ${diffDays} day${diffDays > 1 ? "s" : ""}`, className: "soon", isOverdue: false };
        }
    };

    const hasActiveApprovalFilters = approvalFilter !== "all" || approvalProjectFilter !== "all" || approvalStageFilter !== "all" || Boolean(approvalQuery.trim());
    const resetApprovalFilters = () => {
        setApprovalFilter("all");
        setApprovalProjectFilter("all");
        setApprovalStageFilter("all");
        setApprovalQuery("");
        setApprovalPage(1);
    };

    const toggleApprovalSort = (field: "name" | "project" | "dueDate" | "status" | "requestedAt") => {
        if (approvalSortField === field) {
            setApprovalSortDirection(prev => (prev === "asc" ? "desc" : "asc"));
        } else {
            setApprovalSortField(field);
            setApprovalSortDirection("asc");
        }
    };

    const approvalKpiStats = useMemo(() => {
        const total = approvals.length;
        const overdue = approvals.filter(a => {
            if ((a as any).customDueSubtext?.toLowerCase().includes("overdue")) return true;
            return isOverdue(a.dueDate, a.status, "approval");
        }).length;
        const inReview = approvals.filter(a => a.status === "in_review").length;
        const approved = approvals.filter(a => a.status === "approved").length;
        return { total, overdue, inReview, approved };
    }, [approvals]);

    const filteredApprovals = useMemo(() => approvals.filter(a => {
        if (approvalQuery.trim()) {
            const q = approvalQuery.toLowerCase();
            const nameMatch = a.name.toLowerCase().includes(q);
            const projName = (a.project?.name || getProjectName(a.projectId)).toLowerCase();
            const projCode = (a.project?.projectCode || getProjectCode(a.projectId)).toLowerCase();
            const approverMatch = (a.approverName || "").toLowerCase().includes(q);
            const reqMatch = (a.requesterName || "").toLowerCase().includes(q);
            const stageName = (a.stage?.name || getStageName(a.stageId)).toLowerCase();
            if (!nameMatch && !projName.includes(q) && !projCode.includes(q) && !approverMatch && !reqMatch && !stageName.includes(q)) return false;
        }
        if (approvalFilter !== "all" && a.status !== approvalFilter) return false;
        if (approvalProjectFilter !== "all" && a.projectId !== approvalProjectFilter) return false;
        if (approvalStageFilter !== "all" && a.stageId !== approvalStageFilter) return false;
        return true;
    }), [approvals, approvalQuery, approvalFilter, approvalProjectFilter, approvalStageFilter, projects, stages]);

    const sortedApprovals = useMemo(() => {
        const list = [...filteredApprovals];
        list.sort((a, b) => {
            let cmp = 0;
            if (approvalSortField === "name") {
                cmp = a.name.localeCompare(b.name);
            } else if (approvalSortField === "project") {
                const pA = a.project?.name || getProjectName(a.projectId);
                const pB = b.project?.name || getProjectName(b.projectId);
                cmp = pA.localeCompare(pB);
            } else if (approvalSortField === "dueDate") {
                const dA = a.dueDate ? new Date(a.dueDate).getTime() : 0;
                const dB = b.dueDate ? new Date(b.dueDate).getTime() : 0;
                cmp = dA - dB;
            } else if (approvalSortField === "status") {
                cmp = a.status.localeCompare(b.status);
            } else if (approvalSortField === "requestedAt") {
                const rA = a.requestedAt || a.createdAt ? new Date(a.requestedAt || a.createdAt).getTime() : 0;
                const rB = b.requestedAt || b.createdAt ? new Date(b.requestedAt || b.createdAt).getTime() : 0;
                cmp = rA - rB;
            }
            return approvalSortDirection === "asc" ? cmp : -cmp;
        });
        return list;
    }, [filteredApprovals, approvalSortField, approvalSortDirection, projects]);

    const totalApprovalPages = Math.max(1, Math.ceil(sortedApprovals.length / approvalPageSize));
    const paginatedApprovals = useMemo(() => {
        const start = (approvalPage - 1) * approvalPageSize;
        return sortedApprovals.slice(start, start + approvalPageSize);
    }, [sortedApprovals, approvalPage, approvalPageSize]);

    const getProjectStageId = useCallback((p: ProjectItem, allStages: ActivityStage[]): string => {
        if (!allStages || allStages.length === 0) return "";
        const canonical = resolveProjectCanonicalStage(p as any, allStages);
        if (canonical) return canonical.id;

        // 1. Explicit stage tag (e.g. stage:<uuid> or stage:<name>)
        const stageTag = p.tags?.find(t => t.startsWith("stage:"));
        if (stageTag) {
            const val = stageTag.slice(6).trim();
            const matchById = allStages.find(s => s.id === val);
            if (matchById) return matchById.id;
            const matchByName = allStages.find(s => s.name.toLowerCase() === val.toLowerCase());
            if (matchByName) return matchByName.id;
        }

        // 2. Explicit stageId, workflowStage, or metadata
        const wf = p.currentStageId || p.stageId || p.workflowStage || (p.metadata?.stageId as string) || (p.metadata?.workflowStage as string) || (p.metadata?.stage as string) || (p as any).stage;
        if (wf) {
            const matchById = allStages.find(s => s.id === wf);
            if (matchById) return matchById.id;
            const matchByName = allStages.find(s => s.name.toLowerCase() === wf.toLowerCase());
            if (matchByName) return matchByName.id;
        }

        // 3. Fallback: check tasks in stage
        const tMatch = tasks.find(t => t.projectId === p.id && allStages.some(s => s.id === t.stageId));
        if (tMatch) return tMatch.stageId;

        // 4. Fallback: check approvals in stage
        const aMatch = approvals.find(a => a.projectId === p.id && allStages.some(s => s.id === a.stageId));
        if (aMatch) return aMatch.stageId;

        // 5. Fallback based on project status
        const status = (p.status || "").toLowerCase();
        if (status === "planning" || status === "draft") {
            const initStage = allStages.find(s => s.name.toLowerCase().includes("initiat") || s.name.toLowerCase().includes("requirement"));
            if (initStage) return initStage.id;
        } else if (status === "in_progress" || status === "active") {
            const designStage = allStages.find(s => s.name.toLowerCase().includes("design"));
            if (designStage) return designStage.id;
        } else if (status === "review" || status === "on_hold") {
            const reviewStage = allStages.find(s => s.name.toLowerCase().includes("approv") || s.name.toLowerCase().includes("estimat") || s.name.toLowerCase().includes("negotiat"));
            if (reviewStage) return reviewStage.id;
        }

        return allStages[0]?.id || "";
    }, [tasks, approvals]);

    const getProjectsForStage = useCallback((stage: ActivityStage): ProjectItem[] => {
        return projects.filter(p => {
            const belongs = getProjectStageId(p, stages) === stage.id;
            if (!belongs) return false;

            if (filterOnlyOverdue) {
                const overdueCount = tasks.filter(t => t.projectId === p.id && t.stageId === stage.id && isOverdue(t.dueDate, t.status, "task")).length;
                if (overdueCount === 0) return false;
            }

            if (filterOnlyPendingApproval) {
                const pendingCount = approvals.filter(a => a.projectId === p.id && a.stageId === stage.id && ["draft", "sent", "in_review"].includes(a.status)).length;
                if (pendingCount === 0) return false;
            }

            return true;
        });
    }, [projects, stages, getProjectStageId, tasks, approvals, filterOnlyOverdue, filterOnlyPendingApproval]);

    const moveProjectToStage = async (project: ProjectItem, targetStage: ActivityStage) => {
        const currentStageId = getProjectStageId(project, stages);
        if (currentStageId === targetStage.id) return; // Dropped on same stage, no-op
        if (movingProjectIds.current.has(project.id)) return;
        movingProjectIds.current.add(project.id);

        const previousProjects = [...projects];
        const cleanTags = (project.tags || []).filter(t => !t.startsWith("stage:"));
        const newTags = [...cleanTags, `stage:${targetStage.id}`];

        // Optimistic UI update
        setProjects(prev => prev.map(p => {
            if (p.id === project.id) {
                return {
                    ...p,
                    tags: newTags,
                    stageId: targetStage.id,
                    workflowStage: targetStage.id,
                    stage: targetStage.name,
                };
            }
            return p;
        }));

        try {
            const updatedProject = await apiRequest<Partial<ProjectItem>>(`/api/v1/projects/${project.id}/workflow`, {
                method: "PATCH",
                body: JSON.stringify({
                    stageId: targetStage.id,
                }),
            });
            if (updatedProject) {
                setProjects(prev => prev.map(p => (p.id === project.id ? { ...p, ...updatedProject } : p)));
            }

            try {
                if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("boq:projects-updated", { detail: { projectId: project.id, stageId: targetStage.id, stageName: targetStage.name } }));
                    localStorage.setItem("boq:projects-updated", JSON.stringify({ projectId: project.id, stageId: targetStage.id, time: Date.now() }));
                }
            } catch {}

            toast.success(`Moved "${project.name}" to ${targetStage.name}`);
        } catch {
            // Rollback on failure
            setProjects(previousProjects);
            toast.error("Failed to move project. Reverting changes.");
        } finally {
            movingProjectIds.current.delete(project.id);
        }
    };

    const handleStageSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setStageError("");
        const trimmedName = stageForm.name.trim();
        if (!trimmedName) {
            setStageError("Stage name is required.");
            return;
        }

        // Check duplicate name within workspace (case-insensitive)
        const isDuplicate = stages.some(
            s => s.name.trim().toLowerCase() === trimmedName.toLowerCase() && s.id !== editStage?.id
        );
        if (isDuplicate) {
            setStageError("A stage with this name already exists.");
            return;
        }

        setIsSubmittingStage(true);
        try {
            if (editStage) {
                await updateActivityStage(editStage.id, {
                    name: trimmedName,
                    color: stageForm.color || null
                });
            } else {
                await createActivityStage({
                    name: trimmedName,
                    color: stageForm.color || null
                });
            }
            setCreateStage(false);
            setEditStage(null);
            setStageForm(blankStage);
            setStageError("");
            await loadStages();
            await loadStagesForForms();
            try {
                if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("boq:stages-updated"));
                    localStorage.setItem("boq:stages-updated", Date.now().toString());
                }
            } catch {}
            toast.success(editStage ? "Stage updated successfully." : "Stage created successfully.");
        } catch (e: any) {
            setStageError(e?.message || "Could not save stage. Please try again.");
        } finally {
            setIsSubmittingStage(false);
        }
    };

    const handleFileSelect = (files: FileList | null) => {
        if (!files) return;
        const newItems: Array<{ name: string; size: number; type: string }> = [];
        for (let i = 0; i < files.length; i++) {
            const f = files[i];
            newItems.push({
                name: f.name,
                size: f.size,
                type: f.type || "application/octet-stream"
            });
        }
        setTaskAttachments(prev => [...prev, ...newItems]);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer && e.dataTransfer.files) {
            handleFileSelect(e.dataTransfer.files);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const removeAttachment = (index: number) => {
        setTaskAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const isUuid = (str?: string | null) => {
        if (!str) return false;
        return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
    };

    const handleTaskSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (isSubmittingTask) return;
        setTaskError("");
        if (!taskForm.name.trim() || !taskForm.projectId || !taskForm.stageId) {
            setTaskError("Task Name, Project, and Stage are required.");
            return;
        }

        const sanitizedPayload: any = {
            name: taskForm.name.trim(),
            projectId: taskForm.projectId,
            stageId: taskForm.stageId,
            description: taskForm.description?.trim() || null,
            priority: taskForm.priority || "medium",
            status: taskForm.status || "not_started",
            attachments: taskAttachments.map(a => ({ name: a.name, size: a.size, type: a.type })),
        };

        if (isUuid(taskForm.ownerId)) {
            sanitizedPayload.ownerId = taskForm.ownerId;
        } else {
            sanitizedPayload.ownerId = null;
        }

        if (taskForm.dueDate) {
            sanitizedPayload.dueDate = taskForm.dueDate;
        } else {
            sanitizedPayload.dueDate = null;
        }

        setIsSubmittingTask(true);
        try {
            if (!isUuid(taskForm.projectId) || !isUuid(taskForm.stageId)) {
                throw new Error("Select a valid project and stage.");
            }

            const savedTask = taskDetail
                ? await updateActivityTask(taskDetail.id, sanitizedPayload)
                : await createActivityTask(sanitizedPayload);
            const mapped = mapTask(savedTask);
            if (!mapped.project && taskProjects.length) {
                const p = taskProjects.find(pr => pr.id === mapped.projectId);
                if (p) mapped.project = { name: p.name, projectCode: p.projectCode };
            }
            if (!mapped.stage && taskStages.length) {
                const s = taskStages.find(st => st.id === mapped.stageId);
                if (s) mapped.stage = { name: s.name, color: s.color };
            }
            setTasks(prev => {
                const exists = prev.some(t => t.id === mapped.id);
                if (exists) return prev.map(t => t.id === mapped.id ? mapped : t);
                return [mapped, ...prev];
            });
            await loadTasks();

            setCreateTask(false);
            setTaskDetail(null);
            setTaskForm(blankTask);
            setTaskAttachments([]);
            setActiveTab("tasks");
            toast.success(taskDetail ? "Task updated successfully." : "Task created successfully.");
        } catch (e: any) {
            setTaskError(e.message || "Could not save task");
        } finally {
            setIsSubmittingTask(false);
        }
    };

    const handleApprovalSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setApprovalError("");
        if (!approvalForm.name || !approvalForm.projectId || !approvalForm.stageId || !approvalForm.dueDate || (!approvalForm.approverId && !approvalForm.approverName)) {
            setApprovalError("Name, project, stage, due date, and approver are required");
            return;
        }

        setIsSubmittingApproval(true);
        const sanitizedPayload: any = {
            name: approvalForm.name.trim(),
            projectId: approvalForm.projectId,
            stageId: approvalForm.stageId,
            dueDate: approvalForm.dueDate,
            status: approvalForm.status || "draft",
            description: approvalForm.description?.trim() || null,
            attachments: approvalAttachments.map(a => ({ name: a.name, size: a.size, type: a.type })),
        };

        if (approvalForm.approverId && isUuid(approvalForm.approverId)) {
            sanitizedPayload.approverId = approvalForm.approverId;
        } else {
            sanitizedPayload.approverId = null;
        }

        if (approvalForm.approverName) {
            sanitizedPayload.approverName = approvalForm.approverName.trim();
        } else {
            sanitizedPayload.approverName = null;
        }

        try {
            if (!isUuid(approvalForm.projectId) || !isUuid(approvalForm.stageId)) {
                throw new Error("Select a valid project and stage.");
            }
            const savedApproval = approvalDetail
                ? await updateActivityApproval(approvalDetail.id, sanitizedPayload)
                : await createActivityApproval(sanitizedPayload);
            const mapped = mapApproval(savedApproval);
            if (!mapped.project && approvalProjects.length) {
                const p = approvalProjects.find(pr => pr.id === mapped.projectId);
                if (p) mapped.project = { name: p.name, projectCode: p.projectCode };
            }
            if (!mapped.stage && approvalStages.length) {
                const s = approvalStages.find(st => st.id === mapped.stageId);
                if (s) mapped.stage = { name: s.name, color: s.color };
            }
            setApprovals(prev => {
                const exists = prev.some(a => a.id === mapped.id);
                if (exists) return prev.map(a => a.id === mapped.id ? mapped : a);
                return [mapped, ...prev];
            });
            await loadApprovals();

            setCreateApproval(false);
            setApprovalDetail(null);
            setApprovalForm(blankApproval);
            setApprovalAttachments([]);
            setActiveTab("approvals");
            toast.success(approvalDetail ? "Approval updated successfully." : "Approval requested successfully.");
        } catch (e: any) {
            setApprovalError(e.message || "Could not save approval");
        } finally {
            setIsSubmittingApproval(false);
        }
    };

    // Figma #47: move a stage one place; every stage whose position changes is saved
    const [stageLayout, setStageLayout] = useState<"board" | "list">("board");
    const [movingStage, setMovingStage] = useState(false);
    const moveStage = async (stageId: string, step: -1 | 1) => {
        const from = stages.findIndex(s => s.id === stageId);
        const to = from + step;
        if (from < 0 || to < 0 || to >= stages.length) return;
        const next = [...stages];
        next.splice(to, 0, ...next.splice(from, 1));
        setStages(next);
        setMovingStage(true);
        try {
            for (const [index, stage] of next.entries()) {
                const saved = (stage as ActivityStage & { sort_order?: number }).sort_order;
                if (saved !== index) await updateActivityStage(stage.id, { sortOrder: index });
            }
        } catch (e) {
            toast.error(getApiErrorMessage(e) || "Could not reorder stages");
        }
        // Reload either way, so the list shows what was actually saved
        await loadStages();
        setMovingStage(false);
    };

    const openEditStage = (stage: ActivityStage) => {
        setEditStage(stage);
        setStageForm({ name: stage.name, color: stage.color || "#2563eb", terminalType: stage.terminalType || "" });
        setStageError("");
        setCreateStage(true);
    };

    const deleteStage = async (id: string) => {
        if (!confirm("Delete this stage? Tasks and approvals using it will be affected.")) return;
        try {
            await deleteActivityStage(id);
            loadStages();
            loadTasks();
            loadApprovals();
            try {
                if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("boq:stages-updated"));
                    localStorage.setItem("boq:stages-updated", Date.now().toString());
                }
            } catch {}
        } catch { toast.error("Could not delete stage"); }
    };

    const deleteTask = async (id: string) => {
        if (!confirm("Are you sure you want to delete this task?")) return;
        try {
            if (!isUuid(id)) throw new Error("This task is not persisted.");
            await deleteActivityTask(id);
            setTasks(prev => prev.filter(t => t.id !== id));
            setSelectedTaskIds(prev => prev.filter(x => x !== id));
            toast.success("Task deleted.");
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not delete task");
        }
    };

    const handleUpdateTaskStatus = async (taskId: string, newStatus: ActivityTask["status"]) => {
        try {
            if (!isUuid(taskId)) throw new Error("This task is not persisted.");
            await updateActivityTask(taskId, { status: newStatus });
            await loadTasks();
            toast.success(`Task status updated to ${newStatus.replace("_", " ")}.`);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not update task status");
        }
    };

    const handleBulkComplete = async () => {
        if (!selectedTaskIds.length) return;
        const idsToUpdate = [...selectedTaskIds];
        try {
            if (idsToUpdate.some(id => !isUuid(id))) throw new Error("One or more selected tasks are not persisted.");
            await Promise.all(idsToUpdate.map(id => updateActivityTask(id, { status: "completed" })));
            setSelectedTaskIds([]);
            await loadTasks();
            toast.success(`${idsToUpdate.length} task(s) marked as completed.`);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Some tasks could not be updated");
        }
    };

    const handleBulkDelete = async () => {
        if (!selectedTaskIds.length) return;
        if (!confirm(`Are you sure you want to delete ${selectedTaskIds.length} selected task(s)?`)) return;
        try {
            const idsToDelete = [...selectedTaskIds];
            if (idsToDelete.some(id => !isUuid(id))) throw new Error("One or more selected tasks are not persisted.");
            await Promise.all(idsToDelete.map(id => deleteActivityTask(id)));
            setTasks(prev => prev.filter(t => !idsToDelete.includes(t.id)));
            setSelectedTaskIds([]);
            toast.success(`${idsToDelete.length} task(s) deleted.`);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Some tasks could not be deleted");
        }
    };

    const openTaskDetail = async (task: ActivityTask) => {
        try {
            if (isUuid(task.id)) {
                const data = await getActivityTask(task.id);
                setTaskDetail(mapTask(data));
                try {
                    const comments = await listActivityTaskComments(task.id);
                    setTaskComments(comments.items || []);
                } catch {
                    setTaskComments([]);
                }
            } else {
                setTaskDetail(task);
                setTaskComments([]);
            }
        } catch {
            setTaskDetail(task);
        }
    };

    const deleteApproval = async (id: string) => {
        if (!confirm("Are you sure you want to delete this approval?")) return;
        try {
            if (!isUuid(id)) throw new Error("This approval is not persisted.");
            await apiRequest(`/api/v1/activities/approvals/${id}`, {
                method: "DELETE",
            });
            setApprovals(prev => prev.filter(a => a.id !== id));
            toast.success("Approval deleted.");
        } catch (e) {
            toast.error(getApiErrorMessage(e) || "Could not delete approval");
        }
    };

    const openApprovalDetail = async (approval: ActivityApproval) => {
        setFeedbackAttachment(null);
        setApprovalCommentText("");
        if (feedbackFileInputRef.current) {
            feedbackFileInputRef.current.value = "";
        }
        try {
            if (isUuid(approval.id)) {
                const data = await getActivityApproval(approval.id);
                setApprovalDetail(mapApproval(data));
                try {
                    const comments = await listActivityApprovalComments(approval.id);
                    setApprovalComments(comments.items || []);
                } catch {
                    setApprovalComments([]);
                }
            } else {
                setApprovalDetail(approval);
                setApprovalComments([]);
            }
        } catch {
            setApprovalDetail(approval);
        }
    };

    const sendTaskComment = async () => {
        if (!taskCommentText.trim() || !taskDetail) return;
        setSendingTaskComment(true);
        try {
            await createActivityTaskComment(taskDetail.id, { body: taskCommentText.trim() });
            setTaskCommentText("");
            const comments = await listActivityTaskComments(taskDetail.id);
            setTaskComments(comments.items || []);
            loadTasks();
        } catch { toast.error("Could not add comment"); }
        finally { setSendingTaskComment(false); }
    };

    const sendApprovalComment = async () => {
        if ((!approvalCommentText.trim() && !feedbackAttachment) || !approvalDetail) return;
        setSendingApprovalComment(true);
        const commentAttachments = feedbackAttachment ? [{
            name: feedbackAttachment.name,
            size: feedbackAttachment.size,
            type: feedbackAttachment.type,
        }] : [];
        try {
            if (isUuid(approvalDetail.id)) {
                await createActivityApprovalComment(approvalDetail.id, {
                    body: approvalCommentText.trim() || (feedbackAttachment ? `Shared file: ${feedbackAttachment.name}` : ""),
                    attachments: commentAttachments,
                });
                const comments = await listActivityApprovalComments(approvalDetail.id);
                setApprovalComments(comments.items || []);
                loadApprovals();
            } else {
                const newComment: ActivityComment = {
                    id: `comm-${Date.now()}`,
                    entityType: "approval",
                    entityId: approvalDetail.id,
                    authorId: userInitials || "BO",
                    body: approvalCommentText.trim() || (feedbackAttachment ? `Shared file: ${feedbackAttachment.name}` : ""),
                    attachments: commentAttachments,
                    createdAt: new Date().toISOString(),
                };
                setApprovalComments(prev => [...prev, newComment]);
            }
            setApprovalCommentText("");
            setFeedbackAttachment(null);
            if (feedbackFileInputRef.current) {
                feedbackFileInputRef.current.value = "";
            }
            toast.success("Comment added.");
        } catch { toast.error("Could not add comment"); }
        finally { setSendingApprovalComment(false); }
    };

    const decideApproval = async (decision: "approved" | "changes_required" | "rejected") => {
        if (!approvalDetail) return;
        const comment = prompt(`Add a comment for ${decision.replace("_", " ")} (optional):`);
        try {
            await decideActivityApproval(approvalDetail.id, { decision, comment: comment || undefined });
            setApprovalDetail(null);
            loadApprovals();
        } catch { toast.error("Could not update approval"); }
    };



    const LoadingSkeleton = ({ count = 4 }: { count?: number }) => (
        <div className="activities-loading">
            {Array.from({ length: count }).map((_, i) => (
                <div key={i} className="skeleton-row">
                    <div className="skeleton skeleton-title" />
                    <div className="skeleton skeleton-subtitle" />
                    <div className="skeleton skeleton-meta" />
                </div>
            ))}
        </div>
    );

    const EmptyState = ({ icon, title, detail, action }: { icon: React.ReactNode; title: string; detail: string; action?: React.ReactNode }) => (
        <div className="activities-empty">
            <div className="activities-empty-icon">{icon}</div>
            <h3>{title}</h3>
            <p>{detail}</p>
            {action}
        </div>
    );

    const StageCard = ({ stage }: { stage: ActivityStage }) => {
        const taskCount = tasks.filter(t => t.stageId === stage.id).length;
        const approvalCount = approvals.filter(a => a.stageId === stage.id).length;
        return (
            <div className="activity-card stage-card" style={{ borderLeftColor: stage.color || "var(--brand)" }}>
                <div className="stage-card-header">
                    <div className="stage-color" style={{ background: stage.color || "var(--brand)" }} />
                    <div>
                        <h4>{stage.name}</h4>
                        <span className="stage-meta">{taskCount} task{taskCount !== 1 ? "s" : ""} · {approvalCount} approval{approvalCount !== 1 ? "s" : ""}</span>
                    </div>
                    {stage.terminalType && <span className={`stage-terminal ${stage.terminalType}`}>{stage.terminalType}</span>}
                </div>
                <div className="stage-card-actions">
                    <button onClick={() => { setEditStage(stage); setStageForm({ name: stage.name, color: stage.color || "#2563eb", terminalType: stage.terminalType || "" }); }}><Edit3 size={14} /></button>
                    <button onClick={() => { setStageMenu(stageMenu === stage.id ? null : stage.id); }}><MoreHorizontal size={14} /></button>
                    {stageMenu === stage.id && (
                        <ActionMenu>
                          <div className="activity-menu">
                              <button onClick={() => { setEditStage(stage); setStageForm({ name: stage.name, color: stage.color || "#2563eb", terminalType: stage.terminalType || "" }); setStageMenu(null); }}><Edit3 size={14} />Edit</button>
                              <button className="danger" onClick={() => { deleteStage(stage.id); setStageMenu(null); }}><Trash2 size={14} />Delete</button>
                          </div>
                        </ActionMenu>
                    )}
                </div>
            </div>
        );
    };

    const TaskRow = ({ task }: { task: ActivityTask & { customDueSubtext?: string } }) => {
        const stageName = task.stage?.name || getStageName(task.stageId);
        const stageStyle = getStagePillStyle(stageName);
        const assigneeName = getAssigneeName(task);
        const initials = getAssigneeInitials(assigneeName);
        const dueInfo = getDueSubtext(task);
        const projectName = task.project?.name || getProjectName(task.projectId);
        const projectCode = task.project?.projectCode || getProjectCode(task.projectId);
        const isSelected = selectedTaskIds.includes(task.id);

        return (
            <tr
                className={isSelected ? "selected" : ""}
                onClick={() => openTaskDetail(task)}
                style={{ cursor: "pointer", background: isSelected ? "color-mix(in srgb, var(--x-bg-eff6ff) 80%, transparent)" : undefined }}
            >
                <td className="col-checkbox" onClick={e => e.stopPropagation()}>
                    <input
                        type="checkbox"
                        className="activities-task-checkbox tasks-checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectTask(task.id)}
                        aria-label={`Select task ${task.name}`}
                    />
                </td>
                <td className="col-task">
                    <div className="activities-task-content-cell task-content-cell">
                        <span className="activities-task-title task-title" title={task.name}>{task.name}</span>
                        {task.description && <span className="activities-task-desc task-desc" title={task.description}>{task.description}</span>}
                    </div>
                </td>
                <td className="col-project">
                    <div className="activities-task-project-cell task-project-cell">
                        <span className="activities-task-project-name task-project-name" title={projectName}>{projectName}</span>
                        <span className="activities-task-project-code task-project-code">{projectCode}</span>
                    </div>
                </td>
                <td className="col-stage">
                    <span className="activities-task-stage-pill task-stage-pill" style={stageStyle} title={stageName}>
                        {(stageName || "—").toUpperCase()}
                    </span>
                </td>
                <td className="col-assignee">
                    <div className="activities-task-assignee-cell task-assignee-cell">
                        <div
                            className="activities-task-assignee-avatar task-assignee-avatar"
                            data-unassigned={!initials ? "true" : "false"}
                        >
                            {initials || "—"}
                        </div>
                        <span className="activities-task-assignee-name task-assignee-name" title={assigneeName}>{assigneeName}</span>
                    </div>
                </td>
                <td className="col-duedate">
                    <div className="activities-task-due-cell task-due-cell">
                        <span className="activities-task-due-date task-due-date">{formatTableDate(task.dueDate)}</span>
                        <span className={`activities-task-due-subtext task-due-subtext ${dueInfo.className}`}>{dueInfo.text}</span>
                    </div>
                </td>
                <td className="col-priority">
                    <span className={`activities-task-priority-pill task-priority-pill ${task.priority.toLowerCase()}`}>
                        {task.priority.toUpperCase()}
                    </span>
                </td>
                <td className="col-status" onClick={e => e.stopPropagation()}>
                    {/* Figma #56: the status is changed from the pill itself */}
                    <select
                        className={`activities-task-status-pill activities-task-status-select task-status-pill ${task.status.toLowerCase().replace(/_/g, "-")}`}
                        aria-label={`Status of ${task.name}`}
                        value={task.status}
                        onChange={e => void handleUpdateTaskStatus(task.id, e.target.value as ActivityTask["status"])}
                    >
                        {(["not_started", "in_progress", "blocked", "completed", "cancelled"] as const).map(status => (
                            <option key={status} value={status}>{status.replace(/_/g, " ").toUpperCase()}</option>
                        ))}
                    </select>
                </td>
                <td className="col-updated">
                    <span className="activities-task-updated-text task-updated-text">{formatTableDate(task.updatedAt || task.createdAt)}</span>
                </td>
                <td className="col-actions" onClick={e => e.stopPropagation()}>
                    <div style={{ position: "relative", display: "inline-block" }}>
                        <button
                            type="button"
                            className="activities-task-action-btn stage-action-btn"
                            onClick={e => {
                                e.stopPropagation();
                                setTaskMenu(taskMenu === task.id ? null : task.id);
                            }}
                            aria-label="Task options"
                        >
                            <MoreHorizontal size={16} />
                        </button>
                        {taskMenu === task.id && (
                            <ActionMenu>
                              <div
                                  className="activity-menu"
                                  style={{
                                      position: "absolute",
                                      top: "calc(100% + 4px)",
                                      right: 0,
                                      zIndex: 40,
                                      minWidth: "160px",
                                  }}
                                  onClick={e => e.stopPropagation()}
                              >
                                  <button
                                      type="button"
                                      onClick={() => {
                                          openTaskDetail(task);
                                          setTaskMenu(null);
                                      }}
                                  >
                                      <Eye size={14} /> View Task
                                  </button>
                                  {task.status !== "completed" && (
                                      <button
                                          type="button"
                                          onClick={() => {
                                              void handleUpdateTaskStatus(task.id, "completed");
                                              setTaskMenu(null);
                                          }}
                                      >
                                          <CheckCircle size={14} /> Mark Completed
                                      </button>
                                  )}
                                  {task.status !== "in_progress" && (
                                      <button
                                          type="button"
                                          onClick={() => {
                                              void handleUpdateTaskStatus(task.id, "in_progress");
                                              setTaskMenu(null);
                                          }}
                                      >
                                          <Clock size={14} /> Mark In-Progress
                                      </button>
                                  )}
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setTaskDetail(task);
                                          setTaskForm({
                                              name: task.name,
                                              projectId: task.projectId,
                                              stageId: task.stageId,
                                              description: task.description || "",
                                              ownerId: task.ownerId || "",
                                              dueDate: task.dueDate || "",
                                              priority: task.priority,
                                              status: task.status,
                                          });
                                          const atts = Array.isArray(task.attachments)
                                              ? task.attachments.map((a: any) => ({
                                                  name: String(a.name || "Attachment"),
                                                  size: Number(a.size || 0),
                                                  type: String(a.type || "application/octet-stream"),
                                              }))
                                              : [];
                                          setTaskAttachments(atts);
                                          setCreateTask(true);
                                          setTaskMenu(null);
                                      }}
                                  >
                                      <Edit3 size={14} /> Edit Task
                                  </button>
                                  <button
                                      type="button"
                                      className="danger"
                                      onClick={() => {
                                          deleteTask(task.id);
                                          setTaskMenu(null);
                                      }}
                                  >
                                      <Trash2 size={14} /> Delete Task
                                  </button>
                              </div>
                            </ActionMenu>
                        )}
                    </div>
                </td>
            </tr>
        );
    };

    const ApprovalRow = ({ approval }: { approval: ActivityApproval }) => {
        const projectName = approval.project?.name || getProjectName(approval.projectId) || "—";
        const projectCode = approval.project?.projectCode || getProjectCode(approval.projectId) || "—";
        const stageName = approval.stage?.name || getStageName(approval.stageId) || "—";
        const stageStyle = getStagePillStyle(stageName);
        const approverName = approval.approverName || "—";
        const approverRole = approval.approverRole || "Client";
        const requesterName = getRequesterName(approval);
        const requesterInitials = getAssigneeInitials(requesterName);
        const dueInfo = getApprovalDueSubtext(approval);

        return (
            <tr onClick={() => openApprovalDetail(approval)} style={{ cursor: "pointer" }}>
                <td className="col-approval-name">
                    <div className="activities-approval-name-cell">
                        <span className="activities-approval-name" title={approval.name}>{approval.name}</span>
                    </div>
                </td>
                <td className="col-approval-project">
                    <div className="activities-approval-project-cell">
                        <span className="activities-approval-project-name" title={projectName}>{projectName}</span>
                        <span className="activities-approval-project-code">{projectCode}</span>
                    </div>
                </td>
                <td className="col-approval-stage">
                    <span className="activities-approval-stage-pill" style={stageStyle} title={stageName}>
                        {(stageName || "—").toUpperCase()}
                    </span>
                </td>
                <td className="col-approval-approver">
                    <div className="activities-approval-approver-cell">
                        <span className="activities-approval-approver-name" title={approverName}>{approverName}</span>
                        <span className="activities-approval-approver-role">{approverRole}</span>
                    </div>
                </td>
                <td className="col-approval-status">
                    <span className={`activities-approval-status-pill ${approval.status.toLowerCase().replace(/_/g, "-")}`}>
                        {approval.status.replace(/_/g, " ").toUpperCase()}
                    </span>
                </td>
                <td className="col-approval-duedate">
                    <div className="activities-approval-due-cell">
                        <span className="activities-approval-due-date">{approval.dueDate ? formatTableDate(approval.dueDate) : "—"}</span>
                        <span className={`activities-approval-due-subtext ${dueInfo.className}`} title={dueInfo.text}>{dueInfo.text}</span>
                    </div>
                </td>
                <td className="col-approval-requester">
                    <div className="activities-approval-requester-cell">
                        <div className="activities-approval-requester-avatar">{requesterInitials}</div>
                        <span className="activities-approval-requester-name" title={requesterName}>{requesterName}</span>
                    </div>
                </td>
                <td className="col-approval-date">
                    <span className="activities-approval-date">{formatTableDate(approval.requestedAt || approval.createdAt || "2026-09-01")}</span>
                </td>
                <td className="col-approval-actions" onClick={e => e.stopPropagation()}>
                    <div style={{ position: "relative" }}>
                        <button
                            type="button"
                            className="activities-approval-action-btn"
                            onClick={e => {
                                e.stopPropagation();
                                setApprovalMenu(approvalMenu === approval.id ? null : approval.id);
                            }}
                            aria-label="Approval options"
                        >
                            <MoreHorizontal size={16} />
                        </button>
                        {approvalMenu === approval.id && (
                            <ActionMenu>
                              <div
                                  className="activity-menu"
                                  style={{
                                      position: "absolute",
                                      top: "calc(100% + 4px)",
                                      right: 0,
                                      zIndex: 40,
                                      minWidth: "165px",
                                  }}
                                  onClick={e => e.stopPropagation()}
                              >
                                  <button
                                      type="button"
                                      onClick={() => {
                                          openApprovalDetail(approval);
                                          setApprovalMenu(null);
                                      }}
                                  >
                                      <Eye size={14} /> View Approval
                                  </button>
                                  {["in_review", "sent", "draft"].includes(approval.status) && (
                                      <>
                                          <button
                                              type="button"
                                              onClick={async () => {
                                                  try {
                                                      await decideActivityApproval(approval.id, { decision: "approved" });
                                                      toast.success("Approval marked as approved.");
                                                      loadApprovals();
                                                  } catch {
                                                      toast.error("Failed to approve");
                                                  }
                                                  setApprovalMenu(null);
                                              }}
                                          >
                                              <CheckCircle size={14} /> Approve
                                          </button>
                                          <button
                                              type="button"
                                              onClick={async () => {
                                                  const reason = prompt("Enter rejection reason (optional):");
                                                  try {
                                                      await decideActivityApproval(approval.id, { decision: "rejected", comment: reason || undefined });
                                                      toast.success("Approval rejected.");
                                                      loadApprovals();
                                                  } catch {
                                                      toast.error("Failed to reject");
                                                  }
                                                  setApprovalMenu(null);
                                              }}
                                          >
                                              <X size={14} /> Reject
                                          </button>
                                          <button
                                              type="button"
                                              onClick={async () => {
                                                  const note = prompt("Enter changes required (optional):");
                                                  try {
                                                      await decideActivityApproval(approval.id, { decision: "changes_required", comment: note || undefined });
                                                      toast.success("Changes requested.");
                                                      loadApprovals();
                                                  } catch {
                                                      toast.error("Failed to request changes");
                                                  }
                                                  setApprovalMenu(null);
                                              }}
                                          >
                                              <AlertCircle size={14} /> Request Changes
                                          </button>
                                      </>
                                  )}
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setApprovalDetail(approval);
                                          setApprovalForm({
                                              name: approval.name,
                                              projectId: approval.projectId,
                                              stageId: approval.stageId,
                                              description: approval.description || "",
                                              approverId: approval.approverId || "",
                                              approverName: approval.approverName || "",
                                              dueDate: approval.dueDate || "",
                                              status: (["draft", "sent", "in_review"].includes(approval.status) ? approval.status : "draft") as "draft" | "sent" | "in_review",
                                          });
                                          const atts = Array.isArray(approval.attachments)
                                              ? approval.attachments.map((a: any) => ({
                                                  name: String(a.name || "Attachment"),
                                                  size: Number(a.size || 0),
                                                  type: String(a.type || "application/octet-stream"),
                                              }))
                                              : [];
                                          setApprovalAttachments(atts);
                                          setCreateApproval(true);
                                          setApprovalMenu(null);
                                      }}
                                  >
                                      <Edit3 size={14} /> Edit Approval
                                  </button>
                                  <button
                                      type="button"
                                      className="danger"
                                      onClick={() => {
                                          deleteApproval(approval.id);
                                          setApprovalMenu(null);
                                      }}
                                  >
                                      <Trash2 size={14} /> Delete Approval
                                  </button>
                              </div>
                            </ActionMenu>
                        )}
                    </div>
                </td>
            </tr>
        );
    };

    const TaskDetailDrawer = () => {
        if (!taskDetail) return null;

        const projectName = taskDetail.project?.name || getProjectName(taskDetail.projectId);
        const projectCode = taskDetail.project?.projectCode || getProjectCode(taskDetail.projectId);
        const stageName = taskDetail.stage?.name || getStageName(taskDetail.stageId);
        const stageStyle = getStagePillStyle(stageName);
        const assigneeName = getAssigneeName(taskDetail);
        const initials = getAssigneeInitials(assigneeName);
        const dueInfo = getDueSubtext(taskDetail);
        const createdOnFormatted = formatDateTime(taskDetail.createdAt);
        const updatedOnFormatted = formatDateTime(taskDetail.updatedAt);

        const attachmentsToRender = Array.isArray(taskDetail.attachments) && taskDetail.attachments.length > 0
            ? taskDetail.attachments.map((a: any) => ({
                name: a.name || "Attachment",
                sizeFormatted: a.size ? `${(a.size / (1024 * 1024)).toFixed(1)} MB` : "—",
                dateFormatted: a.updatedAt ? formatTableDate(a.updatedAt) : "—",
                type: (a.name || "").toLowerCase().endsWith(".pdf") ? "pdf" : "sheet",
                url: a.url,
            }))
            : [];

        return (
            <div className="view-task-drawer-backdrop" onClick={() => setTaskDetail(null)}>
                <div className="view-task-drawer" onClick={e => e.stopPropagation()}>
                    {/* Frame 2147225093: Heading Row */}
                    <div className="view-task-header">
                        <h3 className="view-task-header-title">View Task</h3>
                        <div className="view-task-header-actions">
                            <button
                                type="button"
                                className="view-task-edit-btn"
                                onClick={() => {
                                    setTaskForm({
                                        name: taskDetail.name,
                                        projectId: taskDetail.projectId,
                                        stageId: taskDetail.stageId,
                                        description: taskDetail.description || "",
                                        ownerId: taskDetail.ownerId || "",
                                        dueDate: taskDetail.dueDate || "",
                                        priority: taskDetail.priority,
                                        status: taskDetail.status,
                                    });
                                    const atts = Array.isArray(taskDetail.attachments)
                                        ? taskDetail.attachments.map((a: any) => ({
                                            name: String(a.name || "Attachment"),
                                            size: Number(a.size || 0),
                                            type: String(a.type || "application/octet-stream"),
                                        }))
                                        : [];
                                    setTaskAttachments(atts);
                                    setCreateTask(true);
                                }}
                                title="Edit Task"
                                aria-label="Edit Task"
                            >
                                <Edit3 size={14} />
                                <span>Edit</span>
                            </button>
                            <button
                                type="button"
                                className="view-task-close-btn"
                                onClick={() => setTaskDetail(null)}
                                aria-label="Close drawer"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>

                    {/* Frame 2147225027: Inner White Task Detail Card */}
                    <div className="view-task-inner-card">
                        {/* Frame 2147225501: Title, Subtitle, Badges Row */}
                        <div className="view-task-title-group">
                            <div className="view-task-title-box">
                                <h2 className="view-task-title">{taskDetail.name}</h2>
                                {taskDetail.description && (
                                    <p className="view-task-subtitle">
                                        {taskDetail.description.length > 70
                                            ? `${taskDetail.description.slice(0, 70)}...`
                                            : taskDetail.description}
                                    </p>
                                )}
                            </div>
                            <div className="view-task-badges-row">
                                <span className={`task-status-pill ${taskDetail.status.toLowerCase().replace(/_/g, "-")}`}>
                                    {taskDetail.status.replace(/_/g, " ").toUpperCase()}
                                </span>
                                <span className={`task-priority-pill ${taskDetail.priority.toLowerCase()}`}>
                                    {taskDetail.priority.toUpperCase()}
                                </span>
                                <span className="view-task-badge-sep" />
                                <span className={`view-task-due-text ${dueInfo.className}`}>
                                    {dueInfo.text}
                                </span>
                            </div>
                        </div>

                        {/* Rectangle 4472: Divider 1 */}
                        <div className="view-task-divider" />

                        {/* Frame 2147225504: Project Name & Project ID */}
                        <div className="view-task-meta-row">
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Project Name</span>
                                <span className="view-task-meta-value" title={projectName}>{projectName}</span>
                            </div>
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Project ID</span>
                                <span className="view-task-meta-value">{projectCode || "—"}</span>
                            </div>
                        </div>

                        {/* Rectangle 4473: Divider 2 */}
                        <div className="view-task-divider" />

                        {/* Frame 2147225505: Stage & Due Date */}
                        <div className="view-task-meta-row">
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Stage</span>
                                <div className="view-task-meta-value">
                                    <span className="task-stage-pill" style={stageStyle}>
                                        {(stageName || "DESIGN").toUpperCase()}
                                    </span>
                                </div>
                            </div>
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Due Date</span>
                                <div className="view-task-meta-value">
                                    <Calendar size={16} className="view-task-calendar-icon" />
                                    <span>{taskDetail.dueDate ? formatTableDate(taskDetail.dueDate) : "—"}</span>
                                </div>
                            </div>
                        </div>

                        {/* Rectangle 4474: Divider 3 */}
                        <div className="view-task-divider" />

                        {/* Frame 2147225506: Assigned To & Owner */}
                        <div className="view-task-meta-row">
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Assigned To</span>
                                <div className="view-task-meta-value">
                                    <div className={`view-task-avatar ${!initials ? "unassigned" : ""}`}>
                                        {initials || "—"}
                                    </div>
                                    <span title={assigneeName}>{assigneeName}</span>
                                </div>
                            </div>
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Owner</span>
                                <div className="view-task-meta-value">
                                    <div className="view-task-avatar">
                                        {initials || "BO"}
                                    </div>
                                    <span title={assigneeName}>{assigneeName}</span>
                                </div>
                            </div>
                        </div>

                        {/* Rectangle 4475: Divider 4 */}
                        <div className="view-task-divider" />

                        {/* Frame 2147225508: Created On & Last Updated */}
                        <div className="view-task-meta-row">
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Created On</span>
                                <span className="view-task-meta-value">{createdOnFormatted}</span>
                            </div>
                            <div className="view-task-meta-col">
                                <span className="view-task-meta-label">Last Updated</span>
                                <span className="view-task-meta-value">{updatedOnFormatted}</span>
                            </div>
                        </div>

                        {/* Rectangle 4476: Divider 5 */}
                        <div className="view-task-divider" />

                        {/* Frame 2147225502: Description */}
                        <div className="view-task-desc-block">
                            <span className="view-task-meta-label">Description</span>
                            <p className="view-task-desc-text">
                                {taskDetail.description || "No description provided for this task."}
                            </p>
                        </div>

                        {/* Frame 2147225067: Attachments Card */}
                        <div className="view-task-attachments-section">
                            <div className="view-task-card-header">
                                <span className="view-task-card-title">Attachments</span>
                                <span className="view-task-count-pill">
                                    {attachmentsToRender.length} File{attachmentsToRender.length === 1 ? "" : "s"}
                                </span>
                            </div>
                            {attachmentsToRender.length > 0 ? (
                                <div className="view-task-files-list">
                                    {attachmentsToRender.map((file, idx) => (
                                        <div key={idx} className="view-task-file-item">
                                            <div className="view-task-file-info-left">
                                                <div className={`view-task-file-icon-box ${file.type === "pdf" ? "pdf" : "sheet"}`}>
                                                    {file.type === "pdf" ? (
                                                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                            <path d="M12.5 1.66699H4.16667C3.72464 1.66699 3.30072 1.84259 2.98816 2.15515C2.67559 2.46771 2.5 2.89163 2.5 3.33366V16.667C2.5 17.109 2.67559 17.5329 2.98816 17.8455C3.30072 18.1581 3.72464 18.3337 4.16667 18.3337H15.8333C16.2754 18.3337 16.6993 18.1581 17.0118 17.8455C17.3244 17.5329 17.5 17.109 17.5 16.667V6.66699L12.5 1.66699Z" stroke="var(--danger-solid)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            <path d="M11.6667 1.66699V6.66699H16.6667" stroke="var(--danger-solid)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                        </svg>
                                                    ) : (
                                                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                            <path d="M11.6667 1.66699H4.16667C3.72464 1.66699 3.30072 1.84259 2.98816 2.15515C2.67559 2.46771 2.5 2.89163 2.5 3.33366V16.667C2.5 17.109 2.67559 17.5329 2.98816 17.8455C3.30072 18.1581 3.72464 18.3337 4.16667 18.3337H15.8333C16.2754 18.3337 16.6993 18.1581 17.0118 17.8455C17.3244 17.5329 17.5 17.109 17.5 16.667V7.50033L11.6667 1.66699Z" stroke="var(--x-text-1cb061)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            <path d="M11.6667 1.66699V7.50033H17.5" stroke="var(--x-text-1cb061)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            <path d="M6.66667 10.8337H13.3333" stroke="var(--x-text-1cb061)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            <path d="M6.66667 14.167H13.3333" stroke="var(--x-text-1cb061)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                        </svg>
                                                    )}
                                                </div>
                                                <div className="view-task-file-meta-col">
                                                    <span className="view-task-file-name" title={file.name}>{file.name}</span>
                                                    <div className="view-task-file-sub-row">
                                                        <span>{file.sizeFormatted}</span>
                                                        <span className="dot">•</span>
                                                        <span>Updated on {file.dateFormatted}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                className="view-task-download-btn"
                                                onClick={() => handleDownloadAttachment(file)}
                                                title={`Download ${file.name}`}
                                                aria-label={`Download ${file.name}`}
                                            >
                                                <DownloadSvg />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="view-task-empty-sub">
                                    <span>No attachments uploaded for this task</span>
                                </div>
                            )}
                        </div>

                        {/* Frame 2147225068: Activity Card */}
                        <div className="view-task-activity-card">
                            <span className="view-task-card-title">Activity</span>
                            <div className="view-task-activity-list">
                                {taskComments.length > 0 && taskComments.map(c => (
                                    <div key={c.id} className="view-task-activity-item">
                                        <div className="view-task-activity-avatar">
                                            {c.authorId ? c.authorId.slice(0, 2).toUpperCase() : "MR"}
                                        </div>
                                        <div className="view-task-activity-details">
                                            <span className="view-task-activity-action">
                                                <strong>{assigneeName}</strong> commented: &quot;{c.body}&quot;
                                            </span>
                                            <span className="view-task-activity-time">
                                                {formatTableDate(c.createdAt)} · {formatTimeOnly(c.createdAt)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                                <div className="view-task-activity-item">
                                    <div className="view-task-activity-avatar">MR</div>
                                    <div className="view-task-activity-details">
                                        <span className="view-task-activity-action">
                                            <strong>{assigneeName}</strong> updated the status to {taskDetail.status.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase())}
                                        </span>
                                        <span className="view-task-activity-time">
                                            {formatTableDate(taskDetail.updatedAt || taskDetail.createdAt)} · {formatTimeOnly(taskDetail.updatedAt || taskDetail.createdAt)}
                                        </span>
                                    </div>
                                </div>
                                <div className="view-task-activity-item">
                                    <div className="view-task-activity-avatar">MR</div>
                                    <div className="view-task-activity-details">
                                        <span className="view-task-activity-action">
                                            <strong>{assigneeName}</strong> created this task
                                        </span>
                                        <span className="view-task-activity-time">
                                            {formatTableDate(taskDetail.createdAt)} · {formatTimeOnly(taskDetail.createdAt)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Live Comment Input */}
                            <div className="view-task-comment-box">
                                <input
                                    value={taskCommentText}
                                    onChange={e => setTaskCommentText(e.target.value)}
                                    placeholder="Add a comment..."
                                    onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendTaskComment())}
                                    className="view-task-comment-input"
                                />
                                <button
                                    type="button"
                                    onClick={sendTaskComment}
                                    disabled={sendingTaskComment || !taskCommentText.trim()}
                                    className="view-task-comment-send-btn"
                                    aria-label="Send comment"
                                >
                                    <MessageSquare size={15} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const ApprovalDetailDrawer = () => {
        if (!approvalDetail || createApproval) return null;

        const projectName = approvalDetail.project?.name || getProjectName(approvalDetail.projectId);
        const stageName = approvalDetail.stage?.name || getStageName(approvalDetail.stageId);
        const approverName = approvalDetail.approverName || "—";
        const requesterName = getRequesterName(approvalDetail);
        const requestedDateFormatted = formatTableDate(approvalDetail.requestedAt || approvalDetail.createdAt);
        const dueInfo = getApprovalDueSubtext(approvalDetail);

        const attachmentsToRender = Array.isArray(approvalDetail.attachments) && approvalDetail.attachments.length > 0
            ? approvalDetail.attachments.map((a: any, idx: number) => {
                const name = String(a.name || "Document.pdf");
                const isPdf = name.toLowerCase().endsWith(".pdf");
                const isSheet = name.toLowerCase().endsWith(".xls") || name.toLowerCase().endsWith(".xlsx") || name.toLowerCase().endsWith(".csv");
                return {
                    name,
                    sizeFormatted: a.size ? `${(Number(a.size) / (1024 * 1024)).toFixed(1)} MB` : "2.4 MB",
                    dateFormatted: a.updatedAt ? formatTableDate(a.updatedAt) : formatTableDate(approvalDetail.createdAt || new Date().toISOString()),
                    type: isPdf ? "pdf" : (isSheet ? "sheet" : "doc"),
                    url: a.url,
                    size: a.size,
                };
            })
            : [];

        const totalCommentsCount = approvalComments.length;

        return (
            <div className="view-approval-drawer-backdrop" onClick={() => setApprovalDetail(null)}>
                <div className="view-approval-drawer" onClick={e => e.stopPropagation()}>
                    {/* Header (Figma Frame 2147225093) */}
                    <div className="view-approval-header">
                        <h3 className="view-approval-header-title">View Approval</h3>
                        <button
                            type="button"
                            className="view-approval-close-btn"
                            onClick={() => setApprovalDetail(null)}
                            aria-label="Close drawer"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    {/* Inner White Card (Figma Frame 2147225027) */}
                    <div className="view-approval-inner-card">
                        {/* Top Header & Edit Action (Figma Frame 2147225066) */}
                        <div className="view-approval-top-header">
                            <div className="view-approval-title-group">
                                <h2 className="view-approval-title">{approvalDetail.name}</h2>
                                <p className="view-approval-subtitle">
                                    Requested by <strong>{requesterName}</strong> on {requestedDateFormatted}
                                </p>
                            </div>
                            <button
                                type="button"
                                className="view-approval-edit-btn"
                                onClick={() => {
                                    const a = approvalDetail;
                                    setApprovalForm({
                                        name: a.name,
                                        projectId: a.projectId,
                                        stageId: a.stageId,
                                        description: a.description || "",
                                        approverId: a.approverId || "",
                                        approverName: a.approverName || "",
                                        dueDate: a.dueDate || "",
                                        status: (["draft", "sent", "in_review"].includes(a.status) ? a.status : "draft") as "draft" | "sent" | "in_review",
                                    });
                                    const atts = Array.isArray(a.attachments)
                                        ? a.attachments.map((at: any) => ({
                                            name: String(at.name || "Attachment"),
                                            size: Number(at.size || 0),
                                            type: String(at.type || "application/octet-stream"),
                                        }))
                                        : [];
                                    setApprovalAttachments(atts);
                                    setApprovalError("");
                                    setCreateApproval(true);
                                }}
                            >
                                <Edit3 size={18} />
                                <span>Edit Approval</span>
                            </button>
                        </div>

                        {/* Metadata Card (Figma Frame 2147225027 nested) */}
                        <div className="view-approval-card">
                            {/* Row 1: 3-column metadata (Frame 2147225128) */}
                            <div className="view-approval-meta-row-3col">
                                <div className="view-approval-meta-col">
                                    <span className="view-approval-meta-label">Project Name</span>
                                    <span className="view-approval-meta-value">{projectName}</span>
                                </div>
                                <div className="view-approval-meta-col">
                                    <span className="view-approval-meta-label">Approver</span>
                                    <span className="view-approval-meta-value">{approverName}</span>
                                </div>
                                <div className="view-approval-meta-col">
                                    <span className="view-approval-meta-label">Due Date</span>
                                    <span className="view-approval-meta-value">
                                        {formatTableDate(approvalDetail.dueDate)}
                                        {dueInfo.text && (
                                            <span style={{ color: "var(--text-tertiary)", fontWeight: 400, marginLeft: "6px" }}>
                                                {dueInfo.text.charAt(0).toUpperCase() + dueInfo.text.slice(1)}
                                            </span>
                                        )}
                                    </span>
                                </div>
                            </div>

                            {/* Row 2: 2-column metadata (Frame 2147225129) */}
                            <div className="view-approval-meta-row-2col">
                                <div className="view-approval-meta-col">
                                    <span className="view-approval-meta-label">Stage</span>
                                    <span className="view-approval-pill stage">
                                        {stageName ? (stageName.charAt(0).toUpperCase() + stageName.slice(1).toLowerCase()) : "Design"}
                                    </span>
                                </div>
                                <div className="view-approval-meta-col">
                                    <span className="view-approval-meta-label">Status</span>
                                    <span className={`view-approval-pill status-${approvalDetail.status.toLowerCase().replace(/_/g, "-")}`}>
                                        {approvalDetail.status.replace(/_/g, "-").toUpperCase()}
                                    </span>
                                </div>
                            </div>

                            {/* Row 3: Description (Frame 2147225000) */}
                            <div className="view-approval-desc-block">
                                <span className="view-approval-meta-label">Description</span>
                                <p className="view-approval-desc-text">
                                    {approvalDetail.description || "No description provided for this approval request."}
                                </p>
                            </div>
                        </div>

                        {/* Attachments Section (Figma Frame 2147225067) */}
                        <div className="view-approval-card">
                            <div className="view-approval-card-header">
                                <span className="view-approval-card-title">Attachments</span>
                                <span className="view-approval-count-badge files">{attachmentsToRender.length} Files</span>
                            </div>
                            <div className="view-approval-attachments-list">
                                {attachmentsToRender.length === 0 ? (
                                    <div className="view-approval-empty-state">No attachments uploaded</div>
                                ) : (
                                    attachmentsToRender.map((file, idx) => (
                                        <div key={idx} style={{ display: "contents" }}>
                                            <div className="view-approval-file-row">
                                                <div className="view-approval-file-left">
                                                    <div className={`view-approval-file-icon-box ${file.type}`}>
                                                        {file.type === "pdf" ? (
                                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                                                <path d="M11.6667 1.66669H5C4.08 1.66669 3.33333 2.41335 3.33333 3.33335V16.6667C3.33333 17.5867 4.08 18.3334 5 18.3334H15C15.92 18.3334 16.6667 17.5867 16.6667 16.6667V6.66669L11.6667 1.66669Z" stroke="var(--danger-solid)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                                <path d="M11.6667 1.66669V6.66669H16.6667" stroke="var(--danger-solid)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                                <path d="M7.5 10.8333H12.5M7.5 14.1667H10" stroke="var(--danger-solid)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            </svg>
                                                        ) : file.type === "sheet" ? (
                                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                                                <path d="M11.6667 1.66669H5C4.08 1.66669 3.33333 2.41335 3.33333 3.33335V16.6667C3.33333 17.5867 4.08 18.3334 5 18.3334H15C15.92 18.3334 16.6667 17.5867 16.6667 16.6667V6.66669L11.6667 1.66669Z" stroke="var(--x-text-1cb061)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                                <path d="M11.6667 1.66669V6.66669H16.6667" stroke="var(--x-text-1cb061)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                                <path d="M6.66667 10.8333H13.3333M6.66667 14.1667H13.3333" stroke="var(--x-text-1cb061)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            </svg>
                                                        ) : (
                                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                                                                <path d="M11.6667 1.66669H5C4.08 1.66669 3.33333 2.41335 3.33333 3.33335V16.6667C3.33333 17.5867 4.08 18.3334 5 18.3334H15C15.92 18.3334 16.6667 17.5867 16.6667 16.6667V6.66669L11.6667 1.66669Z" stroke="var(--link)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                                <path d="M11.6667 1.66669V6.66669H16.6667" stroke="var(--link)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                                <path d="M7.5 10.8333H12.5M7.5 14.1667H12.5" stroke="var(--link)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            </svg>
                                                        )}
                                                    </div>
                                                    <div className="view-approval-file-details">
                                                        <span className="view-approval-file-name" title={file.name}>{file.name}</span>
                                                        <div className="view-approval-file-subtext-row">
                                                            <span>{file.type.toUpperCase()}</span>
                                                            <span>•</span>
                                                            <span>{file.sizeFormatted}</span>
                                                            <span>•</span>
                                                            <span>{file.dateFormatted}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="view-approval-download-btn"
                                                    onClick={() => handleDownloadAttachment(file)}
                                                    title={`Download ${file.name}`}
                                                    aria-label={`Download ${file.name}`}
                                                >
                                                    <DownloadSvg />
                                                </button>
                                            </div>
                                            {idx < attachmentsToRender.length - 1 && <hr className="view-approval-file-divider" />}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Feedback from Approver Card (Figma Frame 2147225068) */}
                        <div className="view-approval-card">
                            <div className="view-approval-card-header">
                                <span className="view-approval-card-title">Feedback from Approver</span>
                                <span className="view-approval-count-badge comments">{totalCommentsCount} Comments</span>
                            </div>

                            <div className="view-approval-comments-list">
                                {approvalComments.length === 0 ? (
                                    <div className="view-approval-empty-state">
                                        No feedback or comments yet. Add a comment below.
                                    </div>
                                ) : (
                                    approvalComments.map(c => {
                                        const cAtt = Array.isArray(c.attachments) && c.attachments.length > 0 ? (c.attachments[0] as any) : null;
                                        const isSelf = c.authorId === userInitials;
                                        const authorDisplay = isSelf ? "You" : (c.authorId || approverName || "Approver");
                                        const initials = (authorDisplay.replace(/[^a-zA-Z]/g, "").slice(0, 2) || "AP").toUpperCase();
                                        return (
                                            <div key={c.id} className="view-approval-comment-item">
                                                <div className="view-approval-comment-header">
                                                    <div className="view-approval-avatar-bubble">
                                                        {initials}
                                                    </div>
                                                    <div className="view-approval-comment-author-info">
                                                        <span className="view-approval-comment-author">{authorDisplay}</span>
                                                        <span className="view-approval-comment-time">
                                                            {formatTableDate(c.createdAt)} • {formatTimeOnly(c.createdAt)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <p className="view-approval-comment-body">{c.body}</p>
                                                {cAtt && (
                                                    <div
                                                        className="view-approval-comment-chip"
                                                        onClick={() => handleDownloadAttachment(cAtt)}
                                                        title={`Download ${cAtt.name || "Attachment"}`}
                                                    >
                                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--link)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                            <polyline points="14 2 14 8 20 8" />
                                                            <line x1="16" y1="13" x2="8" y2="13" />
                                                            <line x1="16" y1="17" x2="8" y2="17" />
                                                            <polyline points="10 9 9 9 8 9" />
                                                        </svg>
                                                        <span className="view-approval-comment-chip-name">{cAtt.name || "Attachment"}</span>
                                                        <span className="view-approval-comment-chip-size">
                                                            {cAtt.size ? `${(Number(cAtt.size) / (1024 * 1024)).toFixed(1)} MB` : "2.4 MB"}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            className="view-approval-download-btn"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleDownloadAttachment(cAtt);
                                                            }}
                                                            aria-label="Download attachment"
                                                            style={{ width: "16px", height: "16px" }}
                                                        >
                                                            <DownloadSvg />
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </div>

                        {/* Approver Decisions Bar (when actionable: Approve, Request Changes, Reject) */}
                        {["sent", "in_review", "changes_required"].includes(approvalDetail.status) && (
                            <div className="view-approval-decisions-bar">
                                <button
                                    type="button"
                                    className="view-approval-decision-btn approve"
                                    onClick={() => decideApproval("approved")}
                                    title="Approve this request"
                                >
                                    <Check size={16} />
                                    <span>Approve</span>
                                </button>
                                <button
                                    type="button"
                                    className="view-approval-decision-btn changes"
                                    onClick={() => decideApproval("changes_required")}
                                    title="Request changes"
                                >
                                    <AlertCircle size={16} />
                                    <span>Request Changes</span>
                                </button>
                                <button
                                    type="button"
                                    className="view-approval-decision-btn reject"
                                    onClick={() => decideApproval("rejected")}
                                    title="Reject this request"
                                >
                                    <X size={16} />
                                    <span>Reject</span>
                                </button>
                            </div>
                        )}

                        {/* Interactive Comment Input Bar with Functional File Attachment (Figma Frame 2147225069) */}
                        <div className="view-approval-comment-bar-container">
                            {feedbackAttachment && (
                                <div className="view-approval-pending-file">
                                    <Paperclip size={14} />
                                    <span>{feedbackAttachment.name} ({(feedbackAttachment.size / (1024 * 1024)).toFixed(1)} MB)</span>
                                    <button type="button" onClick={removeFeedbackAttachment} title="Remove attachment" aria-label="Remove attachment">
                                        <X size={14} />
                                    </button>
                                </div>
                            )}
                            <div className="view-approval-comment-bar">
                                <div className="view-approval-input-box">
                                    <input
                                        className="view-approval-input-field"
                                        value={approvalCommentText}
                                        onChange={e => setApprovalCommentText(e.target.value)}
                                        placeholder="Add a Comment..."
                                        onKeyDown={e => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendApprovalComment())}
                                    />
                                    <input
                                        type="file"
                                        ref={feedbackFileInputRef}
                                        style={{ display: "none" }}
                                        onChange={e => handleFeedbackFileSelect(e.target.files)}
                                    />
                                    <button
                                        type="button"
                                        className="view-approval-clip-btn"
                                        onClick={() => feedbackFileInputRef.current?.click()}
                                        title="Attach file"
                                        aria-label="Attach file"
                                    >
                                        <Paperclip size={20} />
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    className="view-approval-send-btn"
                                    onClick={sendApprovalComment}
                                    disabled={sendingApprovalComment || (!approvalCommentText.trim() && !feedbackAttachment)}
                                >
                                    {sendingApprovalComment ? "..." : "Send"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const StageModal = () => {
        if (!createStage && !editStage) return null;
        return (
            <div
                className="activities-modal-backdrop"
                onClick={() => {
                    if (!isSubmittingStage) {
                        setCreateStage(false);
                        setEditStage(null);
                        setStageForm(blankStage);
                        setStageError("");
                    }
                }}
            >
                <div
                    className="activities-stage-modal-container"
                    onClick={e => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="stage-modal-title"
                >
                    <div className="activities-modal-header-row">
                        <h3 id="stage-modal-title" className="activities-modal-title">
                            {editStage ? "Edit Stage" : "New Stage"}
                        </h3>
                        <button
                            type="button"
                            className="activities-modal-close-btn"
                            aria-label="Close dialog"
                            onClick={() => {
                                if (!isSubmittingStage) {
                                    setCreateStage(false);
                                    setEditStage(null);
                                    setStageForm(blankStage);
                                    setStageError("");
                                }
                            }}
                            disabled={isSubmittingStage}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleStageSubmit} style={{ width: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div className="activities-modal-inner-card">
                            <div className="activities-modal-field">
                                <div className="activities-modal-label-row">
                                    <label className="activities-modal-label" htmlFor="stage-name-input">
                                        Stage Name
                                    </label>
                                    <span className="activities-modal-req">*</span>
                                </div>
                                <input
                                    id="stage-name-input"
                                    type="text"
                                    className={`activities-modal-input ${stageError ? "has-error" : ""}`}
                                    placeholder="ex. Concept Design"
                                    value={stageForm.name}
                                    onChange={e => {
                                        setStageForm(f => ({ ...f, name: e.target.value }));
                                        if (stageError) setStageError("");
                                    }}
                                    autoFocus
                                    disabled={isSubmittingStage}
                                    maxLength={120}
                                />
                                {stageError && (
                                    <p className="activities-modal-field-error" role="alert">
                                        {stageError}
                                    </p>
                                )}
                            </div>

                            <div className="activities-modal-field">
                                <label className="activities-modal-label" htmlFor="stage-color-input">Stage Color</label>
                                <input
                                    id="stage-color-input"
                                    type="color"
                                    value={stageForm.color}
                                    onChange={e => setStageForm(f => ({ ...f, color: e.target.value }))}
                                    disabled={isSubmittingStage}
                                    aria-label="Stage color"
                                    style={{ width: "48px", height: "36px", border: "1px solid var(--border-default)", borderRadius: "6px", cursor: "pointer", padding: "2px", background: "var(--surface-1)" }}
                                />
                            </div>
                        </div>

                        <div className="activities-modal-actions-row">
                            <button
                                type="button"
                                className="activities-modal-cancel-btn"
                                onClick={() => {
                                    if (!isSubmittingStage) {
                                        setCreateStage(false);
                                        setEditStage(null);
                                        setStageForm(blankStage);
                                        setStageError("");
                                    }
                                }}
                                disabled={isSubmittingStage}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="activities-modal-save-btn"
                                disabled={isSubmittingStage || !stageForm.name.trim()}
                            >
                                {isSubmittingStage ? (
                                    <>
                                        <Loader2 size={16} className="animate-spin" />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    <span>{editStage ? "Save Changes" : "Save Stage"}</span>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    const TaskModal = () => {
        if (!createTask) return null;
        return (
            <div
                className="activities-task-drawer-backdrop activity-task-drawer-backdrop"
                onClick={() => {
                    setCreateTask(false);
                    setTaskDetail(null);
                    setTaskForm(blankTask);
                    setTaskAttachments([]);
                    setTaskError("");
                }}
            >
                <div
                    className="activities-task-drawer activity-task-drawer"
                    onClick={e => e.stopPropagation()}
                >
                    <div className="activities-task-drawer-header activity-task-drawer-header">
                        <h3 className="activities-task-drawer-title">{taskDetail ? "Edit Task" : "Add Task"}</h3>
                        <button
                            type="button"
                            className="activities-task-drawer-close activity-task-drawer-close"
                            onClick={() => {
                                setCreateTask(false);
                                setTaskDetail(null);
                                setTaskForm(blankTask);
                                setTaskAttachments([]);
                                setTaskError("");
                            }}
                            aria-label="Close drawer"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    <form
                        className="activities-task-drawer-form"
                        onSubmit={handleTaskSubmit}
                    >
                        <div className="activities-task-drawer-card activity-task-drawer-body">
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Task Name</span>
                                    <span className="activities-task-asterisk">*</span>
                                </label>
                                <input
                                    className="activities-task-input"
                                    required
                                    value={taskForm.name}
                                    onChange={e => setTaskForm(f => ({ ...f, name: e.target.value }))}
                                    placeholder="Enter Task Name"
                                />
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Project</span>
                                    <span className="activities-task-asterisk">*</span>
                                </label>
                                <select
                                    className="activities-task-select"
                                    required
                                    value={taskForm.projectId}
                                    onChange={e => setTaskForm(f => ({ ...f, projectId: e.target.value }))}
                                >
                                    <option value="">Select Project</option>
                                    {taskProjects.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.projectCode ? `${p.projectCode} - ` : ""}{p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Stage</span>
                                    <span className="activities-task-asterisk">*</span>
                                </label>
                                <select
                                    className="activities-task-select"
                                    required
                                    value={taskForm.stageId}
                                    onChange={e => setTaskForm(f => ({ ...f, stageId: e.target.value }))}
                                >
                                    <option value="">Select Stage</option>
                                    {taskStages.map(s => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="activities-task-two-col activity-task-row">
                                <div className="activities-task-field activity-task-field">
                                    <label className="activities-task-field-label">
                                        <span>Due Date</span>
                                    </label>
                                    <input
                                        className="activities-task-input"
                                        type="date"
                                        value={taskForm.dueDate}
                                        onChange={e => setTaskForm(f => ({ ...f, dueDate: e.target.value }))}
                                        min={today()}
                                    />
                                </div>
                                <div className="activities-task-field activity-task-field">
                                    <label className="activities-task-field-label">
                                        <span>Owner</span>
                                    </label>
                                    <select
                                        className="activities-task-select"
                                        value={taskForm.ownerId}
                                        onChange={e => setTaskForm(f => ({ ...f, ownerId: e.target.value }))}
                                    >
                                        <option value="">Select Owner</option>
                                        {teamMembers.map(m => (
                                            <option key={m.id} value={m.id}>
                                                {m.name}{m.role ? ` (${m.role})` : ""}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="activities-task-two-col activity-task-row">
                                <div className="activities-task-field activity-task-field">
                                    <label className="activities-task-field-label">
                                        <span>Priority</span>
                                        <span className="activities-task-asterisk">*</span>
                                    </label>
                                    <select
                                        className="activities-task-select"
                                        value={taskForm.priority}
                                        onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value as TaskForm["priority"] }))}
                                    >
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                        <option value="critical">Critical</option>
                                    </select>
                                </div>
                                <div className="activities-task-field activity-task-field">
                                    <label className="activities-task-field-label">
                                        <span>Status</span>
                                        <span className="activities-task-asterisk">*</span>
                                    </label>
                                    <select
                                        className="activities-task-select"
                                        value={taskForm.status}
                                        onChange={e => setTaskForm(f => ({ ...f, status: e.target.value as TaskForm["status"] }))}
                                    >
                                        <option value="not_started">Not Started</option>
                                        <option value="in_progress">In Progress</option>
                                        <option value="blocked">Blocked</option>
                                        <option value="completed">Completed</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>
                                </div>
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Description</span>
                                </label>
                                <textarea
                                    className="activities-task-textarea"
                                    rows={3}
                                    value={taskForm.description}
                                    onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))}
                                    placeholder="ex. lorem ipsum dolor sit amet, consectetur adipiscing elit..."
                                />
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Attach Files</span>
                                </label>
                                <div
                                    className={`activities-task-dropzone activity-task-dropzone ${isDragging ? "dragging" : ""}`}
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    onDrop={handleDrop}
                                    onClick={() => fileInputRef.current?.click()}
                                >
                                    <div className="activities-task-dropzone-icon-box">
                                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M12 16V8M12 8L9 11M12 8L15 11" stroke="var(--link)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                            <path d="M20 16.7428C21.2215 15.734 22 14.2079 22 12.5C22 9.46243 19.5376 7 16.5 7C16.2815 7 16.0771 7.01272 15.875 7.03714C14.9818 4.67389 12.6845 3 10 3C6.13401 3 3 6.13401 3 10C3 11.2332 3.31846 12.3919 3.87612 13.3986C2.71536 14.2811 2 15.6983 2 17.2857C2 20.0471 4.23858 22.2857 7 22.2857H17C19.2091 22.2857 21 20.4949 21 18.2857" stroke="var(--link)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                        </svg>
                                    </div>
                                    <span className="activities-task-dropzone-text activity-task-dropzone-text">Drag & Drop Your File Here</span>
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        style={{ display: "none" }}
                                        multiple
                                        onChange={e => handleFileSelect(e.target.files)}
                                    />
                                </div>
                                {taskAttachments.length > 0 && (
                                    <div className="activities-task-attachments-list activity-task-attachments">
                                        {taskAttachments.map((file, idx) => (
                                            <div key={idx} className="activities-task-file-chip activity-task-file-chip">
                                                <span>{file.name} ({(file.size / 1024).toFixed(0)} KB)</span>
                                                <button
                                                    type="button"
                                                    onClick={e => {
                                                        e.stopPropagation();
                                                        removeAttachment(idx);
                                                    }}
                                                    title="Remove file"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {taskError && <p className="form-error" style={{ color: "var(--danger-bright)", fontSize: 13, marginTop: 4 }}>{taskError}</p>}
                        </div>
                        <div className="activities-task-drawer-footer activity-task-drawer-footer">
                            <button
                                type="button"
                                className="activities-task-btn-cancel activity-task-btn-cancel"
                                onClick={() => {
                                    setCreateTask(false);
                                    setTaskDetail(null);
                                    setTaskForm(blankTask);
                                    setTaskAttachments([]);
                                    setTaskError("");
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="activities-task-btn-submit activity-task-btn-submit"
                                disabled={isSubmittingTask}
                            >
                                {isSubmittingTask ? "Saving..." : taskDetail ? "Save Changes" : "Create Task"}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    const ApprovalModal = () => {
        if (!createApproval) return null;
        return (
            <div
                className="activities-task-drawer-backdrop activity-task-drawer-backdrop"
                onClick={() => {
                    setCreateApproval(false);
                    setApprovalDetail(null);
                    setApprovalForm(blankApproval);
                    setApprovalAttachments([]);
                    setApprovalError("");
                }}
            >
                <div
                    className="activities-task-drawer activity-task-drawer"
                    onClick={e => e.stopPropagation()}
                >
                    <div className="activities-task-drawer-header activity-task-drawer-header">
                        <h3 className="activities-task-drawer-title">{approvalDetail ? "Edit Approval" : "Request New Approval"}</h3>
                        <button
                            type="button"
                            className="activities-task-drawer-close activity-task-drawer-close"
                            onClick={() => {
                                setCreateApproval(false);
                                setApprovalDetail(null);
                                setApprovalForm(blankApproval);
                                setApprovalAttachments([]);
                                setApprovalError("");
                            }}
                            aria-label="Close drawer"
                        >
                            <X size={20} />
                        </button>
                    </div>
                    <form
                        className="activities-task-drawer-form"
                        onSubmit={handleApprovalSubmit}
                    >
                        <div className="activities-task-drawer-card activity-task-drawer-body">
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Approval Name</span>
                                    <span className="activities-task-asterisk">*</span>
                                </label>
                                <input
                                    className="activities-task-input"
                                    required
                                    value={approvalForm.name}
                                    onChange={e => setApprovalForm(f => ({ ...f, name: e.target.value }))}
                                    placeholder="Enter Approval Name"
                                />
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Project</span>
                                    <span className="activities-task-asterisk">*</span>
                                </label>
                                <select
                                    className="activities-task-select"
                                    required
                                    value={approvalForm.projectId}
                                    onChange={e => setApprovalForm(f => ({ ...f, projectId: e.target.value }))}
                                >
                                    <option value="">Select Project</option>
                                    {approvalProjects.map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.projectCode ? `${p.projectCode} - ` : ""}{p.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Stage</span>
                                    <span className="activities-task-asterisk">*</span>
                                </label>
                                <select
                                    className="activities-task-select"
                                    required
                                    value={approvalForm.stageId}
                                    onChange={e => setApprovalForm(f => ({ ...f, stageId: e.target.value }))}
                                >
                                    <option value="">Select Stage</option>
                                    {approvalStages.map(s => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="activities-task-two-col activity-task-row">
                                <div className="activities-task-field activity-task-field">
                                    <label className="activities-task-field-label">
                                        <span>Due Date</span>
                                        <span className="activities-task-asterisk">*</span>
                                    </label>
                                    <input
                                        className="activities-task-input"
                                        type="date"
                                        required
                                        value={approvalForm.dueDate}
                                        onChange={e => setApprovalForm(f => ({ ...f, dueDate: e.target.value }))}
                                        min={today()}
                                    />
                                </div>
                                <div className="activities-task-field activity-task-field">
                                    <label className="activities-task-field-label">
                                        <span>Approver</span>
                                        <span className="activities-task-asterisk">*</span>
                                    </label>
                                    <select
                                        className="activities-task-select"
                                        required
                                        value={approvalForm.approverName || ""}
                                        onChange={e => {
                                            const val = e.target.value;
                                            const found = approverGroups.flatMap(g => g.options).find(a => a.name === val);
                                            setApprovalForm(f => ({
                                                ...f,
                                                approverName: val,
                                                approverId: found && isUuid(found.id) ? found.id : "",
                                            }));
                                        }}
                                    >
                                        <option value="">Select Approver</option>
                                        {/* A saved approver who is no longer listed stays selected */}
                                        {approvalForm.approverName && !approverGroups.some(g => g.options.some(o => o.name === approvalForm.approverName)) && (
                                            <option value={approvalForm.approverName}>{approvalForm.approverName}</option>
                                        )}
                                        {approverGroups.map(group => (
                                            <optgroup key={group.label} label={group.label}>
                                                {group.options.map(appr => (
                                                    <option key={appr.id || appr.name} value={appr.name}>
                                                        {appr.name}{group.label === "Team" && appr.role ? ` (${appr.role})` : ""}
                                                    </option>
                                                ))}
                                            </optgroup>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Description</span>
                                </label>
                                <textarea
                                    className="activities-task-textarea"
                                    rows={3}
                                    value={approvalForm.description}
                                    onChange={e => setApprovalForm(f => ({ ...f, description: e.target.value }))}
                                    placeholder="Describe the deliverable and what needs approval..."
                                />
                            </div>
                            <div className="activities-task-field activity-task-field">
                                <label className="activities-task-field-label">
                                    <span>Attach Files</span>
                                </label>
                                <div
                                    className={`activities-task-dropzone activity-task-dropzone ${isApprovalDragging ? "dragging" : ""}`}
                                    onDragOver={handleApprovalDragOver}
                                    onDragLeave={handleApprovalDragLeave}
                                    onDrop={handleApprovalDrop}
                                    onClick={() => approvalFileInputRef.current?.click()}
                                >
                                    <div className="activities-task-dropzone-icon-box">
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                            <path d="M12 16V8M12 8L9 11M12 8L15 11" stroke="var(--link)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                            <path d="M20 16.7428C21.2215 15.734 22 14.2079 22 12.5C22 9.46243 19.5376 7 16.5 7C16.2815 7 16.0771 7.01272 15.875 7.03714C14.9818 4.67389 12.6845 3 10 3C6.13401 3 3 6.13401 3 10C3 11.2332 3.31846 12.3919 3.87612 13.3986C2.71536 14.2811 2 15.6983 2 17.2857C2 20.0471 4.23858 22.2857 7 22.2857H17C19.2091 22.2857 21 20.4949 21 18.2857" stroke="var(--link)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                        </svg>
                                    </div>
                                    <span className="activities-task-dropzone-text activity-task-dropzone-text">Drag & Drop Your File Here</span>
                                    <input
                                        type="file"
                                        ref={approvalFileInputRef}
                                        style={{ display: "none" }}
                                        multiple
                                        onChange={e => handleApprovalFileSelect(e.target.files)}
                                    />
                                </div>
                                {approvalAttachments.length > 0 && (
                                    <div className="activities-task-attachments-list activity-task-attachments">
                                        {approvalAttachments.map((file, idx) => (
                                            <div key={idx} className="activities-task-file-chip activity-task-file-chip">
                                                <span>{file.name} ({(file.size / 1024).toFixed(0)} KB)</span>
                                                <button
                                                    type="button"
                                                    onClick={e => {
                                                        e.stopPropagation();
                                                        removeApprovalAttachment(idx);
                                                    }}
                                                    title="Remove file"
                                                >
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            {approvalError && <p className="form-error" style={{ color: "var(--danger-bright)", fontSize: 13, marginTop: 4 }}>{approvalError}</p>}
                        </div>
                        <div className="activities-task-drawer-footer activity-task-drawer-footer">
                            <button
                                type="button"
                                className="activities-task-btn-cancel activity-task-btn-cancel"
                                style={{ width: "71px", minWidth: "71px", padding: "14px 10px" }}
                                onClick={() => {
                                    setCreateApproval(false);
                                    setApprovalDetail(null);
                                    setApprovalForm(blankApproval);
                                    setApprovalAttachments([]);
                                    setApprovalError("");
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="activities-task-btn-submit activity-task-btn-submit"
                                disabled={isSubmittingApproval}
                            >
                                {isSubmittingApproval ? "Saving..." : (approvalDetail ? "Save Changes" : "Request Approval")}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    };

    return (
        <main className="fig-dashboard boq-dashboard activities-page">
            <div className="fig-dashboard-glow" />
            <DashboardRail />

            <div className="fig-dashboard-main">
                <DashboardHeader title="Activities" onNew={() => {
                    if (activeTab === "stages") setCreateStage(true);
                    else if (activeTab === "tasks") setCreateTask(true);
                    else setCreateApproval(true);
                }} />

                <section className="activities-content">
                    <div className="activities-controls-row">
                        <div className="activities-tabs-pill" role="tablist" aria-label="Activities Views">
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === "stages"}
                                className={`activities-tab-item ${activeTab === "stages" ? "active" : ""}`}
                                onClick={() => setActiveTab("stages")}
                            >
                                Stages
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === "tasks"}
                                className={`activities-tab-item ${activeTab === "tasks" ? "active" : ""}`}
                                onClick={() => setActiveTab("tasks")}
                            >
                                Tasks
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={activeTab === "approvals"}
                                className={`activities-tab-item ${activeTab === "approvals" ? "active" : ""}`}
                                onClick={() => setActiveTab("approvals")}
                            >
                                Approvals
                            </button>
                        </div>

                        <div className="activities-controls-right">
                            {activeTab === "stages" && (
                                <>
                                    <div className="activities-stage-search">
                                        <div className="activities-search-icon-box">
                                            <Search size={16} />
                                        </div>
                                        <input
                                            type="text"
                                            className="activities-stage-search-input"
                                            placeholder="Search stage by name…"
                                            value={stageQuery}
                                            onChange={e => setStageQuery(e.target.value)}
                                            aria-label="Search stage by name"
                                        />
                                        {stageQuery && (
                                            <button
                                                type="button"
                                                className="activities-search-clear"
                                                onClick={() => setStageQuery("")}
                                                aria-label="Clear search"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>

                                    <div className="activities-stage-view-toggle" role="group" aria-label="Stage view">
                                        <button type="button" className={stageLayout === "board" ? "active" : ""} aria-pressed={stageLayout === "board"} aria-label="Kanban view" onClick={() => setStageLayout("board")}>
                                            <Columns3 size={18} />
                                        </button>
                                        <button type="button" className={stageLayout === "list" ? "active" : ""} aria-pressed={stageLayout === "list"} aria-label="List view" onClick={() => setStageLayout("list")}>
                                            <LayoutList size={18} />
                                        </button>
                                    </div>

                                    <div style={{ position: "relative" }}>
                                        <button
                                            type="button"
                                            className={`activities-stage-filter-btn ${filterOpen || filterOnlyOverdue || filterOnlyPendingApproval || stageFilter !== "all" ? "active" : ""}`}
                                            onClick={e => {
                                                e.stopPropagation();
                                                setFilterOpen(o => !o);
                                            }}
                                            title="Filter stages and projects"
                                            aria-label="Filter stages"
                                        >
                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M4.16667 5.83464C4.16667 5.14428 4.72631 4.58464 5.41667 4.58464C6.10702 4.58464 6.66667 5.14428 6.66667 5.83464C6.66667 6.52499 6.10702 7.08464 5.41667 7.08464C4.72631 7.08464 4.16667 6.52499 4.16667 5.83464Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M4.16667 14.168C4.16667 13.4776 4.72631 12.918 5.41667 12.918C6.10702 12.918 6.66667 13.4776 6.66667 14.168C6.66667 14.8583 6.10702 15.418 5.41667 15.418C4.72631 15.418 4.16667 14.8583 4.16667 14.168Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M13.3333 5.83464C13.3333 5.14428 13.893 4.58464 14.5833 4.58464C15.2737 4.58464 15.8333 5.14428 15.8333 5.83464C15.8333 6.52499 15.2737 7.08464 14.5833 7.08464C13.893 7.08464 13.3333 6.52499 13.3333 5.83464Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M13.3333 14.168C13.3333 13.4776 13.893 12.918 14.5833 12.918C15.2737 12.918 15.8333 13.4776 15.8333 14.168C15.8333 14.8583 15.2737 15.418 14.5833 15.418C13.893 15.418 13.3333 14.8583 13.3333 14.168Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M6.66667 5.83464H13.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 5.83464H4.16667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M15.8333 5.83464H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M6.66667 14.168H13.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 14.168H4.16667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M15.8333 14.168H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M8.75 10C8.75 9.30964 9.30964 8.75 10 8.75C10.6904 8.75 11.25 9.30964 11.25 10C11.25 10.6904 10.6904 11.25 10 11.25C9.30964 11.25 8.75 10.6904 8.75 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 10H8.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M11.25 10H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                            </svg>
                                            {(filterOnlyOverdue || filterOnlyPendingApproval || stageFilter !== "all") && (
                                                <span className="activities-filter-badge-dot" />
                                            )}
                                        </button>

                                        {filterOpen && (
                                            <div className="activities-stage-filter-popover" onClick={e => e.stopPropagation()}>
                                                <h5 className="activities-filter-section-title">Stage Status</h5>
                                                <select
                                                    className="activities-filter-select"
                                                    value={stageFilter}
                                                    onChange={e => setStageFilter(e.target.value)}
                                                >
                                                    <option value="all">All Stages</option>
                                                    <option value="active">Active Stages Only</option>
                                                    <option value="completed">Terminal: Completed</option>
                                                    <option value="lost">Terminal: Lost</option>
                                                </select>
                                                <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "4px 0" }} />
                                                <h5 className="activities-filter-section-title">Project Alerts</h5>
                                                <label className="activities-filter-checkbox-label">
                                                    <input
                                                        type="checkbox"
                                                        checked={filterOnlyOverdue}
                                                        onChange={e => setFilterOnlyOverdue(e.target.checked)}
                                                    />
                                                    <span>Has overdue tasks</span>
                                                </label>
                                                <label className="activities-filter-checkbox-label">
                                                    <input
                                                        type="checkbox"
                                                        checked={filterOnlyPendingApproval}
                                                        onChange={e => setFilterOnlyPendingApproval(e.target.checked)}
                                                    />
                                                    <span>Has pending approvals</span>
                                                </label>
                                                {(filterOnlyOverdue || filterOnlyPendingApproval || stageFilter !== "all") && (
                                                    <button
                                                        type="button"
                                                        className="activities-filter-reset-btn"
                                                        onClick={() => {
                                                            setFilterOnlyOverdue(false);
                                                            setFilterOnlyPendingApproval(false);
                                                            setStageFilter("all");
                                                        }}
                                                    >
                                                        Reset filters
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        className="activities-new-stage-btn"
                                        onClick={() => {
                                            setStageError("");
                                            setStageForm(blankStage);
                                            setEditStage(null);
                                            setCreateStage(true);
                                        }}
                                    >
                                        <Plus size={16} />
                                        <span>New Stage</span>
                                    </button>
                                </>
                            )}

                            {activeTab === "tasks" && (
                                <>
                                    <div className="activities-stage-search activities-task-search">
                                        <div className="activities-search-icon-box">
                                            <Search size={16} />
                                        </div>
                                        <input
                                            type="text"
                                            className="activities-stage-search-input activities-task-search-input"
                                            placeholder="Search task by name..."
                                            value={taskQuery}
                                            onChange={e => {
                                                setTaskQuery(e.target.value);
                                                setTaskPage(1);
                                            }}
                                            aria-label="Search task by name"
                                        />
                                        {taskQuery && (
                                            <button
                                                type="button"
                                                className="activities-search-clear"
                                                onClick={() => {
                                                    setTaskQuery("");
                                                    setTaskPage(1);
                                                }}
                                                aria-label="Clear search"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>

                                    <div style={{ position: "relative" }}>
                                        <button
                                            type="button"
                                            className={`activities-stage-filter-btn ${taskFilterOpen || hasActiveTaskFilters ? "active" : ""}`}
                                            onClick={e => {
                                                e.stopPropagation();
                                                setTaskFilterOpen(prev => !prev);
                                            }}
                                            title="Filter tasks"
                                            aria-label="Filter tasks"
                                        >
                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M4.16667 5.83464C4.16667 5.14428 4.72631 4.58464 5.41667 4.58464C6.10702 4.58464 6.66667 5.14428 6.66667 5.83464C6.66667 6.52499 6.10702 7.08464 5.41667 7.08464C4.72631 7.08464 4.16667 6.52499 4.16667 5.83464Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M4.16667 14.168C4.16667 13.4776 4.72631 12.918 5.41667 12.918C6.10702 12.918 6.66667 13.4776 6.66667 14.168C6.66667 14.8583 6.10702 15.418 5.41667 15.418C4.72631 15.418 4.16667 14.8583 4.16667 14.168Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M13.3333 5.83464C13.3333 5.14428 13.893 4.58464 14.5833 4.58464C15.2737 4.58464 15.8333 5.14428 15.8333 5.83464C15.8333 6.52499 15.2737 7.08464 14.5833 7.08464C13.893 7.08464 13.3333 6.52499 13.3333 5.83464Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M13.3333 14.168C13.3333 13.4776 13.893 12.918 14.5833 12.918C15.2737 12.918 15.8333 13.4776 15.8333 14.168C15.8333 14.8583 15.2737 15.418 14.5833 15.418C13.893 15.418 13.3333 14.8583 13.3333 14.168Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M6.66667 5.83464H13.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 5.83464H4.16667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M15.8333 5.83464H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M6.66667 14.168H13.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 14.168H4.16667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M15.8333 14.168H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M8.75 10C8.75 9.30964 9.30964 8.75 10 8.75C10.6904 8.75 11.25 9.30964 11.25 10C11.25 10.6904 10.6904 11.25 10 11.25C9.30964 11.25 8.75 10.6904 8.75 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 10H8.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M11.25 10H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                            </svg>
                                            {hasActiveTaskFilters && (
                                                <span className="activities-filter-badge-dot" />
                                            )}
                                        </button>

                                        {taskFilterOpen && (
                                            <div className="activities-stage-filter-popover" onClick={e => e.stopPropagation()} style={{ minWidth: "260px" }}>
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                                    <span style={{ fontWeight: 600, fontSize: "14px", color: "var(--text-primary)" }}>Filters</span>
                                                    {hasActiveTaskFilters && (
                                                        <button
                                                            type="button"
                                                            className="activities-filter-reset-btn"
                                                            style={{ margin: 0, padding: "2px 6px" }}
                                                            onClick={resetTaskFilters}
                                                        >
                                                            Reset all
                                                        </button>
                                                    )}
                                                </div>

                                                <h5 className="activities-filter-section-title">Task Status</h5>
                                                <select
                                                    className="activities-filter-select"
                                                    value={taskFilter}
                                                    onChange={e => {
                                                        setTaskFilter(e.target.value);
                                                        setTaskPage(1);
                                                    }}
                                                >
                                                    <option value="all">All Statuses</option>
                                                    <option value="not_started">Not Started</option>
                                                    <option value="in_progress">In Progress</option>
                                                    <option value="blocked">Blocked</option>
                                                    <option value="completed">Completed</option>
                                                    <option value="cancelled">Cancelled</option>
                                                </select>

                                                <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "6px 0" }} />
                                                <h5 className="activities-filter-section-title">Priority</h5>
                                                <select
                                                    className="activities-filter-select"
                                                    value={taskPriorityFilter}
                                                    onChange={e => {
                                                        setTaskPriorityFilter(e.target.value);
                                                        setTaskPage(1);
                                                    }}
                                                >
                                                    <option value="all">All Priorities</option>
                                                    <option value="low">Low</option>
                                                    <option value="medium">Medium</option>
                                                    <option value="high">High</option>
                                                    <option value="critical">Critical</option>
                                                </select>

                                                {taskProjects.length > 0 && (
                                                    <>
                                                        <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "6px 0" }} />
                                                        <h5 className="activities-filter-section-title">Project</h5>
                                                        <select
                                                            className="activities-filter-select"
                                                            value={taskProjectFilter}
                                                            onChange={e => {
                                                                setTaskProjectFilter(e.target.value);
                                                                setTaskPage(1);
                                                            }}
                                                        >
                                                            <option value="all">All Projects</option>
                                                            {taskProjects.map(p => (
                                                                <option key={p.id} value={p.id}>
                                                                    {p.projectCode ? `${p.projectCode} - ` : ""}{p.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </>
                                                )}

                                                {taskStages.length > 0 && (
                                                    <>
                                                        <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "6px 0" }} />
                                                        <h5 className="activities-filter-section-title">Stage</h5>
                                                        <select
                                                            className="activities-filter-select"
                                                            value={taskStageFilter}
                                                            onChange={e => {
                                                                setTaskStageFilter(e.target.value);
                                                                setTaskPage(1);
                                                            }}
                                                        >
                                                            <option value="all">All Stages</option>
                                                            {taskStages.map(s => (
                                                                <option key={s.id} value={s.id}>
                                                                    {s.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </>
                                                )}

                                                {taskAssigneeOptions.length > 0 && (
                                                    <>
                                                        <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "6px 0" }} />
                                                        <h5 className="activities-filter-section-title">Assignee</h5>
                                                        <select
                                                            className="activities-filter-select"
                                                            value={taskAssigneeFilter}
                                                            onChange={e => {
                                                                setTaskAssigneeFilter(e.target.value);
                                                                setTaskPage(1);
                                                            }}
                                                        >
                                                            <option value="all">All Assignees</option>
                                                            <option value="unassigned">Unassigned</option>
                                                            {taskAssigneeOptions.map(a => (
                                                                <option key={a.id} value={a.id}>
                                                                    {a.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        className="activities-new-stage-btn activities-new-task-btn"
                                        onClick={() => {
                                            setTaskDetail(null);
                                            setTaskForm(blankTask);
                                            setTaskAttachments([]);
                                            setTaskError("");
                                            setCreateTask(true);
                                        }}
                                    >
                                        <Plus size={16} />
                                        <span>New Task</span>
                                    </button>
                                </>
                            )}

                            {activeTab === "approvals" && (
                                <>
                                    <div className="activities-stage-search activities-approval-search">
                                        <div className="activities-search-icon-box">
                                            <Search size={16} />
                                        </div>
                                        <input
                                            type="text"
                                            placeholder="Search approval by name…"
                                            value={approvalQuery}
                                            onChange={e => {
                                                setApprovalQuery(e.target.value);
                                                setApprovalPage(1);
                                            }}
                                        />
                                        {approvalQuery && (
                                            <button
                                                type="button"
                                                className="activities-search-clear"
                                                onClick={() => {
                                                    setApprovalQuery("");
                                                    setApprovalPage(1);
                                                }}
                                                aria-label="Clear search"
                                            >
                                                <X size={14} />
                                            </button>
                                        )}
                                    </div>

                                    <div style={{ position: "relative" }}>
                                        <button
                                            type="button"
                                            className={`activities-stage-filter-btn ${approvalFilterOpen || hasActiveApprovalFilters ? "active" : ""}`}
                                            onClick={e => {
                                                e.stopPropagation();
                                                setApprovalFilterOpen(prev => !prev);
                                            }}
                                            title="Filter approvals"
                                            aria-label="Filter approvals"
                                        >
                                            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <path d="M4.16667 5.83464C4.16667 5.14428 4.72631 4.58464 5.41667 4.58464C6.10702 4.58464 6.66667 5.14428 6.66667 5.83464C6.66667 6.52499 6.10702 7.08464 5.41667 7.08464C4.72631 7.08464 4.16667 6.52499 4.16667 5.83464Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M4.16667 14.168C4.16667 13.4776 4.72631 12.918 5.41667 12.918C6.10702 12.918 6.66667 13.4776 6.66667 14.168C6.66667 14.8583 6.10702 15.418 5.41667 15.418C4.72631 15.418 4.16667 14.8583 4.16667 14.168Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M13.3333 5.83464C13.3333 5.14428 13.893 4.58464 14.5833 4.58464C15.2737 4.58464 15.8333 5.14428 15.8333 5.83464C15.8333 6.52499 15.2737 7.08464 14.5833 7.08464C13.893 7.08464 13.3333 6.52499 13.3333 5.83464Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M13.3333 14.168C13.3333 13.4776 13.893 12.918 14.5833 12.918C15.2737 12.918 15.8333 13.4776 15.8333 14.168C15.8333 14.8583 15.2737 15.418 14.5833 15.418C13.893 15.418 13.3333 14.8583 13.3333 14.168Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M6.66667 5.83464H13.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 5.83464H4.16667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M15.8333 5.83464H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M6.66667 14.168H13.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 14.168H4.16667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M15.8333 14.168H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M8.75 10C8.75 9.30964 9.30964 8.75 10 8.75C10.6904 8.75 11.25 9.30964 11.25 10C11.25 10.6904 10.6904 11.25 10 11.25C9.30964 11.25 8.75 10.6904 8.75 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M1.66667 10H8.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M11.25 10H18.3333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                            </svg>
                                            {hasActiveApprovalFilters && (
                                                <span className="activities-filter-badge-dot" />
                                            )}
                                        </button>

                                        {approvalFilterOpen && (
                                            <div className="activities-stage-filter-popover" onClick={e => e.stopPropagation()} style={{ minWidth: "260px" }}>
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                                                    <span style={{ fontWeight: 600, fontSize: "14px", color: "var(--text-primary)" }}>Filters</span>
                                                    {hasActiveApprovalFilters && (
                                                        <button
                                                            type="button"
                                                            className="activities-filter-reset-btn"
                                                            style={{ margin: 0, padding: "2px 6px" }}
                                                            onClick={resetApprovalFilters}
                                                        >
                                                            Reset all
                                                        </button>
                                                    )}
                                                </div>

                                                <h5 className="activities-filter-section-title">Approval Status</h5>
                                                <select
                                                    className="activities-filter-select"
                                                    value={approvalFilter}
                                                    onChange={e => {
                                                        setApprovalFilter(e.target.value);
                                                        setApprovalPage(1);
                                                    }}
                                                >
                                                    <option value="all">All Statuses</option>
                                                    <option value="draft">Draft</option>
                                                    <option value="sent">Sent</option>
                                                    <option value="in_review">In Review</option>
                                                    <option value="approved">Approved</option>
                                                    <option value="changes_required">Changes Required</option>
                                                    <option value="rejected">Rejected</option>
                                                    <option value="cancelled">Cancelled</option>
                                                </select>

                                                {approvalProjects.length > 0 && (
                                                    <>
                                                        <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "6px 0" }} />
                                                        <h5 className="activities-filter-section-title">Project</h5>
                                                        <select
                                                            className="activities-filter-select"
                                                            value={approvalProjectFilter}
                                                            onChange={e => {
                                                                setApprovalProjectFilter(e.target.value);
                                                                setApprovalPage(1);
                                                            }}
                                                        >
                                                            <option value="all">All Projects</option>
                                                            {approvalProjects.map(p => (
                                                                <option key={p.id} value={p.id}>
                                                                    {p.projectCode ? `${p.projectCode} - ` : ""}{p.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </>
                                                )}

                                                {approvalStages.length > 0 && (
                                                    <>
                                                        <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "6px 0" }} />
                                                        <h5 className="activities-filter-section-title">Stage</h5>
                                                        <select
                                                            className="activities-filter-select"
                                                            value={approvalStageFilter}
                                                            onChange={e => {
                                                                setApprovalStageFilter(e.target.value);
                                                                setApprovalPage(1);
                                                            }}
                                                        >
                                                            <option value="all">All Stages</option>
                                                            {approvalStages.map(s => (
                                                                <option key={s.id} value={s.id}>
                                                                    {s.name}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        className="activities-new-stage-btn activities-new-approval-btn"
                                        onClick={() => {
                                            setApprovalDetail(null);
                                            setApprovalForm(blankApproval);
                                            setApprovalAttachments([]);
                                            setApprovalError("");
                                            setCreateApproval(true);
                                        }}
                                    >
                                        <Plus size={16} />
                                        <span>New Approval</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    {activeTab === "stages" && (
                        <section className="activities-panel activities-stages-view" style={{ background: "transparent", border: 0, padding: 0, boxShadow: "none", width: "100%" }}>
                            {loadingStages || loadingProjects ? (
                                <div className="activities-stages-outer-frame">
                                    <div className="activities-stages-board">
                                        {[1, 2, 3, 4].map(idx => (
                                            <div key={idx} className="activities-stage-column">
                                                <div className="activities-skeleton-card" />
                                                <div className="activities-skeleton-column" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : stages.length === 0 ? (
                                <div className="activities-empty-state-card">
                                    <LayoutList size={48} color="var(--text-muted)" />
                                    <h3 className="activities-empty-state-title">No stages yet</h3>
                                    <p className="activities-empty-state-text">
                                        Create stages to organize projects and track your team's workflow.
                                    </p>
                                    <button
                                        type="button"
                                        className="activities-new-stage-btn"
                                        onClick={() => {
                                            setStageError("");
                                            setStageForm(blankStage);
                                            setEditStage(null);
                                            setCreateStage(true);
                                        }}
                                    >
                                        <Plus size={16} />
                                        <span>Create your first stage</span>
                                    </button>
                                </div>
                            ) : filteredStages.length === 0 ? (
                                <div className="activities-empty-state-card">
                                    <Search size={48} color="var(--text-muted)" />
                                    <h3 className="activities-empty-state-title">No stages match your search</h3>
                                    <p className="activities-empty-state-text">
                                        No stages found matching "{stageQuery}". Try adjusting your query or resetting filters.
                                    </p>
                                    <button
                                        type="button"
                                        className="activities-modal-cancel-btn"
                                        style={{ marginTop: "8px" }}
                                        onClick={() => {
                                            setStageQuery("");
                                            setStageFilter("all");
                                            setFilterOnlyOverdue(false);
                                            setFilterOnlyPendingApproval(false);
                                        }}
                                    >
                                        Clear search & filters
                                    </button>
                                </div>
                            ) : stageLayout === "list" ? (
                                <StageList
                                    stages={filteredStages}
                                    projectCount={stage => getProjectsForStage(stage).length}
                                    canReorder={filteredStages.length === stages.length}
                                    busy={movingStage}
                                    onMove={moveStage}
                                    onEdit={openEditStage}
                                    onDelete={id => void deleteStage(id)}
                                />
                            ) : (
                                <div className="activities-stages-outer-frame">
                                    <div className="activities-stages-board">
                                        {filteredStages.map(stage => {
                                            const stageProjects = getProjectsForStage(stage);
                                            const countText = `${stageProjects.length} ${stageProjects.length === 1 ? "Project" : "Projects"}`;

                                            return (
                                                <div key={stage.id} className="activities-stage-column">
                                                    {/* Stage Summary Card (Figma Frame 93 / Frame 2147225077) */}
                                                    <div className="activities-stage-summary-card">
                                                        <div className="activities-stage-summary-meta">
                                                            <h3 className="activities-stage-summary-title" title={stage.name}>
                                                                {stage.name}
                                                            </h3>
                                                            <span className="activities-stage-summary-count">
                                                                {countText}
                                                            </span>
                                                        </div>
                                                        <div className="activities-stage-summary-actions">
                                                            <button
                                                                type="button"
                                                                className="activities-stage-icon-btn"
                                                                title={`Add task to ${stage.name}`}
                                                                aria-label={`Add task to ${stage.name}`}
                                                                onClick={() => {
                                                                    const firstProj = stageProjects[0];
                                                                    setTaskForm({ ...blankTask, stageId: stage.id, projectId: firstProj?.id || "" });
                                                                    setCreateTask(true);
                                                                }}
                                                            >
                                                                <Plus size={16} />
                                                            </button>
                                                            <div style={{ position: "relative" }}>
                                                                <button
                                                                    type="button"
                                                                    className="activities-stage-icon-btn"
                                                                    title="Stage options"
                                                                    aria-label="Stage options"
                                                                    onClick={e => {
                                                                        e.stopPropagation();
                                                                        setStageMenu(stageMenu === stage.id ? null : stage.id);
                                                                    }}
                                                                >
                                                                    <MoreVertical size={16} />
                                                                </button>
                                                                {stageMenu === stage.id && (
                                                                    <ActionMenu>
                                                                      <div
                                                                          className="activities-stage-menu"
                                                                          onClick={e => e.stopPropagation()}
                                                                      >
                                                                          <button
                                                                              type="button"
                                                                              className="activities-menu-item"
                                                                              onClick={() => {
                                                                                  setEditStage(stage);
                                                                                  setStageForm({
                                                                                      name: stage.name,
                                                                                      color: stage.color || "#2563eb",
                                                                                      terminalType: stage.terminalType || ""
                                                                                  });
                                                                                  setStageError("");
                                                                                  setStageMenu(null);
                                                                                  setCreateStage(true);
                                                                              }}
                                                                          >
                                                                              <Edit3 size={14} /> Edit Stage
                                                                          </button>
                                                                          <button
                                                                              type="button"
                                                                              className="activities-menu-item danger"
                                                                              onClick={() => {
                                                                                  setStageMenu(null);
                                                                                  void deleteStage(stage.id);
                                                                              }}
                                                                          >
                                                                              <Trash2 size={14} /> Delete Stage
                                                                          </button>
                                                                      </div>
                                                                    </ActionMenu>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Stage Column Body (Figma Frame 93 / Frame 2147225083) */}
                                                    <div
                                                        className="activities-stage-column-body"
                                                        data-drag-over={dragOverStageId === stage.id ? "true" : "false"}
                                                        onDragOver={(e) => {
                                                            e.preventDefault();
                                                            e.dataTransfer.dropEffect = "move";
                                                            if (dragOverStageId !== stage.id) {
                                                                setDragOverStageId(stage.id);
                                                            }
                                                        }}
                                                        onDragLeave={(e) => {
                                                            if (e.currentTarget === e.target) {
                                                                setDragOverStageId(null);
                                                            }
                                                        }}
                                                        onDrop={(e) => {
                                                            e.preventDefault();
                                                            setDragOverStageId(null);
                                                            setDraggedProjectId(null);
                                                            try {
                                                                const rawData = e.dataTransfer.getData("text/plain");
                                                                let pId = "";
                                                                if (rawData) {
                                                                    try {
                                                                        const parsed = JSON.parse(rawData);
                                                                        pId = parsed.projectId || "";
                                                                    } catch {
                                                                        pId = rawData;
                                                                    }
                                                                }
                                                                if (!pId && draggedProjectId) pId = draggedProjectId;
                                                                if (!pId) return;

                                                                const proj = projects.find(p => p.id === pId);
                                                                if (!proj) return;
                                                                void moveProjectToStage(proj, stage);
                                                            } catch {}
                                                        }}
                                                    >
                                                        {stageProjects.length === 0 ? (
                                                            <div className="activities-stage-column-empty">
                                                                No projects in this stage
                                                            </div>
                                                        ) : (
                                                            stageProjects.map(proj => {
                                                                const overdueCount = tasks.filter(
                                                                    t => t.projectId === proj.id && t.stageId === stage.id && isOverdue(t.dueDate, t.status, "task")
                                                                ).length;

                                                                const pendingCount = approvals.filter(
                                                                    a => a.projectId === proj.id && a.stageId === stage.id && ["draft", "sent", "in_review"].includes(a.status)
                                                                ).length;

                                                                const dueText = formatCardDate(proj.targetCompletionDate);
                                                                const budgetVal = proj.approvedBudget ?? proj.projectValue;
                                                                const assigneeName = proj.designerName || "Unassigned";
                                                                const initials = getInitials(assigneeName);

                                                                return (
                                                                    <div
                                                                        key={proj.id}
                                                                        className="activities-project-card"
                                                                        data-dragging={draggedProjectId === proj.id ? "true" : "false"}
                                                                        draggable={true}
                                                                        onDragStart={(e) => {
                                                                            e.stopPropagation();
                                                                            setDraggedProjectId(proj.id);
                                                                            e.dataTransfer.effectAllowed = "move";
                                                                            e.dataTransfer.setData("text/plain", JSON.stringify({ projectId: proj.id, sourceStageId: stage.id }));
                                                                        }}
                                                                        onDragEnd={() => {
                                                                            setDraggedProjectId(null);
                                                                            setDragOverStageId(null);
                                                                        }}
                                                                        onClick={() => router.push(`/projects`)}
                                                                    >
                                                                        {/* Top Row: Code + Due Date (Figma Frame 2147225457) */}
                                                                        <div className="activities-card-top-row">
                                                                            <span className="activities-card-project-code">
                                                                                {proj.projectCode || "—"}
                                                                            </span>
                                                                            <span className="activities-card-due-date">
                                                                                <Calendar size={13} />
                                                                                Due {dueText}
                                                                            </span>
                                                                        </div>

                                                                        {/* Mid Row: Titles on Left, Amount on Right (Figma Frame 2147225459) */}
                                                                        <div className="activities-card-mid-row">
                                                                            <div className="activities-card-titles-col">
                                                                                <h4 className="activities-card-project-name" title={proj.name}>
                                                                                    {proj.name}
                                                                                </h4>
                                                                                <span className="activities-card-client-name" title={proj.clientName || ""}>
                                                                                    {proj.clientName || "—"}
                                                                                </span>
                                                                            </div>
                                                                            <span className="activities-card-amount">
                                                                                {budgetVal != null ? money(budgetVal) : "—"}
                                                                            </span>
                                                                        </div>

                                                                        {/* Badges row if any (Figma Frame 2147225076) */}
                                                                        {(overdueCount > 0 || pendingCount > 0) && (
                                                                            <div className="activities-card-badges-row">
                                                                                {overdueCount > 0 && (
                                                                                    <span className="activities-card-badge overdue">
                                                                                        {overdueCount} overdue task{overdueCount !== 1 ? "s" : ""}
                                                                                    </span>
                                                                                )}
                                                                                {pendingCount > 0 && (
                                                                                    <span className="activities-card-badge pending">
                                                                                        {pendingCount} pending approval{pendingCount !== 1 ? "s" : ""}
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                        )}

                                                                        {/* Divider (Figma Rectangle 40) */}
                                                                        <hr className="activities-card-divider" />

                                                                        {/* Footer: Assignee + Menu (Figma Frame 2147225074) */}
                                                                        <div className="activities-card-footer" onClick={e => e.stopPropagation()}>
                                                                            <div className="activities-card-assignee-group">
                                                                                <div className="activities-card-avatar">
                                                                                    {initials}
                                                                                </div>
                                                                                <span className="activities-card-assignee-name" title={assigneeName}>
                                                                                    {assigneeName}
                                                                                </span>
                                                                            </div>

                                                                            <div style={{ position: "relative" }}>
                                                                                <button
                                                                                    type="button"
                                                                                    className="activities-card-menu-btn"
                                                                                    onClick={e => {
                                                                                        e.stopPropagation();
                                                                                        setCardMenu(cardMenu === proj.id ? null : proj.id);
                                                                                    }}
                                                                                    aria-label="Project actions"
                                                                                >
                                                                                    <MoreHorizontal size={16} />
                                                                                </button>

                                                                                {cardMenu === proj.id && (
                                                                                    <ActionMenu>
                                                                                      <div
                                                                                          className="activities-action-menu"
                                                                                          onClick={e => e.stopPropagation()}
                                                                                      >
                                                                                          <button
                                                                                              type="button"
                                                                                              className="activities-menu-item"
                                                                                              onClick={() => {
                                                                                                  setCardMenu(null);
                                                                                                  router.push(`/projects`);
                                                                                              }}
                                                                                          >
                                                                                              View Project
                                                                                          </button>
                                                                                          <button
                                                                                              type="button"
                                                                                              className="activities-menu-item"
                                                                                              onClick={() => {
                                                                                                  setCardMenu(null);
                                                                                                  setTaskForm({ ...blankTask, projectId: proj.id, stageId: stage.id });
                                                                                                  setCreateTask(true);
                                                                                              }}
                                                                                          >
                                                                                              Add Task
                                                                                          </button>
                                                                                          <button
                                                                                              type="button"
                                                                                              className="activities-menu-item"
                                                                                              onClick={() => {
                                                                                                  setCardMenu(null);
                                                                                                  setApprovalForm({ ...blankApproval, projectId: proj.id, stageId: stage.id });
                                                                                                  setCreateApproval(true);
                                                                                              }}
                                                                                          >
                                                                                              Add Approval
                                                                                          </button>
                                                                                          <hr style={{ border: 0, borderTop: "1px solid var(--border-default)", margin: "2px 0" }} />
                                                                                          <div className="activities-menu-header">
                                                                                              MOVE TO STAGE
                                                                                          </div>
                                                                                          {stages.filter(s => s.id !== stage.id).map(targetStage => (
                                                                                              <button
                                                                                                  key={targetStage.id}
                                                                                                  type="button"
                                                                                                  className="activities-menu-item"
                                                                                                  onClick={() => {
                                                                                                      setCardMenu(null);
                                                                                                      void moveProjectToStage(proj, targetStage);
                                                                                                  }}
                                                                                              >
                                                                                                  → {targetStage.name}
                                                                                              </button>
                                                                                          ))}
                                                                                      </div>
                                                                                    </ActionMenu>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </section>
                    )}

                    {activeTab === "tasks" && (
                        <section className="activities-panel activities-tasks-view activities-tasks-content" style={{ background: "transparent", border: 0, padding: 0, boxShadow: "none", width: "100%", maxWidth: "none" }}>
                            {/* 4 Dynamic KPI Cards (Figma Frame 2147225138) */}
                            <div className="activities-tasks-kpi-grid tasks-kpi-grid">
                                {loadingTasks && tasks.length === 0 ? (
                                    <>
                                        <div className="activities-tasks-kpi-card activities-kpi-skeleton-card tasks-kpi-card" />
                                        <div className="activities-tasks-kpi-card activities-kpi-skeleton-card tasks-kpi-card" />
                                        <div className="activities-tasks-kpi-card activities-kpi-skeleton-card tasks-kpi-card" />
                                        <div className="activities-tasks-kpi-card activities-kpi-skeleton-card tasks-kpi-card" />
                                    </>
                                ) : (
                                    <>
                                        <div className="activities-tasks-kpi-card tasks-kpi-card">
                                            <span className="activities-tasks-kpi-title tasks-kpi-title">Total Tasks</span>
                                            <span className="activities-tasks-kpi-value tasks-kpi-value">{kpiStats.total}</span>
                                            {kpiStats.addedYesterday > 0 && (
                                                <div className="activities-tasks-kpi-trend positive tasks-kpi-trend">
                                                    <span>+{kpiStats.addedYesterday} Added Yesterday</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="activities-tasks-kpi-card tasks-kpi-card">
                                            <span className="activities-tasks-kpi-title tasks-kpi-title">Overdue</span>
                                            <span className="activities-tasks-kpi-value tasks-kpi-value">{kpiStats.overdue}</span>
                                            {kpiStats.overdue > 0 ? (
                                                <div className="activities-tasks-kpi-trend negative tasks-kpi-trend">
                                                    <AlertTriangle size={14} />
                                                    <span>Requires attention</span>
                                                </div>
                                            ) : (
                                                <div className="activities-tasks-kpi-trend positive tasks-kpi-trend">
                                                    <CheckCircle size={14} />
                                                    <span>All on track</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="activities-tasks-kpi-card tasks-kpi-card">
                                            <span className="activities-tasks-kpi-title tasks-kpi-title">In-Progress</span>
                                            <span className="activities-tasks-kpi-value tasks-kpi-value">{kpiStats.inProgress}</span>
                                        </div>
                                        <div className="activities-tasks-kpi-card tasks-kpi-card">
                                            <span className="activities-tasks-kpi-title tasks-kpi-title">Completed</span>
                                            <span className="activities-tasks-kpi-value tasks-kpi-value">{kpiStats.completed}</span>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Bulk Actions Bar */}
                            <BulkActionBar
                                count={selectedTaskIds.length}
                                noun="task"
                                onClear={() => setSelectedTaskIds([])}
                                actions={[
                                    { label: "Mark as Completed", icon: <CheckCircle size={14} />, onClick: handleBulkComplete },
                                    { label: "Delete Selected", icon: <Trash2 size={14} />, onClick: handleBulkDelete, danger: true },
                                ]}
                            />

                            {/* Tasks Table Frame (Figma Frame 2147225072) */}
                            <div className="activities-tasks-table-frame tasks-table-card">
                                {loadingTasks && tasks.length === 0 ? (
                                    <LoadingSkeleton />
                                ) : tasks.length === 0 ? (
                                    <div className="tes">
                                        <BoqEmptyIllustration />
                                        <h4 className="tes-title">No Tasks found</h4>
                                        <p className="tes-sub">
                                            Get started by adding tasks to track your team's deliverables across projects and stages.
                                        </p>
                                        <button
                                            type="button"
                                            className="activities-new-stage-btn"
                                            onClick={() => {
                                                setTaskDetail(null);
                                                setTaskForm(blankTask);
                                                setTaskAttachments([]);
                                                setTaskError("");
                                                setCreateTask(true);
                                            }}
                                        >
                                            <Plus size={16} />
                                            <span>Create First Task</span>
                                        </button>
                                    </div>
                                ) : (
                                    <>
                                        <div className="activities-tasks-table-wrap tasks-table-wrap">
                                            <table className="activities-tasks-table tasks-table">
                                                <colgroup>
                                                    <col className="col-checkbox" />
                                                    <col className="col-task" />
                                                    <col className="col-project" />
                                                    <col className="col-stage" />
                                                    <col className="col-assignee" />
                                                    <col className="col-duedate" />
                                                    <col className="col-priority" />
                                                    <col className="col-status" />
                                                    <col className="col-updated" />
                                                    <col className="col-actions" />
                                                </colgroup>
                                                <thead>
                                                    <tr>
                                                        <th className="col-checkbox" style={{ textAlign: "center" }}>
                                                            <input
                                                                type="checkbox"
                                                                className="activities-task-checkbox tasks-checkbox"
                                                                checked={paginatedTasks.length > 0 && paginatedTasks.every(t => selectedTaskIds.includes(t.id))}
                                                                onChange={toggleSelectAll}
                                                                aria-label="Select all tasks"
                                                            />
                                                        </th>
                                                        <th style={{ width: "234px" }}>TASK</th>
                                                        <th style={{ width: "175px" }}>PROJECT</th>
                                                        <th style={{ width: "115px" }}>STAGE</th>
                                                        <th style={{ width: "175px" }}>ASSIGNED TO</th>
                                                        <th style={{ width: "148px" }}>DUE DATE</th>
                                                        <th style={{ width: "84px" }}>PRIORITY</th>
                                                        <th style={{ width: "122px" }}>STATUS</th>
                                                        <th style={{ width: "130px" }}>UPDATED</th>
                                                        <th className="col-actions" style={{ width: "50px" }} />
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {paginatedTasks.length > 0 ? (
                                                        paginatedTasks.map(t => <TaskRow key={t.id} task={t} />)
                                                    ) : (
                                                        <tr>
                                                            <td colSpan={10} style={{ padding: 0 }}>
                                                                <TableEmptyState
                                                                    compact
                                                                    title="No Tasks found"
                                                                    text="No tasks match your current search query or active filter selections."
                                                                    action={
                                                                        <button
                                                                        type="button"
                                                                        className="activities-filter-reset-btn"
                                                                        style={{ margin: "0 auto", padding: "8px 16px" }}
                                                                        onClick={resetTaskFilters}
                                                                    >
                                                                        Clear All Filters
                                                                    </button>
                                                                    }
                                                                />
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Table Footer with dynamic count and pagination (Figma Frame 2147225166) */}
                                        <div className="activities-tasks-pagination-bar tasks-table-footer">
                                            <div className="activities-tasks-total-text">
                                                Total Tasks: {filteredTasks.length}
                                            </div>
                                            <div className="activities-tasks-pages-wrap tasks-pagination">
                                                <button
                                                    type="button"
                                                    className="activities-tasks-page-btn tasks-page-btn"
                                                    disabled={taskPage <= 1}
                                                    onClick={() => setTaskPage(p => Math.max(1, p - 1))}
                                                    aria-label="Previous page"
                                                >
                                                    <ChevronLeft size={16} />
                                                </button>
                                                {Array.from({ length: totalTaskPages }, (_, i) => i + 1).slice(
                                                    Math.max(0, Math.min(taskPage - 3, totalTaskPages - 5)),
                                                    Math.max(5, Math.min(taskPage + 2, totalTaskPages))
                                                ).map(pageNum => (
                                                    <button
                                                        key={pageNum}
                                                        type="button"
                                                        className={`activities-tasks-page-btn tasks-page-btn ${pageNum === taskPage ? "active" : ""}`}
                                                        onClick={() => setTaskPage(pageNum)}
                                                    >
                                                        {pageNum}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    className="activities-tasks-page-btn tasks-page-btn"
                                                    disabled={taskPage >= totalTaskPages}
                                                    onClick={() => setTaskPage(p => Math.min(totalTaskPages, p + 1))}
                                                    aria-label="Next page"
                                                >
                                                    <ChevronRight size={16} />
                                                </button>
                                            </div>
                                            <div className="activities-tasks-page-size-wrap tasks-page-size">
                                                <span className="activities-tasks-page-size-label">Show per Page:</span>
                                                <select
                                                    className="activities-tasks-page-size-select"
                                                    value={taskPageSize}
                                                    onChange={e => {
                                                        setTaskPageSize(Number(e.target.value));
                                                        setTaskPage(1);
                                                    }}
                                                >
                                                    <option value={10}>10</option>
                                                    <option value={20}>20</option>
                                                    <option value={50}>50</option>
                                                </select>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </section>
                    )}

                    {activeTab === "approvals" && (
                        <section className="activities-panel" style={{ background: "transparent", border: 0, padding: 0, boxShadow: "none", width: "100%" }}>
                            {/* 4 Dynamic KPI Cards (Figma Frame 2147225138) */}
                            <div className="activities-tasks-kpi-grid tasks-kpi-grid">
                                <div className="activities-tasks-kpi-card tasks-kpi-card">
                                    <span className="activities-tasks-kpi-title tasks-kpi-title">Total Approvals</span>
                                    <span className="activities-tasks-kpi-value tasks-kpi-value">{approvalKpiStats.total}</span>
                                    <span className={`activities-tasks-kpi-trend tasks-kpi-trend ${approvalChanges.total < 0 ? "negative" : "positive"}`}>
                                        {approvalChanges.total < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                                        <span>{signed(approvalChanges.total)} new vs last month</span>
                                    </span>
                                </div>
                                <div className="activities-tasks-kpi-card tasks-kpi-card">
                                    <span className="activities-tasks-kpi-title tasks-kpi-title">Overdue</span>
                                    <span className="activities-tasks-kpi-value tasks-kpi-value">{approvalKpiStats.overdue}</span>
                                    <span className={`activities-tasks-kpi-trend tasks-kpi-trend ${approvalChanges.overdue > 0 ? "negative" : "positive"}`}>
                                        {approvalChanges.overdue < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                                        <span>{signed(approvalChanges.overdue)} missed vs last month</span>
                                    </span>
                                </div>
                                <div className="activities-tasks-kpi-card tasks-kpi-card">
                                    <span className="activities-tasks-kpi-title tasks-kpi-title">In-Review</span>
                                    <span className="activities-tasks-kpi-value tasks-kpi-value">{approvalKpiStats.inReview}</span>
                                    <span className={`activities-tasks-kpi-trend tasks-kpi-trend ${approvalChanges.inReview < 0 ? "negative" : "positive"}`}>
                                        {approvalChanges.inReview < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                                        <span>{signed(approvalChanges.inReview)} new vs yesterday</span>
                                    </span>
                                </div>
                                <div className="activities-tasks-kpi-card tasks-kpi-card">
                                    <span className="activities-tasks-kpi-title tasks-kpi-title">Approved</span>
                                    <span className="activities-tasks-kpi-value tasks-kpi-value">{approvalKpiStats.approved}</span>
                                    <span className={`activities-tasks-kpi-trend tasks-kpi-trend ${approvalChanges.approved < 0 ? "negative" : "positive"}`}>
                                        {approvalChanges.approved < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
                                        <span>{signed(approvalChanges.approved)} vs last month</span>
                                    </span>
                                </div>
                            </div>

                            {/* Approvals Table Card (Figma Frame 2147225067) */}
                            <div className="activities-tasks-table-frame tasks-table-card activities-approvals-table-frame">
                                {loadingApprovals && approvals.length === 0 ? (
                                    <div className="activities-tasks-table-wrap tasks-table-wrap">
                                        <table className="activities-tasks-table tasks-table activities-approvals-table">
                                            <thead>
                                                <tr>
                                                    <th>APPROVAL NAME</th>
                                                    <th>PROJECT</th>
                                                    <th>STAGE</th>
                                                    <th>APPROVER</th>
                                                    <th>STATUS</th>
                                                    <th>DUE DATE</th>
                                                    <th>REQUESTED BY</th>
                                                    <th>REQUESTED DATE</th>
                                                    <th style={{ width: "50px" }} />
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {[1, 2, 3, 4, 5].map(idx => (
                                                    <tr key={idx} className="skeleton-row">
                                                        <td colSpan={9} style={{ padding: "16px" }}>
                                                            <div className="activities-task-skeleton-bar" style={{ width: `${60 + (idx % 4) * 10}%`, height: "14px", background: "color-mix(in srgb, var(--x-bg-e2e8f0) 60%, transparent)", borderRadius: "4px" }} />
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <>
                                        <div className="activities-tasks-table-wrap tasks-table-wrap">
                                            <table className="activities-tasks-table tasks-table activities-approvals-table">
                                                <colgroup>
                                                    <col className="col-approval-name" />
                                                    <col className="col-approval-project" />
                                                    <col className="col-approval-stage" />
                                                    <col className="col-approval-approver" />
                                                    <col className="col-approval-status" />
                                                    <col className="col-approval-duedate" />
                                                    <col className="col-approval-requester" />
                                                    <col className="col-approval-date" />
                                                    <col className="col-approval-actions" />
                                                </colgroup>
                                                <thead>
                                                    <tr>
                                                        <th className="col-approval-name">
                                                            <button
                                                                type="button"
                                                                className="activities-tasks-th-sortable"
                                                                onClick={() => toggleApprovalSort("name")}
                                                            >
                                                                <span className="activities-tasks-th-content">
                                                                    APPROVAL NAME
                                                                    {approvalSortField === "name" ? (
                                                                        approvalSortDirection === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                                                                    ) : (
                                                                        <ChevronsUpDown size={14} />
                                                                    )}
                                                                </span>
                                                            </button>
                                                        </th>
                                                        <th className="col-approval-project">
                                                            <button
                                                                type="button"
                                                                className="activities-tasks-th-sortable"
                                                                onClick={() => toggleApprovalSort("project")}
                                                            >
                                                                <span className="activities-tasks-th-content">
                                                                    PROJECT
                                                                    {approvalSortField === "project" ? (
                                                                        approvalSortDirection === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                                                                    ) : (
                                                                        <ChevronsUpDown size={14} />
                                                                    )}
                                                                </span>
                                                            </button>
                                                        </th>
                                                        <th className="col-approval-stage">STAGE</th>
                                                        <th className="col-approval-approver">APPROVER</th>
                                                        <th className="col-approval-status">
                                                            <button
                                                                type="button"
                                                                className="activities-tasks-th-sortable"
                                                                onClick={() => toggleApprovalSort("status")}
                                                            >
                                                                <span className="activities-tasks-th-content">
                                                                    STATUS
                                                                    {approvalSortField === "status" ? (
                                                                        approvalSortDirection === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                                                                    ) : (
                                                                        <ChevronsUpDown size={14} />
                                                                    )}
                                                                </span>
                                                            </button>
                                                        </th>
                                                        <th className="col-approval-duedate">
                                                            <button
                                                                type="button"
                                                                className="activities-tasks-th-sortable"
                                                                onClick={() => toggleApprovalSort("dueDate")}
                                                            >
                                                                <span className="activities-tasks-th-content">
                                                                    DUE DATE
                                                                    {approvalSortField === "dueDate" ? (
                                                                        approvalSortDirection === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                                                                    ) : (
                                                                        <ChevronsUpDown size={14} />
                                                                    )}
                                                                </span>
                                                            </button>
                                                        </th>
                                                        <th className="col-approval-requester">REQUESTED BY</th>
                                                        <th className="col-approval-date">
                                                            <button
                                                                type="button"
                                                                className="activities-tasks-th-sortable"
                                                                onClick={() => toggleApprovalSort("requestedAt")}
                                                            >
                                                                <span className="activities-tasks-th-content">
                                                                    REQUESTED DATE
                                                                    {approvalSortField === "requestedAt" ? (
                                                                        approvalSortDirection === "asc" ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                                                                    ) : (
                                                                        <ChevronsUpDown size={14} />
                                                                    )}
                                                                </span>
                                                            </button>
                                                        </th>
                                                        <th className="col-approval-actions" style={{ textAlign: "center" }} />
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {paginatedApprovals.length > 0 ? (
                                                        paginatedApprovals.map(a => <ApprovalRow key={a.id} approval={a} />)
                                                    ) : (
                                                        <tr>
                                                            <td colSpan={9} style={{ padding: 0 }}>
                                                                <TableEmptyState
                                                                    compact
                                                                    title="No Approvals found"
                                                                    text="No approvals match your current search query or active filter selections."
                                                                    action={
                                                                        hasActiveApprovalFilters && (
                                                                        <button
                                                                            type="button"
                                                                            className="activities-filter-reset-btn"
                                                                            style={{ margin: "0 auto", padding: "8px 16px" }}
                                                                            onClick={resetApprovalFilters}
                                                                        >
                                                                            Clear All Filters
                                                                        </button>
                                                                    )
                                                                    }
                                                                />
                                                            </td>
                                                        </tr>
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* Table Footer with dynamic count and pagination (Figma Frame 2147225166) */}
                                        <div className="activities-tasks-pagination-bar tasks-table-footer">
                                            <div className="activities-tasks-total-text">
                                                Total Approvals: {filteredApprovals.length}
                                            </div>
                                            <div className="activities-tasks-pages-wrap tasks-pagination">
                                                <button
                                                    type="button"
                                                    className="activities-tasks-page-btn tasks-page-btn"
                                                    disabled={approvalPage <= 1}
                                                    onClick={() => setApprovalPage(p => Math.max(1, p - 1))}
                                                    aria-label="Previous page"
                                                >
                                                    <ChevronLeft size={16} />
                                                </button>
                                                {Array.from({ length: totalApprovalPages }, (_, i) => i + 1).slice(
                                                    Math.max(0, Math.min(approvalPage - 3, totalApprovalPages - 5)),
                                                    Math.max(5, Math.min(approvalPage + 2, totalApprovalPages))
                                                ).map(pageNum => (
                                                    <button
                                                        key={pageNum}
                                                        type="button"
                                                        className={`activities-tasks-page-btn tasks-page-btn ${pageNum === approvalPage ? "active" : ""}`}
                                                        onClick={() => setApprovalPage(pageNum)}
                                                    >
                                                        {pageNum}
                                                    </button>
                                                ))}
                                                <button
                                                    type="button"
                                                    className="activities-tasks-page-btn tasks-page-btn"
                                                    disabled={approvalPage >= totalApprovalPages}
                                                    onClick={() => setApprovalPage(p => Math.min(totalApprovalPages, p + 1))}
                                                    aria-label="Next page"
                                                >
                                                    <ChevronRight size={16} />
                                                </button>
                                            </div>
                                            <div className="activities-tasks-page-size-wrap tasks-page-size">
                                                <span className="activities-tasks-page-size-label">Show per Page:</span>
                                                <select
                                                    className="activities-tasks-page-size-select"
                                                    value={approvalPageSize}
                                                    onChange={e => {
                                                        setApprovalPageSize(Number(e.target.value));
                                                        setApprovalPage(1);
                                                    }}
                                                >
                                                    <option value={10}>10</option>
                                                    <option value={20}>20</option>
                                                    <option value={50}>50</option>
                                                </select>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </section>
                    )}

                    {TaskDetailDrawer()}
                    {ApprovalDetailDrawer()}
                    {StageModal()}
                    {TaskModal()}
                    {ApprovalModal()}
                </section>
            </div>
        </main>
    );
}
