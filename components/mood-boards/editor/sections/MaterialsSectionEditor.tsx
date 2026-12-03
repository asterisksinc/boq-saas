"use client";

import React, { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Loader2, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { generateId } from "@/lib/mood-boards/helpers";
import { processUploadedImage, validateMoodBoardImageFile } from "@/lib/mood-boards/image-utils";
import { formatRomanLabel, MATERIAL_CATEGORIES } from "@/lib/mood-boards/presentation";
import type { MoodBoardMaterial, MoodBoardMaterialsSection } from "@/lib/mood-boards/types";

interface MaterialsSectionEditorProps {
  value: MoodBoardMaterialsSection;
  moodBoardId?: string;
  onChange: (next: MoodBoardMaterialsSection) => void;
}

export default function MaterialsSectionEditor({
  value,
  moodBoardId,
  onChange,
}: MaterialsSectionEditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const items = (value.items || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploading(true);
    const created: MoodBoardMaterial[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const msg = validateMoodBoardImageFile(file);
      if (msg) {
        setError(msg);
        continue;
      }
      try {
        const img = await processUploadedImage(file, items.length + i, {
          moodBoardId,
          sectionRole: "material",
        });
        created.push({
          id: generateId("mat"),
          name: img.title || img.name || "Material Swatch",
          category: "Stone",
          description: "",
          finish: "",
          texture: "",
          color: "",
          supplier: "",
          referenceNumber: "",
          image: img,
          displayOrder: items.length + created.length,
        });
      } catch (err: any) {
        setError(err?.message || `Failed to upload "${file.name}".`);
      }
    }

    setUploading(false);
    if (created.length > 0) {
      onChange({ ...value, items: [...items, ...created] });
    }
  };

  const handleReplaceImage = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !replaceId) return;
    setUploading(true);
    setError(null);
    try {
      const img = await processUploadedImage(fileList[0], 0, {
        moodBoardId,
        sectionRole: "material",
      });
      onChange({
        ...value,
        items: items.map((m) => (m.id === replaceId ? { ...m, image: img } : m)),
      });
    } catch (err: any) {
      setError(err?.message || "Failed to replace material image.");
    } finally {
      setUploading(false);
      setReplaceId(null);
    }
  };

  const updateItem = (id: string, patch: Partial<MoodBoardMaterial>) => {
    onChange({
      ...value,
      items: items.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const removeItem = (id: string) => {
    onChange({
      ...value,
      items: items
        .filter((m) => m.id !== id)
        .map((m, idx) => ({ ...m, displayOrder: idx })),
    });
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange({
      ...value,
      items: copy.map((m, i) => ({ ...m, displayOrder: i })),
    });
  };

  return (
    <section className="mb-section-card" aria-label="Materials Configuration">
      <div className="mb-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 className="mb-section-heading">Materials (Dark Grid Page 6)</h2>
        <span className="mb-categories-total-badge">
          {items.length} {items.length === 1 ? "Material" : "Materials"}
        </span>
      </div>

      <div className="mb-inner-white-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="mb-two-col-row" style={{ alignItems: "end" }}>
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-materials-title" className="mb-editor-label">
              <span>Materials Section Title</span>
            </label>
            <input
              id="mb-materials-title"
              type="text"
              className="mb-editor-input"
              value={value.title}
              onChange={(e) => onChange({ ...value, title: e.target.value })}
              placeholder="Materials"
            />
          </div>

          <label className="mb-toggle-pill-label" style={{ marginBottom: 4 }}>
            <input
              type="checkbox"
              checked={Boolean(value.showDetails)}
              onChange={(e) => onChange({ ...value, showDetails: e.target.checked })}
            />
            <span>Show material names &amp; finishes below swatches (unchecked = Roman numerals only)</span>
          </label>
        </div>

        {/* Upload Zone */}
        <div
          className="mb-category-empty-dropzone"
          style={{ padding: "20px 16px" }}
          onClick={() => !uploading && fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!uploading) handleUpload(e.dataTransfer.files);
          }}
        >
          <input
            ref={fileRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            style={{ display: "none" }}
            onChange={(e) => handleUpload(e.target.files)}
          />
          <input
            ref={replaceRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            style={{ display: "none" }}
            onChange={(e) => handleReplaceImage(e.target.files)}
          />
          {uploading ? (
            <Loader2 size={24} className="animate-spin text-blue-600" />
          ) : (
            <UploadCloud size={24} className="text-blue-600" />
          )}
          <h4 className="mb-empty-upload-title" style={{ marginTop: 8 }}>
            {uploading ? "Uploading material swatches..." : "Upload Material Photographs & Swatches"}
          </h4>
          <p className="mb-empty-upload-sub">
            Rendered in a 4-column × 3-row dark architectural grid (auto-paginates over 12 items).
          </p>
        </div>

        {error && <p className="mb-editor-error-msg">{error}</p>}

        {/* Material Items List */}
        {items.length > 0 && (
          <div className="mb-materials-editor-list">
            {items.map((mat, idx) => (
              <div key={mat.id} className="mb-material-editor-card">
                <div className="mb-material-editor-thumb">
                  {mat.image?.previewUrl && (
                    <img src={mat.image.previewUrl} alt={mat.name} />
                  )}
                  <span className="mb-material-roman-badge">{formatRomanLabel(idx + 1)}</span>
                  <button
                    type="button"
                    className="mb-material-replace-btn"
                    onClick={() => {
                      setReplaceId(mat.id);
                      replaceRef.current?.click();
                    }}
                    title="Replace swatch image"
                  >
                    <RefreshCw size={12} />
                  </button>
                </div>

                <div className="mb-material-editor-fields">
                  <div className="mb-two-col-row">
                    <input
                      type="text"
                      className="mb-editor-input"
                      placeholder="Material Name"
                      value={mat.name}
                      onChange={(e) => updateItem(mat.id, { name: e.target.value })}
                    />
                    <select
                      className="mb-editor-select"
                      value={mat.category}
                      onChange={(e) => updateItem(mat.id, { category: e.target.value })}
                    >
                      {MATERIAL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-three-col-row">
                    <input
                      type="text"
                      className="mb-editor-input"
                      placeholder="Finish (e.g. Honed)"
                      value={mat.finish || ""}
                      onChange={(e) => updateItem(mat.id, { finish: e.target.value })}
                    />
                    <input
                      type="text"
                      className="mb-editor-input"
                      placeholder="Texture (e.g. Brushed)"
                      value={mat.texture || ""}
                      onChange={(e) => updateItem(mat.id, { texture: e.target.value })}
                    />
                    <input
                      type="text"
                      className="mb-editor-input"
                      placeholder="Color (e.g. Warm Grey)"
                      value={mat.color || ""}
                      onChange={(e) => updateItem(mat.id, { color: e.target.value })}
                    />
                  </div>

                  <div className="mb-two-col-row">
                    <input
                      type="text"
                      className="mb-editor-input"
                      placeholder="Supplier (optional)"
                      value={mat.supplier || ""}
                      onChange={(e) => updateItem(mat.id, { supplier: e.target.value })}
                    />
                    <input
                      type="text"
                      className="mb-editor-input"
                      placeholder="Reference No. (optional)"
                      value={mat.referenceNumber || ""}
                      onChange={(e) => updateItem(mat.id, { referenceNumber: e.target.value })}
                    />
                  </div>

                  <input
                    type="text"
                    className="mb-editor-input"
                    placeholder="Material Description (optional)"
                    value={mat.description || ""}
                    onChange={(e) => updateItem(mat.id, { description: e.target.value })}
                  />
                </div>

                <div className="mb-material-editor-actions">
                  <button
                    type="button"
                    className="mb-row-icon-btn"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    aria-label="Move material up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="mb-row-icon-btn"
                    disabled={idx === items.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    aria-label="Move material down"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="mb-row-icon-btn danger"
                    onClick={() => removeItem(mat.id)}
                    aria-label="Remove material"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
