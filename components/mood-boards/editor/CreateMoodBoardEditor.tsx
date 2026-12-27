"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  MoodBoardPresentationData,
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
  buildDefaultPresentationData,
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
  existingMoodBoard?: MoodBoard | null;
  onSaved?: (saved: MoodBoard) => void;
  onCancelOverride?: () => void;
}

function createInitialCleanCategories(): MoodBoardCategory[] {
  return [
    {
      id: "cat-living",
      name: "Living Room",
      expanded: true,
      imageCount: 0,
      images: [],
      position: 0,
      layoutType: "layout-a",
      includeInPdf: true,
    },
    {
      id: "cat-bedroom",
      name: "Bedroom",
      expanded: false,
      imageCount: 0,
      images: [],
      position: 1,
      layoutType: "layout-a",
      includeInPdf: true,
    },
    {
      id: "cat-kitchen",
      name: "Kitchen",
      expanded: false,
      imageCount: 0,
      images: [],
      position: 2,
      layoutType: "layout-b",
      includeInPdf: true,
    },
  ];
}

export default function CreateMoodBoardEditor({
  initialTemplate = null,
  mode = "blank",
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
    normalizedExisting?.leadId || ""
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
    return createInitialCleanCategories();
  });

  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    categories[0]?.id || "cat-living"
  );
  const [coverImage, setCoverImage] = useState<string>(
    normalizedExisting?.coverImage || initialTemplate?.coverImage || ""
  );

  const [presentation, setPresentation] = useState<MoodBoardPresentationData>(() =>
    normalizedExisting?.presentation || buildDefaultPresentationData(null, normalizedExisting)
  );

  const [errors, setErrors] = useState<{
    name?: string;
    project?: string;
    client?: string;
  }>({});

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

  const showToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((cur) => (cur?.message === message ? null : cur));
      }, 3500);
    },
    []
  );

  // Hydrate workspace/company defaults & real projects from backend
  useEffect(() => {
    let active = true;
    moodBoardRepository
      .getDefaults?.()
      .then((defs) => {
        if (!active || !defs) return;
        setDefaults(defs);

        if (!isEditMode) {
          if (defs.projects?.length > 0 && (!projectId || !defs.projects.some((p) => p.id === projectId))) {
            const first = defs.projects[0];
            setProjectId(first.id);
            setCustomProjectName(first.name);
            if (first.clientName) {
              setClientId(first.clientName);
              setCustomClientName(first.clientName);
            }
            setPresentation((prev) => ({
              ...prev,
              general: {
                ...prev.general,
                projectLocation: prev.general.projectLocation || first.location || "",
                projectType: prev.general.projectType || first.projectType || "",
                referenceNumber: prev.general.referenceNumber || first.projectCode || "",
              },
            }));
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
                  tagline: prev.contact.tagline || defs.tagline || "Thoughtful design. Meaningful spaces.",
                },
          }));
        }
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
  }, [isEditMode, projectId, showToast]);

  // Restore draft in blank new mode
  useEffect(() => {
    if (!initialTemplate && !isEditMode) {
      const draft = loadDraftMoodBoard();
      if (draft && draft.name) {
        setName(draft.name || "");
        if (draft.projectId) setProjectId(draft.projectId);
        if (draft.clientId) setClientId(draft.clientId);
        if (draft.leadId) setLeadId(draft.leadId);
        if (draft.description) setDescription(draft.description);
        if (draft.selectedTemplate) setSelectedTemplate(draft.selectedTemplate);
        if (draft.categories && draft.categories.length > 0) {
          setCategories(draft.categories);
          setActiveCategoryId(draft.categories[0].id);
        }
        if (draft.coverImage) setCoverImage(draft.coverImage);
        if (draft.presentation) setPresentation(draft.presentation);
        if (draft.step) setCurrentStep(draft.step);
      }
    }
  }, [initialTemplate, isEditMode]);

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
    (targetStatus?: "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "ARCHIVED"): MoodBoard => {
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
        "General Client";

      return {
        id: savedBoardId || "draft",
        name: name.trim() || "Untitled Moodboard",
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
        status: targetStatus || existingMoodBoard?.status || "DRAFT",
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
    ]
  );

  // Handlers
  const handleNameChange = (val: string) => {
    setName(val);
    setIsDirty(true);
    if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
  };

  const handleProjectChange = (val: string) => {
    setProjectId(val);
    setIsDirty(true);
    if (errors.project) setErrors((prev) => ({ ...prev, project: undefined }));

    const live = defaults?.projects?.find((p) => p.id === val);
    if (live) {
      setCustomProjectName(live.name);
      if (live.clientName) {
        setClientId(live.clientName);
        setCustomClientName(live.clientName);
      }
      if (errors.client) setErrors((prev) => ({ ...prev, client: undefined }));
      setPresentation((prev) => ({
        ...prev,
        general: {
          ...prev.general,
          projectLocation: live.location || prev.general.projectLocation,
          projectType: live.projectType || prev.general.projectType,
          referenceNumber: live.projectCode || prev.general.referenceNumber,
        },
      }));
    }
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

    showToast(
      `Added ${newImages.length} ${newImages.length === 1 ? "image" : "images"} to ${activeCategory.name}.`
    );
  };

  const handleRemoveImageFromCategory = (categoryId: string, imageId: string) => {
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
    showToast("Image updated.");
  };

  const handleReplaceImage = (
    categoryId: string,
    imageId: string,
    newImg: MoodBoardImage
  ) => {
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

  // Persist to DB (when edited or named) + local draft backup
  const handleSaveDraft = async () => {
    const payload = buildMoodBoardPayload("DRAFT");
    saveDraftMoodBoard({
      ...payload,
      step: currentStep,
      savedAt: new Date().toISOString(),
    });

    if (name.trim()) {
      setIsSaving(true);
      try {
        const saved = savedBoardId
          ? await moodBoardRepository.update(savedBoardId, payload)
          : await moodBoardRepository.create(payload);
        setSavedBoardId(saved.id);
        setCreatedMoodBoard(saved);
        clearDraftMoodBoard();
        setIsDirty(false);
        onSaved?.(saved);
        showToast(isEditMode ? "Changes saved to workspace." : "Draft saved to workspace.");
        return;
      } catch (err: any) {
        showToast(err?.message || "Saved locally; server save failed.", "error");
      } finally {
        setIsSaving(false);
      }
    } else {
      setIsDirty(false);
      showToast("Draft saved locally. Enter a title to persist to workspace.");
    }
  };

  const validateBeforeReview = (): boolean => {
    const newErrors: { name?: string; project?: string; client?: string } = {};
    if (!name.trim()) {
      newErrors.name = "Moodboard name is required";
    }
    if (!projectId && !customProjectName.trim()) {
      newErrors.project = "Please select a project";
    }
    if (!clientId && !customClientName.trim()) {
      newErrors.client = "Please select a client";
    }

    if (categories.length === 0) {
      showToast("Please add at least one room or category.", "error");
      return false;
    }

    for (const cat of categories) {
      for (const img of cat.images || []) {
        if (!img.title || !img.title.trim()) {
          showToast(
            `Please provide a title for all images in category "${cat.name}".`,
            "error"
          );
          return false;
        }
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setActiveSection("general");
      showToast("Please fill in all required fields.", "error");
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
      const payload = buildMoodBoardPayload(
        isEditMode ? existingMoodBoard?.status || "IN_PROGRESS" : "COMPLETED"
      );

      const saved = savedBoardId
        ? await moodBoardRepository.update(savedBoardId, payload)
        : await moodBoardRepository.create(payload);

      clearDraftMoodBoard();
      setIsDirty(false);
      setSavedBoardId(saved.id);
      setCreatedMoodBoard(saved);
      onSaved?.(saved);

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
    clearDraftMoodBoard();
    setSavedBoardId(undefined);
    setName("");
    setDescription("");
    setSelectedTemplate("grid-4x4");
    setCategories(createInitialCleanCategories());
    setActiveCategoryId("cat-living");
    setCoverImage("");
    setPresentation(buildDefaultPresentationData(defaults, null));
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
      await downloadMoodBoardPdf(board);
      showToast(`Downloaded "${board.name}" PDF.`);
    } catch (err: any) {
      showToast(err?.message || "Failed to download PDF.", "error");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const sectionNavItems: Array<{
    key: EditorSectionKey;
    label: string;
    icon: React.ReactNode;
    badge?: string | number;
  }> = [
    { key: "general", label: "General Info", icon: <FileText size={15} /> },
    { key: "aboutStudio", label: "About Studio", icon: <Building2 size={15} /> },
    { key: "rooms", label: "Rooms", icon: <Layers size={15} />, badge: categories.length },
    { key: "materials", label: "Materials", icon: <Palette size={15} />, badge: presentation.materials.items.length },
    { key: "services", label: "Services", icon: <Briefcase size={15} />, badge: presentation.services.items.length },
    { key: "designProcess", label: "Design Process", icon: <GitBranch size={15} />, badge: presentation.designProcess.steps.length },
    { key: "contact", label: "Contact", icon: <Phone size={15} /> },
    { key: "pdfSettings", label: "PDF Settings", icon: <Sliders size={15} /> },
  ];

  const livePreviewBoard = useMemo(() => buildMoodBoardPayload(), [buildMoodBoardPayload]);

  return (
    <div className="moodboard-create-container mb-create-editor-view">
      <MoodBoardActionBar
        title={isEditMode ? `Edit: ${name || "Moodboard"}` : "Create Moodboard"}
        subtitle="Build your architectural presentation, organize rooms & materials, and export print-ready A4 PDF."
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
            <div className="mb-studio-nav-title">Presentation Sections</div>
            <div className="mb-studio-nav-list">
              {sectionNavItems.map((item) => {
                const active = activeSection === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    className={`mb-studio-nav-btn ${active ? "is-active" : ""}`}
                    onClick={() => setActiveSection(item.key)}
                  >
                    <span className="mb-studio-nav-icon">{item.icon}</span>
                    <span className="mb-studio-nav-label">{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="mb-studio-nav-badge">{item.badge}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Main Content + Right Live Preview */}
          <div className="moodboard-content-grid mb-editor-columns-grid">
            <div className="moodboard-left-panel mb-left-config-column">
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
                onSetCoverImage={(url) => setCoverImage(url)}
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
        onClose={() => setIsPdfPreviewOpen(false)}
      />

      <UnsavedChangesDialog
        isOpen={isUnsavedOpen}
        onClose={() => setIsUnsavedOpen(false)}
        onConfirmLeave={() => {
          setIsUnsavedOpen(false);
          if (onCancelOverride) {
            onCancelOverride();
          } else if (pendingNavigation) {
            router.push(pendingNavigation);
          }
        }}
        onSaveDraftAndLeave={async () => {
          await handleSaveDraft();
          setIsUnsavedOpen(false);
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
