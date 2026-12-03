"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  FileText,
  Download,
  BookOpen,
  LayoutGrid,
} from "lucide-react";
import type {
  MoodBoard,
  MoodBoardCategory,
  MoodBoardPresentationData,
  MoodBoardTemplateLayout,
} from "@/lib/mood-boards/types";
import { buildPresentationPages, normalizeMoodBoard } from "@/lib/mood-boards/presentation";
import MoodBoardTemplateSelector from "./MoodBoardTemplateSelector";
import MoodBoardFullscreenModal from "./MoodBoardFullscreenModal";
import MoodBoardPresentationSheet from "./MoodBoardPresentationSheet";

export interface MoodBoardPreviewProps {
  name: string;
  projectName: string;
  leadName?: string;
  clientName?: string;
  description?: string;
  categories: MoodBoardCategory[];
  activeCategory: MoodBoardCategory;
  selectedTemplate: MoodBoardTemplateLayout;
  onSelectTemplate: (template: MoodBoardTemplateLayout) => void;
  onSelectCategory: (categoryId: string) => void;
  coverImage?: string;
  onSetCoverImage?: (url: string) => void;
  onChangeTemplate?: () => void;
  // Architectural presentation integration
  presentation?: MoodBoardPresentationData;
  activeSectionKey?: string;
  onPreviewExactPdf?: () => void;
  onDownloadPdf?: () => void;
  isDownloadingPdf?: boolean;
}

export default function MoodBoardPreview({
  name,
  projectName,
  leadName,
  clientName,
  description,
  categories,
  activeCategory,
  selectedTemplate = "grid-4x4",
  onSelectTemplate,
  onSelectCategory,
  coverImage,
  presentation,
  activeSectionKey,
  onPreviewExactPdf,
  onDownloadPdf,
  isDownloadingPdf = false,
}: MoodBoardPreviewProps) {
  const [previewTab, setPreviewTab] = useState<"presentation" | "room-grid">("presentation");
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const [pageIdx, setPageIdx] = useState(0);

  const liveBoard: MoodBoard = useMemo(
    () =>
      normalizeMoodBoard({
        id: "preview",
        name: name || "Untitled Moodboard",
        description,
        projectId: "",
        projectName: projectName || "Project",
        clientId: "",
        clientName: clientName || "Client",
        leadName,
        selectedTemplate,
        categories,
        images: categories.flatMap((c) => c.images || []),
        status: "DRAFT",
        createdBy: leadName || "Team member",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        coverImage,
        presentation,
      }),
    [name, description, projectName, clientName, leadName, selectedTemplate, categories, coverImage, presentation]
  );

  const presentationPages = useMemo(
    () => buildPresentationPages(liveBoard, { mode: "preview" }),
    [liveBoard]
  );

  // Sync preview page when user switches editor section
  useEffect(() => {
    if (!activeSectionKey || presentationPages.length === 0) return;
    let targetIdx = -1;
    if (activeSectionKey === "general") {
      targetIdx = presentationPages.findIndex((p) => p.kind === "cover");
    } else if (activeSectionKey === "aboutStudio") {
      targetIdx = presentationPages.findIndex((p) => p.kind === "about-studio");
    } else if (activeSectionKey === "rooms") {
      targetIdx = presentationPages.findIndex(
        (p) => p.kind === "room" && p.room?.id === activeCategory.id
      );
      if (targetIdx === -1) {
        targetIdx = presentationPages.findIndex((p) => p.kind === "room");
      }
    } else if (activeSectionKey === "materials") {
      targetIdx = presentationPages.findIndex((p) => p.kind === "materials");
    } else if (activeSectionKey === "services") {
      targetIdx = presentationPages.findIndex((p) => p.kind === "services");
    } else if (activeSectionKey === "designProcess") {
      targetIdx = presentationPages.findIndex((p) => p.kind === "design-process");
    } else if (activeSectionKey === "contact") {
      targetIdx = presentationPages.findIndex((p) => p.kind === "contact");
    }
    if (targetIdx >= 0) {
      setPageIdx(targetIdx);
    }
  }, [activeSectionKey, activeCategory.id, presentationPages]);

  const safePageIdx = Math.min(pageIdx, Math.max(0, presentationPages.length - 1));
  const activePresPage = presentationPages[safePageIdx] || presentationPages[0];

  const currentIndex = categories.findIndex((c) => c.id === activeCategory.id);
  const totalCategories = categories.length;
  const prevCategory = currentIndex > 0 ? categories[currentIndex - 1] : null;
  const nextCategory =
    currentIndex < totalCategories - 1 ? categories[currentIndex + 1] : null;

  const renderTemplateCanvas = (cat: MoodBoardCategory, isFullscreen = false) => {
    const images = cat.images || [];

    if (images.length === 0) {
      return (
        <div className="mb-canvas-empty-state">
          <div className="mb-canvas-empty-icon-wrap">
            <ImageIcon size={38} className="text-slate-400" />
          </div>
          <h4 className="mb-canvas-empty-title">
            No images in {cat.name} yet
          </h4>
          <p className="mb-canvas-empty-sub">
            Upload images in the left panel to see this {selectedTemplate.toUpperCase()} layout come to life.
          </p>
        </div>
      );
    }

    switch (selectedTemplate) {
      case "grid-4x4":
        return (
          <div className={`preview-image-grid mb-layout-canvas layout-grid-4x4 ${isFullscreen ? "is-fullscreen" : ""}`}>
            {images.map((img, idx) => (
              <div key={img.id || idx} className="mb-canvas-card card-grid-4x4">
                <div className="mb-canvas-img-box">
                  <img src={img.previewUrl} alt={img.title || img.name} className="mb-canvas-img" loading="lazy" />
                </div>
                <div className="mb-canvas-card-footer">
                  <span className="mb-canvas-img-title">{img.title || img.name}</span>
                </div>
              </div>
            ))}
          </div>
        );

      case "collage":
        return (
          <div className={`mb-layout-canvas layout-collage ${isFullscreen ? "is-fullscreen" : ""}`}>
            {images.map((img, idx) => {
              const isHero = idx === 0;
              const isTall = idx === 1;
              const isWide = idx === 3;
              let cardClass = "card-collage-standard";
              if (isHero) cardClass = "card-collage-hero";
              else if (isTall) cardClass = "card-collage-tall";
              else if (isWide) cardClass = "card-collage-wide";

              return (
                <div key={img.id || idx} className={`mb-canvas-card ${cardClass}`}>
                  <div className="mb-canvas-img-box">
                    <img src={img.previewUrl} alt={img.title || img.name} className="mb-canvas-img" loading="lazy" />
                  </div>
                  <div className="mb-canvas-card-footer">
                    <span className="mb-canvas-img-title">{img.title || img.name}</span>
                  </div>
                </div>
              );
            })}
          </div>
        );

      case "modern":
        return (
          <div className={`mb-layout-canvas layout-modern ${isFullscreen ? "is-fullscreen" : ""}`}>
            {images.map((img, idx) => (
              <div key={img.id || idx} className={`mb-canvas-card card-modern ${idx % 3 === 0 ? "span-two" : ""}`}>
                <div className="mb-canvas-img-box">
                  <img src={img.previewUrl} alt={img.title || img.name} className="mb-canvas-img" loading="lazy" />
                </div>
                <div className="mb-canvas-card-footer modern-footer">
                  <span className="mb-canvas-img-index">0{idx + 1}</span>
                  <span className="mb-canvas-img-title">{img.title || img.name}</span>
                </div>
              </div>
            ))}
          </div>
        );

      case "minimal":
        return (
          <div className={`mb-layout-canvas layout-minimal ${isFullscreen ? "is-fullscreen" : ""}`}>
            {images.map((img, idx) => (
              <div key={img.id || idx} className="mb-canvas-card card-minimal">
                <div className="mb-canvas-img-box minimal-box">
                  <img src={img.previewUrl} alt={img.title || img.name} className="mb-canvas-img" loading="lazy" />
                </div>
                <div className="mb-canvas-card-footer minimal-footer">
                  <span className="mb-canvas-img-title">{img.title || img.name}</span>
                  <span className="mb-canvas-minimal-dot">•</span>
                  <span className="mb-canvas-minimal-cat">{cat.name}</span>
                </div>
              </div>
            ))}
          </div>
        );

      case "magazine":
        return (
          <div className={`mb-layout-canvas layout-magazine ${isFullscreen ? "is-fullscreen" : ""}`}>
            {images.length > 0 && (
              <div className="mb-mag-hero-column">
                <div className="mb-canvas-card card-mag-hero">
                  <div className="mb-canvas-img-box mag-hero-box">
                    <img src={images[0].previewUrl} alt={images[0].title || images[0].name} className="mb-canvas-img" loading="lazy" />
                    <div className="mb-mag-hero-badge">Featured Concept</div>
                  </div>
                  <div className="mb-canvas-card-footer mag-hero-footer">
                    <h5 className="mb-mag-title">{images[0].title || images[0].name}</h5>
                    <p className="mb-mag-sub">{cat.name} Signature Study</p>
                  </div>
                </div>
              </div>
            )}
            {images.length > 1 && (
              <div className="mb-mag-support-column">
                {images.slice(1).map((img, idx) => (
                  <div key={img.id || idx} className="mb-canvas-card card-mag-support">
                    <div className="mb-canvas-img-box mag-support-box">
                      <img src={img.previewUrl} alt={img.title || img.name} className="mb-canvas-img" loading="lazy" />
                    </div>
                    <div className="mb-canvas-card-footer">
                      <span className="mb-canvas-img-title">{img.title || img.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );

      case "split":
        return (
          <div className={`mb-layout-canvas layout-split ${isFullscreen ? "is-fullscreen" : ""}`}>
            <div className="mb-split-col mb-split-col-left">
              {images
                .filter((_, i) => i % 2 === 0)
                .map((img, idx) => (
                  <div key={img.id || idx} className="mb-canvas-card card-split">
                    <div className="mb-canvas-img-box">
                      <img src={img.previewUrl} alt={img.title || img.name} className="mb-canvas-img" loading="lazy" />
                    </div>
                    <div className="mb-canvas-card-footer">
                      <span className="mb-canvas-img-title">{img.title || img.name}</span>
                    </div>
                  </div>
                ))}
            </div>
            <div className="mb-split-divider-line" />
            <div className="mb-split-col mb-split-col-right">
              {images
                .filter((_, i) => i % 2 === 1)
                .map((img, idx) => (
                  <div key={img.id || idx} className="mb-canvas-card card-split">
                    <div className="mb-canvas-img-box">
                      <img src={img.previewUrl} alt={img.title || img.name} className="mb-canvas-img" loading="lazy" />
                    </div>
                    <div className="mb-canvas-card-footer">
                      <span className="mb-canvas-img-title">{img.title || img.name}</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <section className="moodboard-preview-panel mb-preview-panel" aria-labelledby="mb-template-heading">
      {/* Top Bar: Presentation Preview Switcher & PDF Export */}
      <div className="mb-pres-toolbar-card">
        <div className="mb-pres-mode-tabs" role="tablist" aria-label="Preview view modes">
          <button
            type="button"
            role="tab"
            aria-selected={previewTab === "presentation"}
            className={`mb-pres-mode-tab ${previewTab === "presentation" ? "is-active" : ""}`}
            onClick={() => setPreviewTab("presentation")}
          >
            <BookOpen size={14} />
            <span>Presentation Pages ({presentationPages.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewTab === "room-grid"}
            className={`mb-pres-mode-tab ${previewTab === "room-grid" ? "is-active" : ""}`}
            onClick={() => setPreviewTab("room-grid")}
          >
            <LayoutGrid size={14} />
            <span>Room Grid Layouts</span>
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {onPreviewExactPdf && (
            <button
              type="button"
              className="mb-btn mb-btn-secondary"
              style={{ height: 34, padding: "0 12px", fontSize: 12 }}
              onClick={onPreviewExactPdf}
            >
              <FileText size={14} />
              <span>Preview PDF</span>
            </button>
          )}
          {onDownloadPdf && (
            <button
              type="button"
              className="mb-btn mb-btn-primary"
              style={{ height: 34, padding: "0 12px", fontSize: 12 }}
              disabled={isDownloadingPdf}
              onClick={onDownloadPdf}
            >
              <Download size={14} />
              <span>{isDownloadingPdf ? "Exporting..." : "Download PDF"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Presentation Deck View (A4 Landscape Architectural Template) */}
      {previewTab === "presentation" && activePresPage && (
        <div className="moodboard-preview-canvas mb-preview-inner-card mb-preview-canvas-card">
          <div className="preview-title-row mb-preview-canvas-header">
            <div className="mb-preview-header-meta">
              <div className="mb-preview-category-tag-row">
                <span className="mb-active-cat-dash">—</span>
                <span className="mb-active-cat-name">{activePresPage.label}</span>
                <span className={`mb-theme-badge ${activePresPage.dark ? "dark" : "light"}`}>
                  {activePresPage.dark ? "Dark Page" : "Light Page"}
                </span>
              </div>
            </div>

            <div className="mb-preview-header-actions-group">
              <div className="mb-preview-sub-breadcrumb">
                <span className="mb-preview-proj-name">{projectName || "Project"}</span>
                <span className="mb-preview-sep">|</span>
                <span className="mb-preview-board-name">
                  {name.trim() || "Untitled Moodboard"}
                </span>
              </div>
            </div>
          </div>

          <div style={{ width: "100%", minWidth: 0, padding: "6px 0" }}>
            <MoodBoardPresentationSheet moodBoard={liveBoard} page={activePresPage} />
          </div>

          {/* Page Strip Pills */}
          <div className="mb-pres-page-pills">
            {presentationPages.map((pg, idx) => (
              <button
                key={pg.id}
                type="button"
                className={`mb-pres-page-pill ${idx === safePageIdx ? "is-active" : ""} ${pg.dark ? "is-dark" : ""}`}
                onClick={() => setPageIdx(idx)}
              >
                <span className="pill-num">{String(pg.pageNumber).padStart(2, "0")}</span>
                <span className="pill-label">{pg.label}</span>
              </button>
            ))}
          </div>

          {/* Page Navigation Bar */}
          <nav className="mb-preview-category-pagination" aria-label="Presentation Page Navigation">
            <div className="mb-preview-nav-controls">
              <button
                type="button"
                className="mb-page-nav-btn prev"
                disabled={safePageIdx <= 0}
                onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={16} />
                <span className="mb-nav-btn-label">Previous</span>
              </button>

              <div className="mb-pagination-counter-group">
                <span className="mb-pagination-current-label">{activePresPage.label}</span>
                <span className="mb-pagination-fraction">
                  Page {activePresPage.pageNumber} / {activePresPage.totalPages}
                </span>
              </div>

              <button
                type="button"
                className="mb-page-nav-btn next"
                disabled={safePageIdx >= presentationPages.length - 1}
                onClick={() => setPageIdx((i) => Math.min(presentationPages.length - 1, i + 1))}
              >
                <span className="mb-nav-btn-label">Next</span>
                <ChevronRight size={16} />
              </button>
            </div>

            <button
              type="button"
              className="mb-btn-fullscreen"
              onClick={() => setIsFullscreenOpen(true)}
              title="View presentation in fullscreen"
            >
              <Maximize2 size={15} />
              <span>Fullscreen</span>
            </button>
          </nav>
        </div>
      )}

      {/* Room Grid Layout Selector & Preview (preserved cleanly for room grid inspection) */}
      <div style={{ display: previewTab === "room-grid" ? "flex" : "none", flexDirection: "column", gap: 16 }}>
        <MoodBoardTemplateSelector
          selectedTemplate={selectedTemplate}
          onSelectTemplate={onSelectTemplate}
        />

        <div className="moodboard-preview-canvas mb-preview-inner-card mb-preview-canvas-card">
          <div className="preview-title-row mb-preview-canvas-header">
            <div className="mb-preview-header-meta">
              <div className="mb-preview-category-tag-row">
                <span className="mb-active-cat-dash">—</span>
                <span className="mb-active-cat-name">{activeCategory.name}</span>
              </div>
            </div>

            <div className="mb-preview-header-actions-group">
              <div className="mb-preview-sub-breadcrumb">
                <span className="mb-preview-proj-name">{projectName || "Select Project"}</span>
                <span className="mb-preview-sep">|</span>
                <span className="mb-preview-board-name">
                  {name.trim() || "Untitled Moodboard"}
                </span>
              </div>
            </div>
          </div>

          <div className="mb-canvas-viewport">
            {renderTemplateCanvas(activeCategory, false)}
          </div>

          <nav className="mb-preview-category-pagination" aria-label="Category Preview Navigation">
            <div className="mb-preview-nav-controls">
              <button
                type="button"
                className="mb-page-nav-btn prev"
                disabled={currentIndex <= 0}
                onClick={() => prevCategory && onSelectCategory(prevCategory.id)}
                title={prevCategory ? `Previous: ${prevCategory.name}` : "No previous category"}
              >
                <ChevronLeft size={16} />
                <span className="mb-nav-btn-label">{prevCategory ? prevCategory.name : "Previous"}</span>
              </button>

              <div className="mb-pagination-counter-group">
                <span className="mb-pagination-current-label">{activeCategory.name}</span>
                <span className="mb-pagination-fraction">
                  {currentIndex + 1} / {totalCategories}
                </span>
              </div>

              <button
                type="button"
                className="mb-page-nav-btn next"
                disabled={currentIndex >= totalCategories - 1}
                onClick={() => nextCategory && onSelectCategory(nextCategory.id)}
                title={nextCategory ? `Next: ${nextCategory.name}` : "No next category"}
              >
                <span className="mb-nav-btn-label">{nextCategory ? nextCategory.name : "Next"}</span>
                <ChevronRight size={16} />
              </button>
            </div>

            <button
              type="button"
              className="mb-btn-fullscreen"
              onClick={() => setIsFullscreenOpen(true)}
              title="View in full-screen overlay"
            >
              <Maximize2 size={15} />
              <span>Fullscreen</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Fullscreen Presentation Modal */}
      <MoodBoardFullscreenModal
        isOpen={isFullscreenOpen}
        onClose={() => setIsFullscreenOpen(false)}
        categories={categories}
        activeCategoryId={activeCategory.id}
        onSelectCategory={onSelectCategory}
        selectedTemplate={selectedTemplate}
        moodboardName={name}
        projectName={projectName}
        renderTemplateCanvas={renderTemplateCanvas}
        presentationBoard={liveBoard}
        presentationPages={presentationPages}
        activePageIndex={safePageIdx}
        onPageIndexChange={setPageIdx}
      />
    </section>
  );
}
