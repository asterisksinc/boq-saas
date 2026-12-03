"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  AlertCircle,
  Folder,
  ArrowLeft,
  LayoutTemplate,
  Download,
  FileText,
} from "lucide-react";
import type {
  MoodBoard,
  MoodBoardCategory,
  MoodBoardPresentationData,
  MoodBoardTemplateLayout,
} from "@/lib/mood-boards/types";
import { LAYOUT_TEMPLATES } from "@/lib/mood-boards/templates-data";
import { buildPresentationPages, normalizeMoodBoard } from "@/lib/mood-boards/presentation";
import MoodBoardPresentationSheet from "./MoodBoardPresentationSheet";

export interface MoodBoardReviewStepProps {
  name: string;
  projectName: string;
  clientName: string;
  description: string;
  selectedTemplate: MoodBoardTemplateLayout;
  categories: MoodBoardCategory[];
  presentation?: MoodBoardPresentationData;
  coverImage?: string;
  isEditMode?: boolean;
  onBackToEdit: () => void;
  onSaveDraft: () => void;
  onCreate: () => void;
  onPreviewExactPdf?: () => void;
  onDownloadPdf?: () => void;
  isSaving: boolean;
}

export default function MoodBoardReviewStep({
  name,
  projectName,
  clientName,
  description,
  selectedTemplate,
  categories,
  presentation,
  coverImage,
  isEditMode = false,
  onBackToEdit,
  onSaveDraft,
  onCreate,
  onPreviewExactPdf,
  onDownloadPdf,
  isSaving,
}: MoodBoardReviewStepProps) {
  const [activeTabCatId, setActiveTabCatId] = useState<string>(
    categories[0]?.id || ""
  );
  const [selectedPageIdx, setSelectedPageIdx] = useState(0);

  const liveBoard: MoodBoard = useMemo(
    () =>
      normalizeMoodBoard({
        id: "review",
        name: name || "Untitled Moodboard",
        description,
        projectId: "",
        projectName,
        clientId: "",
        clientName,
        selectedTemplate,
        categories,
        images: categories.flatMap((c) => c.images || []),
        status: "DRAFT",
        createdBy: presentation?.general?.preparedBy || "Team",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        coverImage,
        presentation,
      }),
    [name, projectName, clientName, description, selectedTemplate, categories, coverImage, presentation]
  );

  const presentationPages = useMemo(
    () => buildPresentationPages(liveBoard, { mode: "pdf" }),
    [liveBoard]
  );

  const activeCategory =
    categories.find((c) => c.id === activeTabCatId) || categories[0];

  const totalImages = categories.reduce(
    (sum, c) => sum + (c.images?.length || 0),
    0
  );
  const totalMaterials = presentation?.materials?.items?.length || 0;

  const templateInfo = LAYOUT_TEMPLATES.find((t) => t.id === selectedTemplate);

  const untitledImagesCount = categories.reduce((sum, c) => {
    const untitledInCat = (c.images || []).filter(
      (img) => !img.title || !img.title.trim()
    ).length;
    return sum + untitledInCat;
  }, 0);

  const currentPresPage =
    presentationPages[Math.min(selectedPageIdx, Math.max(0, presentationPages.length - 1))];

  return (
    <div className="mb-review-step-container">
      <div className="mb-review-summary-banner">
        <div className="mb-review-summary-main">
          <div className="mb-review-badge-row">
            <span className="mb-review-step-tag">Step 2: Review</span>
            <span className="mb-review-template-pill">
              <LayoutTemplate size={13} />
              <span>{templateInfo?.name || "Architectural Presentation"}</span>
            </span>
          </div>

          <h2 className="mb-review-board-title">{name || "Untitled Moodboard"}</h2>
          {description && <p className="mb-review-desc-text">{description}</p>}

          <div className="mb-review-meta-chips">
            <div className="mb-review-chip">
              <span className="chip-label">Project:</span>
              <span className="chip-val">{projectName || "None selected"}</span>
            </div>
            <div className="mb-review-chip">
              <span className="chip-label">Client:</span>
              <span className="chip-val">{clientName || "None selected"}</span>
            </div>
            <div className="mb-review-chip">
              <span className="chip-label">PDF Pages:</span>
              <span className="chip-val">{presentationPages.length}</span>
            </div>
            <div className="mb-review-chip">
              <span className="chip-label">Room Images:</span>
              <span className="chip-val">{totalImages}</span>
            </div>
            <div className="mb-review-chip">
              <span className="chip-label">Materials:</span>
              <span className="chip-val">{totalMaterials}</span>
            </div>
          </div>
        </div>

        <div className="mb-review-status-card">
          {untitledImagesCount === 0 && (totalImages > 0 || totalMaterials > 0) ? (
            <div className="mb-validation-good">
              <CheckCircle2 size={20} className="text-emerald-500" />
              <div>
                <p className="validation-title">Ready for Final Export</p>
                <p className="validation-sub">
                  {presentationPages.length} A4 landscape pages prepared with embedded assets.
                </p>
              </div>
            </div>
          ) : (
            <div className="mb-validation-warn">
              <AlertCircle size={20} className="text-amber-500" />
              <div>
                <p className="validation-title">
                  {totalImages === 0 && totalMaterials === 0
                    ? "No images uploaded yet"
                    : `${untitledImagesCount} image(s) missing titles`}
                </p>
                <p className="validation-sub">
                  You can go back to upload photographs or continue to save.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full Presentation Page Preview Strip */}
      <div className="mb-review-canvas-wrapper" style={{ marginBottom: 20 }}>
        <div className="mb-review-canvas-header">
          <div>
            <h3 className="mb-review-active-cat-title">
              Presentation Page Preview ({selectedPageIdx + 1} / {presentationPages.length})
            </h3>
            <p className="mb-review-active-cat-sub">
              Inspect every page exactly as it will export in your A4 Landscape PDF.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {onPreviewExactPdf && (
              <button type="button" className="mb-review-edit-cat-btn" onClick={onPreviewExactPdf}>
                <FileText size={14} />
                <span>Inspect Exact PDF</span>
              </button>
            )}
            {onDownloadPdf && (
              <button type="button" className="mb-review-edit-cat-btn" onClick={onDownloadPdf}>
                <Download size={14} />
                <span>Download PDF</span>
              </button>
            )}
          </div>
        </div>

        <div className="mb-pres-page-pills" style={{ marginBottom: 14 }}>
          {presentationPages.map((pg, idx) => (
            <button
              key={pg.id}
              type="button"
              className={`mb-pres-page-pill ${idx === selectedPageIdx ? "is-active" : ""} ${pg.dark ? "is-dark" : ""}`}
              onClick={() => setSelectedPageIdx(idx)}
            >
              <span className="pill-num">{String(pg.pageNumber).padStart(2, "0")}</span>
              <span className="pill-label">{pg.label}</span>
            </button>
          ))}
        </div>

        {currentPresPage && (
          <div style={{ maxWidth: 940, margin: "0 auto" }}>
            <MoodBoardPresentationSheet moodBoard={liveBoard} page={currentPresPage} />
          </div>
        )}
      </div>

      {/* Category Tabs Strip */}
      <div className="mb-review-category-tabs-row" role="tablist">
        {categories.map((cat) => {
          const isTabActive = cat.id === activeCategory?.id;
          const imgCount = cat.images?.length || 0;

          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isTabActive}
              className={`mb-review-cat-tab ${isTabActive ? "is-active" : ""}`}
              onClick={() => setActiveTabCatId(cat.id)}
            >
              <Folder size={15} />
              <span>{cat.name}</span>
              <span className="tab-count-pill">{imgCount}</span>
            </button>
          );
        })}
      </div>

      {/* Room Assets Breakdown */}
      <div className="mb-review-canvas-wrapper">
        <div className="mb-review-canvas-header">
          <div>
            <h3 className="mb-review-active-cat-title">{activeCategory?.name}</h3>
            <p className="mb-review-active-cat-sub">
              Layout: <strong>{activeCategory?.layoutType || templateInfo?.name}</strong>
            </p>
          </div>
          <button
            type="button"
            className="mb-review-edit-cat-btn"
            onClick={onBackToEdit}
          >
            Edit Content
          </button>
        </div>

        {activeCategory && activeCategory.images && activeCategory.images.length > 0 ? (
          <div className="mb-review-images-grid">
            {activeCategory.images.map((img, idx) => (
              <div key={img.id || idx} className="mb-review-image-card">
                <div className="mb-review-img-box">
                  <img
                    src={img.previewUrl}
                    alt={img.title || img.name}
                    className="mb-review-img"
                  />
                </div>
                <div className="mb-review-img-footer">
                  <span className="mb-review-img-title">
                    {img.title || img.name || "Untitled Image"}
                  </span>
                  <span className="mb-review-img-num">0{idx + 1}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mb-review-empty-cat">
            <p>No images uploaded in this category.</p>
          </div>
        )}
      </div>

      <div className="mb-review-bottom-actions">
        <button
          type="button"
          className="mb-review-btn-secondary"
          onClick={onBackToEdit}
          disabled={isSaving}
        >
          <ArrowLeft size={16} />
          <span>Back to Add Content</span>
        </button>

        <div className="mb-review-bottom-right">
          <button
            type="button"
            className="mb-review-btn-draft"
            onClick={onSaveDraft}
            disabled={isSaving}
          >
            {isEditMode ? "Save Changes" : "Save as Draft"}
          </button>

          <button
            type="button"
            className="mb-review-btn-create"
            onClick={onCreate}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : isEditMode ? "Save & Complete" : "Create Moodboard"}
          </button>
        </div>
      </div>
    </div>
  );
}
