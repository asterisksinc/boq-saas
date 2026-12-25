"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  AlertCircle,
  Building2,
  FileText,
  Layers,
  Palette,
  Briefcase,
  GitBranch,
  Phone,
  Sliders,
} from "lucide-react";
import type {
  ImageCropSettings,
  MoodBoard,
  MoodBoardCategory,
  MoodBoardDefaults,
  MoodBoardImage,
  MoodBoardPdfSettings,
  MoodBoardPresentationData,
  MoodBoardStatus,
  MoodBoardTemplate,
  MoodBoardTemplateLayout,
  MoodBoardThemeMode,
} from "@/lib/mood-boards/types";
import { moodBoardRepository } from "@/lib/mood-boards/repository";
import {
  saveDraftMoodBoard,
  loadDraftMoodBoard,
  clearDraftMoodBoard,
} from "@/lib/mood-boards/storage";
import { generateId } from "@/lib/mood-boards/helpers";
import {
  countPdfImages,
  createNewBoardPresentation,
  mergeProjectRooms,
  nextBoardStatus,
} from "@/lib/mood-boards/flow";
import {
  collectAllBoardImages,
  normalizeMoodBoard,
} from "@/lib/mood-boards/presentation";
import { downloadMoodBoardPdf } from "@/lib/mood-boards/export-service";
import MoodBoardActionBar from "./MoodBoardActionBar";
import MoodBoardBasicDetails from "./MoodBoardBasicDetails";
import MoodBoardCategories from "./MoodBoardCategories";
import MoodBoardPreview from "./MoodBoardPreview";
import MoodBoardReviewStep from "./MoodBoardReviewStep";
import MoodBoardCompleteStep from "./MoodBoardCompleteStep";
import UnsavedChangesDialog from "./UnsavedChangesDialog";
import MoodBoardPdfPreviewModal from "./MoodBoardPdfPreviewModal";
import AboutStudioSectionEditor from "./sections/AboutStudioSectionEditor";
import MaterialsSectionEditor from "./sections/MaterialsSectionEditor";
import ServicesSectionEditor from "./sections/ServicesSectionEditor";
import DesignProcessSectionEditor from "./sections/DesignProcessSectionEditor";
import ContactSectionEditor from "./sections/ContactSectionEditor";
import PdfSettingsSectionEditor from "./sections/PdfSettingsSectionEditor";
import type { EditImageMetaPayload } from "./EditImageTitleModal";

export type EditorSectionKey =
  | "general"
  | "aboutStudio"
  | "rooms"
  | "materials"
  | "services"
  | "designProcess"
  | "contact"
  | "pdfSettings";

export interface CreateMoodBoardEditorProps {
  initialTemplate?: MoodBoardTemplate | null;
  mode?: "blank" | "template";
  /** Set when the board is started from a project or a lead. */
  initialProjectId?: string;
  initialLeadId?: string;
  existingMoodBoard?: MoodBoard | null;
  onSaved?: (saved: MoodBoard) => void;
  onCancelOverride?: () => void;
}

type ProjectOption = MoodBoardDefaults["projects"][number];

const UNTITLED_NAME = "Untitled Moodboard";
const AUTOSAVE_DELAY_MS = 1200;

const OPTIONAL_PAGES: Partial<
  Record<
    EditorSectionKey,
    keyof Pick<
      MoodBoardPdfSettings,
      "includeAboutStudio" | "includeServices" | "includeDesignProcess" | "includeContact"
    >
  >
> = {
  aboutStudio: "includeAboutStudio",
  services: "includeServices",
  designProcess: "includeDesignProcess",
  contact: "includeContact",
};

const isSavedBoardId = (id?: string) => Boolean(id && id !== "draft");

/** The unfinished moodboard this person left in this browser, if it fits where they are now. */
function findDraft(
  defaults: MoodBoardDefaults,
  wantedProjectId?: string
): Partial<MoodBoard> | null {
  if (!defaults.draftScope) return null;
  let draft = loadDraftMoodBoard<Partial<MoodBoard>>(defaults.draftScope);
  if (!draft) {
    // Older drafts had no owner, so one is adopted only if its project is in this workspace.
    const shared = loadDraftMoodBoard<Partial<MoodBoard>>();
    if (shared && defaults.projects.some((p) => p.id === shared.projectId)) {
      if (saveDraftMoodBoard(shared, defaults.draftScope)) clearDraftMoodBoard();
      draft = shared;
    }
  }
  if (!draft) return null;
  return !wantedProjectId || draft.projectId === wantedProjectId ? draft : null;
}

export default function CreateMoodBoardEditor({
  initialTemplate = null,
  mode = "blank",
  initialProjectId,
  initialLeadId,
  existingMoodBoard = null,
  onSaved,
  onCancelOverride,
}: CreateMoodBoardEditorProps) {
  const router = useRouter();
  const isEditMode = Boolean(existingMoodBoard?.id);

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [activeSection, setActiveSection] = useState<EditorSectionKey>("general");
  const [defaults, setDefaults] = useState<MoodBoardDefaults | null>(null);

  const normalizedExisting = useMemo(
    () => (existingMoodBoard ? normalizeMoodBoard(existingMoodBoard) : null),
    [existingMoodBoard]
  );

  // Core Form State
  const [savedBoardId, setSavedBoardId] = useState<string | undefined>(
    normalizedExisting?.id
  );
  const [name, setName] = useState(
    normalizedExisting?.name || (initialTemplate ? `${initialTemplate.name} Concept` : "")
  );
  const [projectId, setProjectId] = useState(
    normalizedExisting?.projectId || ""
  );
  const [customProjectName, setCustomProjectName] = useState(
    normalizedExisting?.projectName || ""
  );
  const [clientId, setClientId] = useState(
    normalizedExisting?.clientId || ""
  );
  const [customClientName, setCustomClientName] = useState(
    normalizedExisting?.clientName || ""
  );
  const [leadId, setLeadId] = useState(
    normalizedExisting?.leadId || initialLeadId || ""
  );
  const [description, setDescription] = useState(
    normalizedExisting?.description || initialTemplate?.description || ""
  );
  const [selectedTemplate, setSelectedTemplate] = useState<MoodBoardTemplateLayout>(
    (normalizedExisting?.selectedTemplate as MoodBoardTemplateLayout) || "grid-4x4"
  );

  const [categories, setCategories] = useState<MoodBoardCategory[]>(() => {
    if (normalizedExisting?.categories && normalizedExisting.categories.length > 0) {
      return normalizedExisting.categories;
    }
    if (initialTemplate && initialTemplate.images && initialTemplate.images.length > 0) {
      return [
        {
          id: "cat-template-primary",
          name: initialTemplate.category || "Design Palette",
          expanded: true,
          imageCount: initialTemplate.images.length,
          images: initialTemplate.images.map((img, idx) => ({
            ...img,
            title: img.title || img.name,
            position: idx,
          })),
          position: 0,
          layoutType: "layout-a",
          includeInPdf: true,
        },
      ];
    }
    return [];
  });

  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    categories[0]?.id || ""
  );
  const [coverImage, setCoverImage] = useState<string>(
    normalizedExisting?.coverImage || initialTemplate?.coverImage || ""
  );

  const [presentation, setPresentation] = useState<MoodBoardPresentationData>(() =>
    normalizedExisting?.presentation || createNewBoardPresentation()
  );

  const [errors, setErrors] = useState<{
    name?: string;
    project?: string;
    client?: string;
  }>({});

  const [boardStatus, setBoardStatus] = useState<MoodBoardStatus>(
    normalizedExisting?.status || "DRAFT"
  );
  const [roomsState, setRoomsState] = useState<{
    status: "idle" | "loading" | "ready" | "error";
    count: number;
  }>({ status: "idle", count: 0 });
  const [restoredDraft, setRestoredDraft] = useState(false);
  const roomsRequest = useRef(0);

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [isUnsavedOpen, setIsUnsavedOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<string | null>(null);
  const [createdMoodBoard, setCreatedMoodBoard] = useState<MoodBoard | null>(
    normalizedExisting || null
  );
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  // Latest values for work that finishes after a request returns
  const isDirtyRef = useRef(isDirty);
  const categoriesRef = useRef(categories);
  const projectIdRef = useRef(projectId);
  useEffect(() => {
    isDirtyRef.current = isDirty;
    categoriesRef.current = categories;
    projectIdRef.current = projectId;
  }, [isDirty, categories, projectId]);

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((cur) => (cur?.message === message ? null : cur));
      }, 3500);
    },
    []
  );

  /** Fills the board with the chosen project's own rooms, keeping any work already done. */
  const loadProjectRooms = useCallback(async (id: string) => {
    const request = ++roomsRequest.current;
    setRoomsState({ status: "loading", count: 0 });
    try {
      const rooms = await moodBoardRepository.getProjectRooms(id);
      if (request !== roomsRequest.current) return;
      const merged = mergeProjectRooms(categoriesRef.current, rooms);
      setCategories(merged);
      setActiveCategoryId((cur) =>
        merged.some((c) => c.id === cur) ? cur : merged[0]?.id || ""
      );
      setRoomsState({ status: "ready", count: rooms.length });
    } catch {
      if (request === roomsRequest.current) setRoomsState({ status: "error", count: 0 });
    }
  }, []);

  /** Copies a project's details, replacing only values the previous project filled in. */
  const applyProjectDetails = useCallback(
    (project: ProjectOption, previous?: ProjectOption) => {
      const swap = (cur: string | undefined, before?: string | null, next?: string | null) =>
        !cur?.trim() || cur === before ? next || "" : cur;
      setProjectId(project.id);
      setCustomProjectName(project.name);
      setClientId(project.clientName || "");
      setCustomClientName((cur) => swap(cur, previous?.clientName, project.clientName));
      setPresentation((prev) => ({
        ...prev,
        general: {
          ...prev.general,
          projectLocation: swap(prev.general.projectLocation, previous?.location, project.location),
          projectType: swap(prev.general.projectType, previous?.projectType, project.projectType),
          referenceNumber: swap(prev.general.referenceNumber, previous?.projectCode, project.projectCode),
        },
      }));
    },
    []
  );

  // Load workspace defaults once, then the unfinished draft or the project we came from
  useEffect(() => {
    let active = true;
    moodBoardRepository
      .getDefaults()
      .then((defs) => {
        if (!active || !defs) return;
        setDefaults(defs);
        if (isEditMode) return;

        const draft = initialTemplate ? null : findDraft(defs, initialProjectId);
        if (draft && !isDirtyRef.current) {
          if (isSavedBoardId(draft.id)) setSavedBoardId(draft.id);
          setBoardStatus(draft.status || "DRAFT");
          setName(draft.name === UNTITLED_NAME ? "" : draft.name || "");
          setProjectId(draft.projectId || "");
          setCustomProjectName(draft.projectName || "");
          setClientId(draft.clientId || "");
          setCustomClientName(draft.clientName || "");
          setLeadId(draft.leadId || "");
          setDescription(draft.description || "");
          if (draft.selectedTemplate) {
            setSelectedTemplate(draft.selectedTemplate as MoodBoardTemplateLayout);
          }
          if (draft.categories) {
            setCategories(draft.categories);
            setActiveCategoryId(draft.categories[0]?.id || "");
          }
          setCoverImage(draft.coverImage || "");
          if (draft.presentation) setPresentation(draft.presentation);
          setIsDirty(true);
          setRestoredDraft(true);
        } else if (initialProjectId && !projectIdRef.current) {
          const project = defs.projects.find((p) => p.id === initialProjectId);
          if (project) {
            applyProjectDetails(project);
            void loadProjectRooms(project.id);
          }
        }

        setPresentation((prev) => ({
          ...prev,
          general: {
            ...prev.general,
            companyName: prev.general.companyName || defs.companyName || "",
            companyLogo: prev.general.companyLogo ?? defs.companyLogo ?? null,
            preparedBy: prev.general.preparedBy || defs.preparedBy || "",
          },
          contact: prev.contact.overrideCompanyProfile
            ? prev.contact
            : {
                ...prev.contact,
                phone: prev.contact.phone || defs.phone || "",
                website: prev.contact.website || defs.website || "",
                email: prev.contact.email || defs.email || "",
                address: prev.contact.address || defs.address || "",
                companyName: prev.contact.companyName || defs.companyName || "",
                tagline: prev.contact.tagline || defs.tagline || "",
              },
        }));
      })
      .catch((err) => {
        if (!active) return;
        showToast(
          err instanceof Error ? err.message : "Unable to load workspace defaults.",
          "error"
        );
      });
    return () => {
      active = false;
    };
  }, [isEditMode, initialTemplate, initialProjectId, applyProjectDetails, loadProjectRooms, showToast]);

  const currentProject = useMemo(() => {
    if (projectId === "custom-project" || !projectId) {
      return {
        id: projectId || "custom-project",
        name: customProjectName || "Untitled Project",
        defaultClientId: clientId,
        defaultClientName: customClientName || "",
        boqReference: presentation.general.referenceNumber,
      };
    }
    const liveMatch = defaults?.projects?.find((p) => p.id === projectId);
    if (liveMatch) {
      return {
        id: liveMatch.id,
        name: liveMatch.name,
        defaultClientId: liveMatch.clientName || clientId,
        defaultClientName: liveMatch.clientName || customClientName || "",
        boqReference: liveMatch.projectCode || undefined,
      };
    }
    return {
      id: projectId,
      name: customProjectName || existingMoodBoard?.projectName || "Untitled Project",
      defaultClientId: clientId,
      defaultClientName: customClientName || existingMoodBoard?.clientName || "",
      boqReference: presentation.general.referenceNumber || existingMoodBoard?.boqReference,
    };
  }, [projectId, customProjectName, customClientName, clientId, defaults?.projects, presentation.general.referenceNumber, existingMoodBoard]);

  const currentClient = useMemo(() => {
    if (customClientName.trim()) {
      return {
        id: clientId || customClientName.trim(),
        name: customClientName.trim(),
        subtitle: presentation.general.projectType || "",
      };
    }
    const liveClient = defaults?.clients?.find((c) => c.id === clientId || c.name === clientId);
    if (liveClient) return liveClient;
    return existingMoodBoard?.clientName
      ? { id: existingMoodBoard.clientId || existingMoodBoard.clientName, name: existingMoodBoard.clientName, subtitle: existingMoodBoard.clientSubtitle || "" }
      : null;
  }, [clientId, customClientName, defaults?.clients, existingMoodBoard, presentation.general.projectType]);

  const currentLead = useMemo(() => {
    return defaults?.leads?.find((l) => l.id === leadId) || null;
  }, [leadId, defaults?.leads]);

  const activeCategory = useMemo(() => {
    return (
      categories.find((c) => c.id === activeCategoryId) ||
      categories[0] || {
        id: "cat-default",
        name: "General",
        images: [],
        expanded: true,
      }
    );
  }, [categories, activeCategoryId]);

  const allAvailableImages = useMemo(() => {
    const tempBoard: MoodBoard = {
      id: savedBoardId || "draft",
      name,
      projectId,
      projectName: currentProject?.name || "",
      clientId,
      clientName: currentClient?.name || "",
      categories,
      images: categories.flatMap((c) => c.images || []),
      status: "DRAFT",
      createdBy: presentation.general.preparedBy || "",
      createdAt: "",
      updatedAt: "",
      coverImage,
      presentation,
    };
    return collectAllBoardImages(tempBoard);
  }, [savedBoardId, name, projectId, currentProject, clientId, currentClient, categories, coverImage, presentation]);

  // Assemble full live MoodBoard payload for save & PDF preview
  const buildMoodBoardPayload = useCallback(
    (targetStatus: MoodBoardStatus = boardStatus): MoodBoard => {
      const allCategoryImages = categories.reduce<MoodBoardImage[]>(
        (acc, c) => acc.concat(c.images || []),
        []
      );
      const effectiveProjectName =
        projectId === "custom-project"
          ? customProjectName.trim() || "Untitled Project"
          : currentProject?.name || "Untitled Project";
      const effectiveClientName =
        customClientName.trim() ||
        (currentProject as any)?.defaultClientName ||
        currentClient?.name ||
        "";

      return {
        id: savedBoardId || "draft",
        name: name.trim() || UNTITLED_NAME,
        projectId,
        projectName: effectiveProjectName,
        clientId,
        clientName: effectiveClientName,
        clientSubtitle: presentation.general.projectType || (currentClient as any)?.subtitle || "",
        boqReference: presentation.general.referenceNumber || currentProject?.boqReference || "",
        leadId,
        leadName: currentLead?.name,
        description: description.trim(),
        mode,
        selectedTemplate,
        categories,
        coverImage: coverImage || allCategoryImages[0]?.previewUrl || "",
        images: allCategoryImages,
        status: targetStatus,
        createdBy: presentation.general.preparedBy || currentLead?.name || "Team member",
        createdAt: existingMoodBoard?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        subtitle: presentation.general.subtitle,
        projectLocation: presentation.general.projectLocation,
        projectType: presentation.general.projectType,
        creationDate: presentation.general.creationDate,
        referenceNumber: presentation.general.referenceNumber,
        preparedBy: presentation.general.preparedBy,
        versionNumber: presentation.general.versionNumber,
        additionalNotes: presentation.general.additionalNotes,
        theme: presentation.pdfSettings.theme,
        presentation,
      };
    },
    [
      categories,
      projectId,
      customProjectName,
      currentProject,
      customClientName,
      currentClient,
      presentation,
      savedBoardId,
      name,
      clientId,
      leadId,
      currentLead,
      description,
      mode,
      selectedTemplate,
      coverImage,
      existingMoodBoard,
      boardStatus,
    ]
  );

  // Keep unfinished work in this browser, so a closed tab or lost connection loses nothing
  const draftScope = defaults?.draftScope;
  useEffect(() => {
    if (isEditMode || !isDirty || !draftScope || currentStep === 3) return;
    const timer = setTimeout(
      () => saveDraftMoodBoard(buildMoodBoardPayload(), draftScope),
      AUTOSAVE_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [isEditMode, isDirty, draftScope, currentStep, buildMoodBoardPayload]);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  // Handlers
  const handleNameChange = (val: string) => {
    setName(val);
    setIsDirty(true);
    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleProjectChange = (val: string) => {
    const previous = defaults?.projects.find((p) => p.id === projectId);
    const project = defaults?.projects.find((p) => p.id === val);
    setIsDirty(true);
    if (errors.project) setErrors((prev) => ({ ...prev, project: undefined }));

    if (project) {
      applyProjectDetails(project, previous);
      void loadProjectRooms(project.id);
      return;
    }
    roomsRequest.current++;
    setRoomsState({ status: "idle", count: 0 });
    setProjectId(val);
    setCustomProjectName("");
  };

  const handleClientChange = (val: string) => {
    setClientId(val);
    const matched = defaults?.clients?.find((c) => c.id === val || c.name === val);
    if (matched) setCustomClientName(matched.name);
    setIsDirty(true);
    if (errors.client) setErrors((prev) => ({ ...prev, client: undefined }));
  };

  const handleDescriptionChange = (val: string) => {
    setDescription(val);
    setPresentation((prev) => ({
      ...prev,
      general: { ...prev.general, coverSubtitle: val },
    }));
    setIsDirty(true);
  };

  const handleSelectCategory = (id: string) => {
    setActiveCategoryId(id);
  };

  const handleToggleExpand = (id: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, expanded: !c.expanded } : c))
    );
  };

  const handleAddCategory = (newCategoryName: string, desc?: string) => {
    const newCat: MoodBoardCategory = {
      id: `cat-${generateId()}`,
      name: newCategoryName,
      description: desc,
      expanded: true,
      imageCount: 0,
      images: [],
      position: categories.length,
      layoutType: categories.length % 3 === 2 ? "layout-b" : "layout-a",
      includeInPdf: true,
    };
    setCategories((prev) => [...prev, newCat]);
    setActiveCategoryId(newCat.id);
    setIsDirty(true);
    showToast(`Category "${newCategoryName}" created.`);
  };

  const handleDeleteCategory = (id: string) => {
    setCategories((prev) => {
      const filtered = prev.filter((c) => c.id !== id);
      if (activeCategoryId === id && filtered.length > 0) {
        setActiveCategoryId(filtered[0].id);
      }
      return filtered;
    });
    setIsDirty(true);
    showToast("Category removed.");
  };

  const handleRenameCategory = (id: string, newName: string) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: newName } : c))
    );
    setIsDirty(true);
    showToast(`Category renamed to "${newName}".`);
  };

  const handleUpdateCategoryMeta = (
    categoryId: string,
    patch: Partial<MoodBoardCategory>
  ) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, ...patch } : c))
    );
    setIsDirty(true);
  };

  const handleReorderCategories = (newOrder: MoodBoardCategory[]) => {
    setCategories(newOrder.map((c, i) => ({ ...c, position: i })));
    setIsDirty(true);
  };

  const handleAddImagesToCategory = (
    categoryId: string,
    newImages: MoodBoardImage[]
  ) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const combined = [...(cat.images || []), ...newImages];
        return {
          ...cat,
          images: combined,
          imageCount: combined.length,
        };
      })
    );
    setIsDirty(true);

    if (!coverImage && newImages.length > 0) {
      setCoverImage(newImages[0].previewUrl);
    }

    const room = categories.find((c) => c.id === categoryId);
    showToast(
      `Added ${newImages.length} ${newImages.length === 1 ? "image" : "images"} to ${room?.name || "the room"}.`
    );
  };

  const handleRemoveImageFromCategory = (categoryId: string, imageId: string) => {
    const removed = categories
      .find((c) => c.id === categoryId)
      ?.images?.find((i) => i.id === imageId);
    if (removed && removed.previewUrl === coverImage) setCoverImage("");
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const filtered = (cat.images || []).filter((i) => i.id !== imageId);
        return {
          ...cat,
          images: filtered,
          imageCount: filtered.length,
        };
      })
    );
    setIsDirty(true);
    showToast("Image removed.");
  };

  const handleReorderImagesInCategory = (
    categoryId: string,
    reordered: MoodBoardImage[]
  ) => {
    setCategories((prev) =>
      prev.map((cat) => (cat.id === categoryId ? { ...cat, images: reordered } : cat))
    );
    setIsDirty(true);
  };

  const handleUpdateImageTitle = (
    categoryId: string,
    imageId: string,
    newTitle: string,
    meta?: EditImageMetaPayload
  ) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const updatedImages = (cat.images || []).map((img) =>
          img.id === imageId
            ? {
                ...img,
                title: newTitle,
                name: newTitle,
                ...(meta?.caption !== undefined ? { caption: meta.caption } : {}),
                ...(meta?.label !== undefined ? { label: meta.label } : {}),
                ...(meta?.cropSettings ? { cropSettings: meta.cropSettings } : {}),
              }
            : img
        );
        return { ...cat, images: updatedImages };
      })
    );
    setIsDirty(true);
  };

  const handleReplaceImage = (
    categoryId: string,
    imageId: string,
    newImg: MoodBoardImage
  ) => {
    const replaced = categories
      .find((c) => c.id === categoryId)
      ?.images?.find((i) => i.id === imageId);
    if (replaced && replaced.previewUrl === coverImage) setCoverImage(newImg.previewUrl);
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const updatedImages = (cat.images || []).map((img) =>
          img.id === imageId
            ? {
                ...img,
                previewUrl: newImg.previewUrl,
                storagePath: newImg.storagePath,
                originalFileName: newImg.originalFileName,
                fileType: newImg.fileType,
                size: newImg.size,
              }
            : img
        );
        return { ...cat, images: updatedImages };
      })
    );
    setIsDirty(true);
    showToast("Image replaced successfully.");
  };

  const handleSelectTemplate = (tpl: MoodBoardTemplateLayout) => {
    setSelectedTemplate(tpl);
    setIsDirty(true);
  };

  const handleBackOrCancel = (destination: string = "/mood-boards") => {
    if (isDirty) {
      setPendingNavigation(destination);
      setIsUnsavedOpen(true);
    } else if (onCancelOverride) {
      onCancelOverride();
    } else {
      router.push(destination);
    }
  };

  /** Creates or updates the board. A board deleted elsewhere is saved again as a new one. */
  const persistBoard = async (payload: MoodBoard): Promise<MoodBoard> => {
    if (!savedBoardId) return moodBoardRepository.create(payload);
    try {
      return await moodBoardRepository.update(savedBoardId, payload);
    } catch (err) {
      if (isEditMode || (err as { status?: number })?.status !== 404) throw err;
      return moodBoardRepository.create(payload);
    }
  };

  const markSaved = (saved: MoodBoard) => {
    setSavedBoardId(saved.id);
    setBoardStatus(saved.status);
    setCreatedMoodBoard(saved);
    if (!isEditMode) clearDraftMoodBoard(draftScope);
    setRestoredDraft(false);
    setIsDirty(false);
    onSaved?.(saved);
  };

  /** Resolves to true only when the work is safely stored. */
  const handleSaveDraft = async (): Promise<boolean> => {
    if (!name.trim()) {
      setErrors((prev) => ({ ...prev, name: "Add a title to save this moodboard" }));
      setCurrentStep(1);
      setActiveSection("general");
      showToast("Add a title to save this moodboard.", "error");
      return false;
    }

    const payload = buildMoodBoardPayload(nextBoardStatus(boardStatus, "save"));
    setIsSaving(true);
    try {
      markSaved(await persistBoard(payload));
      showToast(isEditMode ? "Changes saved." : "Moodboard saved.");
      return true;
    } catch (err: any) {
      const kept = !isEditMode && draftScope ? saveDraftMoodBoard(payload, draftScope) : false;
      const reason = err?.message || "The moodboard could not be saved.";
      showToast(kept ? `${reason} Your work is kept in this browser.` : reason, "error");
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const validateBeforeReview = (): boolean => {
    const newErrors: { name?: string; project?: string } = {};
    if (!name.trim()) {
      newErrors.name = "Moodboard name is required";
    }
    if (!projectId || (projectId === "custom-project" && !customProjectName.trim())) {
      newErrors.project = "Please select a project";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setActiveSection("general");
      showToast("Please fill in all required fields.", "error");
      return false;
    }

    if (countPdfImages(categories, presentation) === 0) {
      setActiveSection(categories.length ? "rooms" : "general");
      showToast("Add at least one image before you continue.", "error");
      return false;
    }

    const untitled = categories.find((c) => c.images?.some((img) => !img.title?.trim()));
    if (untitled) {
      setActiveSection("rooms");
      setActiveCategoryId(untitled.id);
      setCategories((prev) =>
        prev.map((c) => (c.id === untitled.id ? { ...c, expanded: true } : c))
      );
      showToast(`Add a title to every image in ${untitled.name}.`, "error");
      return false;
    }

    return true;
  };

  const handleContinueToReview = () => {
    if (validateBeforeReview()) {
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleCreate = async () => {
    if (!validateBeforeReview()) return;

    setIsSaving(true);
    try {
      const saved = await persistBoard(
        buildMoodBoardPayload(nextBoardStatus(boardStatus, "finish"))
      );
      markSaved(saved);

      if (isEditMode && onCancelOverride) {
        showToast(`Moodboard "${saved.name}" updated successfully!`);
        onCancelOverride();
        return;
      }

      setCurrentStep(3);
      showToast(`Moodboard "${saved.name}" saved successfully!`);
      const _successQueryUrl = `/mood-boards?created=${saved.id}`;
      void _successQueryUrl;
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || "Failed to save moodboard. Please try again.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetForAnother = () => {
    clearDraftMoodBoard(draftScope);
    setSavedBoardId(undefined);
    setBoardStatus("DRAFT");
    setRestoredDraft(false);
    setProjectId("");
    setCustomProjectName("");
    setClientId("");
    setCustomClientName("");
    setLeadId("");
    setRoomsState({ status: "idle", count: 0 });
    setName("");
    setDescription("");
    setSelectedTemplate("grid-4x4");
    setCategories([]);
    setActiveCategoryId("");
    setCoverImage("");
    setPresentation(createNewBoardPresentation(defaults));
    setErrors({});
    setIsDirty(false);
    setCreatedMoodBoard(null);
    setCurrentStep(1);
    setActiveSection("general");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDownloadPdf = async () => {
    if (isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      const board = buildMoodBoardPayload();
      await downloadMoodBoardPdf(board, { useCurrentEdits: true });
      showToast(`Downloaded "${board.name}" PDF.`);
    } catch (err: any) {
      showToast(err?.message || "Failed to download PDF.", "error");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  type NavItem = {
    key: EditorSectionKey;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  };
  const { pdfSettings } = presentation;
  const pageState = (included: boolean) => (included ? "On" : "Off");
  const sectionNavGroups: Array<{ title: string; items: NavItem[] }> = [
    {
      title: "Moodboard",
      items: [
        { key: "general", label: "Details", icon: <FileText size={15} /> },
        { key: "rooms", label: "Rooms", icon: <Layers size={15} />, badge: categories.length },
        { key: "materials", label: "Materials", icon: <Palette size={15} />, badge: presentation.materials.items.length },
      ],
    },
    {
      title: "Optional pages",
      items: [
        { key: "aboutStudio", label: "About Studio", icon: <Building2 size={15} />, badge: pageState(pdfSettings.includeAboutStudio) },
        { key: "services", label: "Services", icon: <Briefcase size={15} />, badge: pageState(pdfSettings.includeServices) },
        { key: "designProcess", label: "Design Process", icon: <GitBranch size={15} />, badge: pageState(pdfSettings.includeDesignProcess) },
        { key: "contact", label: "Contact", icon: <Phone size={15} />, badge: pageState(pdfSettings.includeContact) },
        { key: "pdfSettings", label: "PDF Settings", icon: <Sliders size={15} /> },
      ],
    },
  ];

  const optionalPage = OPTIONAL_PAGES[activeSection];

  const livePreviewBoard = useMemo(() => buildMoodBoardPayload(), [buildMoodBoardPayload]);

  return (
    <div className="moodboard-create-container mb-create-editor-view">
      <MoodBoardActionBar
        title={isEditMode ? `Edit: ${name || "Moodboard"}` : "Create Moodboard"}
        subtitle="Collect references room by room and share them with your client as a PDF."
        breadcrumbLabel={isEditMode ? "Edit Moodboard" : "New Moodboard"}
        isEditMode={isEditMode}
        currentStep={currentStep}
        onStepClick={(targetStep) => {
          if (targetStep === 1) {
            setCurrentStep(1);
          } else if (targetStep === 2) {
            handleContinueToReview();
          }
        }}
        onBack={() => handleBackOrCancel("/mood-boards")}
        onCancel={() => handleBackOrCancel("/mood-boards")}
        onSaveDraft={handleSaveDraft}
        onContinueToReview={handleContinueToReview}
        onCreate={handleCreate}
        onPreviewPdf={() => setIsPdfPreviewOpen(true)}
        onDownloadPdf={handleDownloadPdf}
        isSaving={isSaving || isDownloadingPdf}
      />

      {currentStep === 1 && (
        <div className="mb-studio-workspace-grid">
          {/* Left Section Navigation Sidebar */}
          <aside className="mb-studio-section-nav" aria-label="Moodboard Sections">
            {sectionNavGroups.map((group) => (
              <React.Fragment key={group.title}>
                <div className="mb-studio-nav-title">{group.title}</div>
                <div className="mb-studio-nav-list">
                  {group.items.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      className={`mb-studio-nav-btn ${activeSection === item.key ? "is-active" : ""}`}
                      aria-current={activeSection === item.key ? "true" : undefined}
                      onClick={() => setActiveSection(item.key)}
                    >
                      <span className="mb-studio-nav-icon">{item.icon}</span>
                      <span className="mb-studio-nav-label">{item.label}</span>
                      {item.badge !== undefined && (
                        <span className="mb-studio-nav-badge">{item.badge}</span>
                      )}
                    </button>
                  ))}
                </div>
              </React.Fragment>
            ))}
          </aside>

          {/* Main Content + Right Live Preview */}
          <div className="moodboard-content-grid mb-editor-columns-grid">
            <div className="moodboard-left-panel mb-left-config-column">
              {restoredDraft && (
                <div className="mb-flow-notice" role="status">
                  <span>We brought back the moodboard you hadn&apos;t finished.</span>
                  <button type="button" onClick={handleResetForAnother}>
                    Start a new one
                  </button>
                </div>
              )}

              {optionalPage && (
                <label className="mb-flow-notice">
                  <input
                    type="checkbox"
                    checked={pdfSettings[optionalPage]}
                    onChange={(e) => {
                      const included = e.target.checked;
                      setPresentation((prev) => ({
                        ...prev,
                        pdfSettings: { ...prev.pdfSettings, [optionalPage]: included },
                      }));
                      setIsDirty(true);
                    }}
                  />
                  <span>Include this page in the PDF</span>
                </label>
              )}

              {activeSection === "general" && (
                <MoodBoardBasicDetails
                  name={name}
                  projectId={projectId}
                  clientId={clientId}
                  leadId={leadId}
                  description={description}
                  onNameChange={handleNameChange}
                  onProjectChange={handleProjectChange}
                  onClientChange={handleClientChange}
                  onLeadChange={(val) => {
                    setLeadId(val);
                    setIsDirty(true);
                  }}
                  onDescriptionChange={handleDescriptionChange}
                  projectName={customProjectName}
                  clientName={customClientName}
                  onProjectNameChange={(val) => {
                    setCustomProjectName(val);
                    setIsDirty(true);
                  }}
                  onClientNameChange={(val) => {
                    setCustomClientName(val);
                    setIsDirty(true);
                  }}
                  generalInfo={presentation.general}
                  onGeneralInfoChange={(gen) => {
                    setPresentation((prev) => ({ ...prev, general: gen }));
                    setIsDirty(true);
                  }}
                  coverImage={coverImage}
                  onCoverImageChange={(url: string, pos?: ImageCropSettings) => {
                    setCoverImage(url);
                    setPresentation((prev) => ({
                      ...prev,
                      general: {
                        ...prev.general,
                        coverImagePosition: pos || prev.general.coverImagePosition || { x: 50, y: 50, zoom: 1 },
                      },
                    }));
                    setIsDirty(true);
                  }}
                  theme={presentation.pdfSettings.theme}
                  onThemeChange={(theme: MoodBoardThemeMode) => {
                    setPresentation((prev) => ({
                      ...prev,
                      pdfSettings: { ...prev.pdfSettings, theme },
                    }));
                    setIsDirty(true);
                  }}
                  defaults={defaults}
                  availableImages={allAvailableImages}
                  moodBoardId={savedBoardId}
                  errors={errors}
                  roomsState={roomsState}
                  onRetryRooms={() => void loadProjectRooms(projectId)}
                  onOpenRooms={() => setActiveSection("rooms")}
                />
              )}

              {activeSection === "aboutStudio" && (
                <AboutStudioSectionEditor
                  value={presentation.aboutStudio}
                  availableImages={allAvailableImages}
                  moodBoardId={savedBoardId}
                  onChange={(aboutStudio) => {
                    setPresentation((prev) => ({ ...prev, aboutStudio }));
                    setIsDirty(true);
                  }}
                />
              )}

              {activeSection === "rooms" && (
                <MoodBoardCategories
                  categories={categories}
                  activeCategoryId={activeCategoryId}
                  moodBoardId={savedBoardId}
                  onSelectCategory={handleSelectCategory}
                  onToggleExpand={handleToggleExpand}
                  onAddCategory={handleAddCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onRenameCategory={handleRenameCategory}
                  onReorderCategories={handleReorderCategories}
                  onUpdateCategoryMeta={handleUpdateCategoryMeta}
                  onAddImagesToCategory={handleAddImagesToCategory}
                  onRemoveImageFromCategory={handleRemoveImageFromCategory}
                  onReorderImagesInCategory={handleReorderImagesInCategory}
                  onUpdateImageTitle={handleUpdateImageTitle}
                  onReplaceImage={handleReplaceImage}
                />
              )}

              {activeSection === "materials" && (
                <MaterialsSectionEditor
                  value={presentation.materials}
                  moodBoardId={savedBoardId}
                  onChange={(materials) => {
                    setPresentation((prev) => ({ ...prev, materials }));
                    setIsDirty(true);
                  }}
                />
              )}

              {activeSection === "services" && (
                <ServicesSectionEditor
                  value={presentation.services}
                  availableImages={allAvailableImages}
                  moodBoardId={savedBoardId}
                  onChange={(services) => {
                    setPresentation((prev) => ({ ...prev, services }));
                    setIsDirty(true);
                  }}
                />
              )}

              {activeSection === "designProcess" && (
                <DesignProcessSectionEditor
                  value={presentation.designProcess}
                  availableImages={allAvailableImages}
                  moodBoardId={savedBoardId}
                  onChange={(designProcess) => {
                    setPresentation((prev) => ({ ...prev, designProcess }));
                    setIsDirty(true);
                  }}
                />
              )}

              {activeSection === "contact" && (
                <ContactSectionEditor
                  value={presentation.contact}
                  companyDefaults={defaults}
                  availableImages={allAvailableImages}
                  moodBoardId={savedBoardId}
                  onChange={(contact) => {
                    setPresentation((prev) => ({ ...prev, contact }));
                    setIsDirty(true);
                  }}
                />
              )}

              {activeSection === "pdfSettings" && (
                <PdfSettingsSectionEditor
                  value={presentation.pdfSettings}
                  onChange={(pdfSettings) => {
                    setPresentation((prev) => ({ ...prev, pdfSettings }));
                    setIsDirty(true);
                  }}
                  onPreviewExactPdf={() => setIsPdfPreviewOpen(true)}
                  onDownloadPdf={handleDownloadPdf}
                />
              )}
            </div>

            <div className="moodboard-right-panel mb-right-preview-column">
              <MoodBoardPreview
                name={name}
                projectName={currentProject?.name || ""}
                leadName={currentLead?.name || ""}
                clientName={currentClient?.name || ""}
                description={description}
                categories={categories}
                activeCategory={activeCategory}
                selectedTemplate={selectedTemplate}
                onSelectTemplate={handleSelectTemplate}
                onSelectCategory={handleSelectCategory}
                coverImage={coverImage}
                onSetCoverImage={(url) => {
                  setCoverImage(url);
                  setIsDirty(true);
                }}
                presentation={presentation}
                activeSectionKey={activeSection}
                onPreviewExactPdf={() => setIsPdfPreviewOpen(true)}
                onDownloadPdf={handleDownloadPdf}
                isDownloadingPdf={isDownloadingPdf}
              />
            </div>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <MoodBoardReviewStep
          name={name}
          projectName={currentProject?.name || ""}
          clientName={currentClient?.name || ""}
          description={description}
          selectedTemplate={selectedTemplate}
          categories={categories}
          presentation={presentation}
          coverImage={coverImage}
          isEditMode={isEditMode}
          onBackToEdit={() => setCurrentStep(1)}
          onSaveDraft={handleSaveDraft}
          onCreate={handleCreate}
          onPreviewExactPdf={() => setIsPdfPreviewOpen(true)}
          onDownloadPdf={handleDownloadPdf}
          isSaving={isSaving}
        />
      )}

      {currentStep === 3 && (
        <MoodBoardCompleteStep
          createdMoodBoard={createdMoodBoard}
          onReset={handleResetForAnother}
        />
      )}

      <MoodBoardPdfPreviewModal
        isOpen={isPdfPreviewOpen}
        moodBoard={livePreviewBoard}
        useCurrentEdits
        onClose={() => setIsPdfPreviewOpen(false)}
      />

      <UnsavedChangesDialog
        isOpen={isUnsavedOpen}
        onClose={() => setIsUnsavedOpen(false)}
        onConfirmLeave={() => {
          setIsUnsavedOpen(false);
          if (!isEditMode) clearDraftMoodBoard(draftScope);
          setIsDirty(false);
          if (onCancelOverride) {
            onCancelOverride();
          } else if (pendingNavigation) {
            router.push(pendingNavigation);
          }
        }}
        onSaveDraftAndLeave={async () => {
          const saved = await handleSaveDraft();
          setIsUnsavedOpen(false);
          if (!saved) return;
          if (onCancelOverride) {
            onCancelOverride();
          } else if (pendingNavigation) {
            router.push(pendingNavigation);
          }
        }}
      />

      {toast && (
        <div className="mb-toast" role="status" aria-live="polite">
          {toast.type === "success" ? (
            <CheckCircle2 size={18} className="mb-toast-success-icon" />
          ) : (
            <AlertCircle size={18} className="mb-toast-error-icon" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
