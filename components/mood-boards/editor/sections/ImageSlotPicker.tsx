"use client";

import React, { useRef, useState } from "react";
import { UploadCloud, X, Images, Move, Loader2 } from "lucide-react";
import { processUploadedImage } from "@/lib/mood-boards/image-utils";
import type { ImageCropSettings, MoodBoardImage } from "@/lib/mood-boards/types";

interface ImageSlotPickerProps {
  label: string;
  hint?: string;
  image?: MoodBoardImage | null;
  availableImages?: MoodBoardImage[];
  moodBoardId?: string;
  sectionRole?: string;
  aspectRatio?: string;
  onChange: (image: MoodBoardImage | null) => void;
}

export default function ImageSlotPicker({
  label,
  hint,
  image,
  availableImages = [],
  moodBoardId,
  sectionRole = "general",
  aspectRatio = "16 / 10",
  onChange,
}: ImageSlotPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showCrop, setShowCrop] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await processUploadedImage(files[0], 0, {
        moodBoardId,
        sectionRole,
      });
      onChange(uploaded);
    } catch (err: any) {
      setError(err?.message || "Failed to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const crop: ImageCropSettings = image?.cropSettings || { x: 50, y: 50, zoom: 1 };

  const updateCrop = (patch: Partial<ImageCropSettings>) => {
    if (!image) return;
    onChange({
      ...image,
      cropSettings: {
        x: patch.x ?? crop.x,
        y: patch.y ?? crop.y,
        zoom: patch.zoom ?? crop.zoom ?? 1,
      },
    });
  };

  return (
    <div className="mb-slot-picker">
      <div className="mb-slot-header">
        <label className="mb-editor-label" style={{ marginBottom: 0 }}>
          <span>{label}</span>
        </label>
        <div className="mb-slot-header-actions">
          {availableImages.length > 0 && (
            <button
              type="button"
              className="mb-mini-link-btn"
              onClick={() => setShowLibrary((v) => !v)}
            >
              <Images size={13} />
              <span>{showLibrary ? "Hide Library" : "Pick Uploaded"}</span>
            </button>
          )}
          {image && (
            <button
              type="button"
              className="mb-mini-link-btn"
              onClick={() => setShowCrop((v) => !v)}
            >
              <Move size={13} />
              <span>{showCrop ? "Done Crop" : "Reposition"}</span>
            </button>
          )}
        </div>
      </div>

      {hint && <p className="mb-slot-hint">{hint}</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
        style={{ display: "none" }}
        onChange={(e) => handleFile(e.target.files)}
      />

      {image?.previewUrl ? (
        <div className="mb-slot-preview-box" style={{ aspectRatio }}>
          <img
            src={image.previewUrl}
            alt={image.title || image.name || label}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `${crop.x}% ${crop.y}%`,
              transform: crop.zoom && crop.zoom !== 1 ? `scale(${crop.zoom})` : undefined,
              transformOrigin: `${crop.x}% ${crop.y}%`,
            }}
          />
          <div className="mb-slot-overlay-actions">
            <button
              type="button"
              className="mb-slot-btn"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 size={13} className="animate-spin" /> : "Replace"}
            </button>
            <button
              type="button"
              className="mb-slot-btn danger"
              onClick={() => onChange(null)}
              aria-label={`Remove ${label}`}
            >
              <X size={13} />
            </button>
          </div>
        </div>
      ) : (
        <div
          className="mb-slot-dropzone"
          onClick={() => !uploading && inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (!uploading) handleFile(e.dataTransfer.files);
          }}
        >
          {uploading ? (
            <Loader2 size={20} className="animate-spin text-blue-600" />
          ) : (
            <UploadCloud size={20} className="text-slate-400" />
          )}
          <span>{uploading ? "Uploading..." : "Upload or drop image"}</span>
        </div>
      )}

      {showCrop && image && (
        <div className="mb-crop-controls">
          <label>
            <span>Horizontal ({crop.x}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={crop.x}
              onChange={(e) => updateCrop({ x: Number(e.target.value) })}
            />
          </label>
          <label>
            <span>Vertical ({crop.y}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={crop.y}
              onChange={(e) => updateCrop({ y: Number(e.target.value) })}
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
              onChange={(e) => updateCrop({ zoom: Number(e.target.value) })}
            />
          </label>
        </div>
      )}

      {showLibrary && availableImages.length > 0 && (
        <div className="mb-library-picker-grid">
          {availableImages.map((item) => (
            <button
              key={item.id}
              type="button"
              className="mb-library-thumb-btn"
              onClick={() => {
                onChange({ ...item, cropSettings: item.cropSettings || { x: 50, y: 50, zoom: 1 } });
                setShowLibrary(false);
              }}
              title={item.title || item.name}
            >
              <img src={item.previewUrl} alt={item.title || item.name} />
            </button>
          ))}
        </div>
      )}

      {error && <p className="mb-editor-error-msg">{error}</p>}
    </div>
  );
}
