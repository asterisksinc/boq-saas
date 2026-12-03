"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import type { MoodBoard, MoodBoardCategory, MoodBoardTemplateLayout } from "@/lib/mood-boards/types";
import type { PresentationPage } from "@/lib/mood-boards/presentation";
import MoodBoardPresentationSheet from "./MoodBoardPresentationSheet";

export interface MoodBoardFullscreenModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: MoodBoardCategory[];
  activeCategoryId: string;
  onSelectCategory: (id: string) => void;
  selectedTemplate: MoodBoardTemplateLayout;
  moodboardName: string;
  projectName: string;
  renderTemplateCanvas: (category: MoodBoardCategory, isFullscreen?: boolean) => React.ReactNode;
  presentationBoard?: MoodBoard;
  presentationPages?: PresentationPage[];
  activePageIndex?: number;
  onPageIndexChange?: (idx: number) => void;
}

export default function MoodBoardFullscreenModal({
  isOpen,
  onClose,
  categories,
  activeCategoryId,
  onSelectCategory,
  moodboardName,
  projectName,
  renderTemplateCanvas,
  presentationBoard,
  presentationPages,
  activePageIndex = 0,
  onPageIndexChange,
}: MoodBoardFullscreenModalProps) {
  const isPresentationMode = Boolean(
    presentationBoard && presentationPages && presentationPages.length > 0 && onPageIndexChange
  );

  const currentIndex = categories.findIndex((c) => c.id === activeCategoryId);
  const activeCategory =
    categories[currentIndex] || categories[0] || { id: "default", name: "General", images: [] };

  const totalCount = isPresentationMode ? presentationPages!.length : categories.length;
  const activeIdx = isPresentationMode ? activePageIndex : currentIndex;

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") {
        if (isPresentationMode && onPageIndexChange && activePageIndex > 0) {
          onPageIndexChange(activePageIndex - 1);
        } else if (!isPresentationMode && currentIndex > 0) {
          onSelectCategory(categories[currentIndex - 1].id);
        }
      }
      if (e.key === "ArrowRight") {
        if (isPresentationMode && onPageIndexChange && activePageIndex < presentationPages!.length - 1) {
          onPageIndexChange(activePageIndex + 1);
        } else if (!isPresentationMode && currentIndex < categories.length - 1) {
          onSelectCategory(categories[currentIndex + 1].id);
        }
      }
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    isOpen,
    onClose,
    currentIndex,
    categories,
    onSelectCategory,
    isPresentationMode,
    activePageIndex,
    onPageIndexChange,
    presentationPages,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePrev = () => {
    if (isPresentationMode && onPageIndexChange && activePageIndex > 0) {
      onPageIndexChange(activePageIndex - 1);
    } else if (!isPresentationMode && currentIndex > 0) {
      onSelectCategory(categories[currentIndex - 1].id);
    }
  };

  const handleNext = () => {
    if (isPresentationMode && onPageIndexChange && activePageIndex < presentationPages!.length - 1) {
      onPageIndexChange(activePageIndex + 1);
    } else if (!isPresentationMode && currentIndex < categories.length - 1) {
      onSelectCategory(categories[currentIndex + 1].id);
    }
  };

  const currentPresPage = isPresentationMode
    ? presentationPages![Math.min(activePageIndex, presentationPages!.length - 1)]
    : null;

  return createPortal((
    <div
      className="mb-fullscreen-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Fullscreen Moodboard Preview"
    >
      <div className="mb-fullscreen-topbar">
        <div className="mb-fullscreen-title-area">
          <span className="mb-fullscreen-badge">Fullscreen Preview</span>
          <h2 className="mb-fullscreen-board-title">
            {currentPresPage ? currentPresPage.label : activeCategory.name}
          </h2>
          <span className="mb-fullscreen-meta-sub">
            {projectName || "Project"} | {moodboardName || "Moodboard"}
          </span>
        </div>

        <div className="mb-fullscreen-nav-center">
          <button
            type="button"
            className="mb-fs-nav-btn"
            disabled={activeIdx <= 0}
            onClick={handlePrev}
            title="Previous (Arrow Left)"
          >
            <ChevronLeft size={18} />
          </button>

          <span className="mb-fs-page-indicator">
            {currentPresPage ? currentPresPage.label : activeCategory.name} ({activeIdx + 1} / {totalCount})
          </span>

          <button
            type="button"
            className="mb-fs-nav-btn"
            disabled={activeIdx >= totalCount - 1}
            onClick={handleNext}
            title="Next (Arrow Right)"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <button
          type="button"
          className="mb-fullscreen-close-btn"
          onClick={onClose}
          aria-label="Exit fullscreen"
          title="Exit fullscreen (Esc)"
        >
          <X size={20} />
        </button>
      </div>

      <div className="mb-fullscreen-content-viewport">
        <div className={`mb-fullscreen-canvas-wrapper ${isPresentationMode ? "is-presentation" : ""}`}>
          {currentPresPage && presentationBoard ? (
            <MoodBoardPresentationSheet moodBoard={presentationBoard} page={currentPresPage} />
          ) : (
            renderTemplateCanvas(activeCategory, true)
          )}
        </div>
      </div>
    </div>
  ), document.body);
}
