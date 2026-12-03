"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import type { ImageCropSettings } from "@/lib/mood-boards/types";

export interface EditImageMetaPayload {
  title: string;
  caption?: string;
  label?: string;
  cropSettings?: ImageCropSettings;
}

export interface EditImageTitleModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTitle: string;
  currentCaption?: string;
  currentLabel?: string;
  currentCrop?: ImageCropSettings;
  imageThumbnail?: string;
  onSaveTitle: (newTitle: string, meta?: EditImageMetaPayload) => void | Promise<void>;
}

export default function EditImageTitleModal({
  isOpen,
  onClose,
  currentTitle,
  currentCaption = "",
  currentLabel = "",
  currentCrop = { x: 50, y: 50, zoom: 1 },
  imageThumbnail,
  onSaveTitle,
}: EditImageTitleModalProps) {
  const [title, setTitle] = useState(currentTitle);
  const [caption, setCaption] = useState(currentCaption);
  const [label, setLabel] = useState(currentLabel);
  const [crop, setCrop] = useState<ImageCropSettings>(currentCrop);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(currentTitle);
      setCaption(currentCaption);
      setLabel(currentLabel);
      setCrop(currentCrop || { x: 50, y: 50, zoom: 1 });
      setError(null);
      setIsSaving(false);
      window.requestAnimationFrame(() => titleInputRef.current?.focus());
    }
  }, [isOpen, currentTitle, currentCaption, currentLabel, currentCrop]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSaving) onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSaving) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Image title is required");
      return;
    }
    setIsSaving(true);
    try {
      await onSaveTitle(trimmed, {
        title: trimmed,
        caption: caption.trim(),
        label: label.trim(),
        cropSettings: crop,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update image title");
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="new-mb-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-img-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mb-category-dialog" style={{ maxWidth: 480 }}>
        <div className="mb-category-dialog-header">
          <div className="mb-cat-dialog-title-group">
            <div className="mb-cat-icon-badge" />
            <div>
              <h3 id="edit-img-title" className="mb-category-dialog-title" style={{ fontSize: "1.25rem" }}>
                Edit Image Title
              </h3>
              <p className="mb-cat-dialog-sub">
                Customize title, caption, label, and crop framing for the PDF presentation.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="new-mb-close-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave}>
          <div className="mb-category-dialog-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {imageThumbnail && (
              <div className="mb-title-modal-preview">
                <img
                  src={imageThumbnail}
                  alt={currentTitle}
                  className="mb-title-modal-img"
                  style={{
                    objectFit: "cover",
                    objectPosition: `${crop.x}% ${crop.y}%`,
                    transform: crop.zoom && crop.zoom !== 1 ? `scale(${crop.zoom})` : undefined,
                  }}
                />
              </div>
            )}

            <div className="mb-editor-field">
              <label htmlFor="img-title-input" className="mb-editor-label">
                <span>Image Title</span>
                <span className="mb-required-star">*</span>
              </label>
              <input
                ref={titleInputRef}
                id="img-title-input"
                type="text"
                placeholder="e.g. Bed & Headboard, Travertine Coffee Table..."
                value={title}
                disabled={isSaving}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (error) setError(null);
                }}
                className={`mb-editor-input ${error ? "error" : ""}`}
              />
              {error && <p className="mb-editor-error-msg">{error}</p>}
            </div>

            <div className="mb-two-col-row">
              <div className="mb-editor-field flex-1">
                <label htmlFor="img-label-input" className="mb-editor-label">
                  <span>Label Override</span>
                  <span className="mb-optional-badge">(Optional)</span>
                </label>
                <input
                  id="img-label-input"
                  type="text"
                  placeholder="Default: (I), (II)..."
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  className="mb-editor-input"
                />
              </div>
              <div className="mb-editor-field flex-1">
                <label htmlFor="img-caption-input" className="mb-editor-label">
                  <span>Caption</span>
                  <span className="mb-optional-badge">(Optional)</span>
                </label>
                <input
                  id="img-caption-input"
                  type="text"
                  placeholder="Optional caption text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="mb-editor-input"
                />
              </div>
            </div>

            <div className="mb-crop-controls">
              <label>
                <span>Crop X ({crop.x}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={crop.x}
                  onChange={(e) => setCrop((c) => ({ ...c, x: Number(e.target.value) }))}
                />
              </label>
              <label>
                <span>Crop Y ({crop.y}%)</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={crop.y}
                  onChange={(e) => setCrop((c) => ({ ...c, y: Number(e.target.value) }))}
                />
              </label>
              <label>
                <span>Zoom ({(crop.zoom ?? 1).toFixed(1)}x)</span>
                <input
                  type="range"
                  min={1}
                  max={2}
                  step={0.05}
                  value={crop.zoom ?? 1}
                  onChange={(e) => setCrop((c) => ({ ...c, zoom: Number(e.target.value) }))}
                />
              </label>
            </div>
          </div>

          <div className="mb-category-dialog-footer">
            <button
              type="button"
              className="new-mb-btn-cancel"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="new-mb-btn-continue"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save Title"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
