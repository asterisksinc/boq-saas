"use client";

import React, { useState, useRef } from "react";
import {
  ChevronDown,
  ChevronUp,
  Plus,
  GripVertical,
  Trash2,
  Edit2,
  UploadCloud,
  X,
  Check,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import type {
  MoodBoardCategory,
  MoodBoardImage,
  MoodBoardRoomLayout,
} from "@/lib/mood-boards/types";
import {
  processUploadedImage,
  validateMoodBoardImageFile,
} from "@/lib/mood-boards/image-utils";
import { settleWithLimit } from "@/lib/mood-boards/flow";
import { ROOM_PRESETS, formatRomanLabel } from "@/lib/mood-boards/presentation";
import AddCategoryModal from "./AddCategoryModal";
import EditImageTitleModal, { type EditImageMetaPayload } from "./EditImageTitleModal";

const UPLOADS_AT_ONCE = 3;

export interface MoodBoardCategoriesProps {
  categories: MoodBoardCategory[];
  activeCategoryId: string;
  moodBoardId?: string;
  onSelectCategory: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onAddCategory: (name: string, description?: string) => void;
  onDeleteCategory: (id: string) => void;
  onRenameCategory: (id: string, newName: string) => void;
  onReorderCategories: (newOrder: MoodBoardCategory[]) => void;
  onUpdateCategoryMeta?: (categoryId: string, patch: Partial<MoodBoardCategory>) => void;
  onAddImagesToCategory: (categoryId: string, images: MoodBoardImage[]) => void;
  onRemoveImageFromCategory: (categoryId: string, imageId: string) => void;
  onReorderImagesInCategory?: (categoryId: string, images: MoodBoardImage[]) => void;
  onUpdateImageTitle: (
    categoryId: string,
    imageId: string,
    newTitle: string,
    meta?: EditImageMetaPayload
  ) => void;
  onReplaceImage?: (categoryId: string, imageId: string, newImage: MoodBoardImage) => void;
  activeGroupId?: string;
  onSelectGroup?: (groupId: string) => void;
}

export default function MoodBoardCategories({
  categories,
  activeCategoryId,
  moodBoardId,
  onSelectCategory,
  onToggleExpand,
  onAddCategory,
  onDeleteCategory,
  onRenameCategory,
  onReorderCategories,
  onUpdateCategoryMeta,
  onAddImagesToCategory,
  onRemoveImageFromCategory,
  onReorderImagesInCategory,
  onUpdateImageTitle,
  onReplaceImage,
}: MoodBoardCategoriesProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [editCatError, setEditCatError] = useState("");
  const [draggedCatIndex, setDraggedCatIndex] = useState<number | null>(null);
  const [draggedImg, setDraggedImg] = useState<{ catId: string; idx: number } | null>(null);

  const [titleModalState, setTitleModalState] = useState<{
    isOpen: boolean;
    categoryId: string;
    imageId: string;
    currentTitle: string;
    currentCaption?: string;
    currentLabel?: string;
    currentCrop?: MoodBoardImage["cropSettings"];
    thumbnail: string;
  }>({
    isOpen: false,
    categoryId: "",
    imageId: "",
    currentTitle: "",
    thumbnail: "",
  });

  const [dragOverCatId, setDragOverCatId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const replaceInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});
  const [replaceTarget, setReplaceTarget] = useState<{
    categoryId: string;
    imageId: string;
  } | null>(null);

  const handleStartRename = (cat: MoodBoardCategory, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCatId(cat.id);
    setEditCatName(cat.name);
    setEditCatError("");
  };

  const handleSaveRename = (catId: string) => {
    const trimmedName = editCatName.trim();
    if (!trimmedName) {
      setEditCatError("Category title is required");
      return;
    }
    onRenameCategory(catId, trimmedName);
    setEditCatError("");
    setEditingCatId(null);
  };

  const handleCancelRename = () => {
    setEditCatError("");
    setEditingCatId(null);
  };

  const handleDragStart = (index: number) => {
    setDraggedCatIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedCatIndex === null || draggedCatIndex === targetIndex) return;

    const updated = [...categories];
    const [moved] = updated.splice(draggedCatIndex, 1);
    updated.splice(targetIndex, 0, moved);
    setDraggedCatIndex(targetIndex);
    onReorderCategories(updated);
  };

  const handleDragEnd = () => {
    setDraggedCatIndex(null);
  };

  const handleImageDragOver = (e: React.DragEvent, catId: string, targetIdx: number) => {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedImg || draggedImg.catId !== catId || draggedImg.idx === targetIdx) return;
    const cat = categories.find((c) => c.id === catId);
    if (!cat || !cat.images) return;
    const updated = [...cat.images];
    const [moved] = updated.splice(draggedImg.idx, 1);
    updated.splice(targetIdx, 0, moved);
    const reindexed = updated.map((im, i) => ({ ...im, position: i }));
    setDraggedImg({ catId, idx: targetIdx });
    onReorderImagesInCategory?.(catId, reindexed);
  };

  const moveImageStep = (catId: string, idx: number, dir: -1 | 1) => {
    const cat = categories.find((c) => c.id === catId);
    if (!cat || !cat.images) return;
    const target = idx + dir;
    if (target < 0 || target >= cat.images.length) return;
    const updated = [...cat.images];
    const [moved] = updated.splice(idx, 1);
    updated.splice(target, 0, moved);
    onReorderImagesInCategory?.(
      catId,
      updated.map((im, i) => ({ ...im, position: i }))
    );
  };

  const handleFilesSelected = async (categoryId: string, fileList: FileList | File[] | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError(null);

    const validFiles: File[] = [];
    for (const f of Array.from(fileList)) {
      const msg = validateMoodBoardImageFile(f);
      if (msg) {
        setUploadError(msg);
      } else {
        validFiles.push(f);
      }
    }

    if (validFiles.length === 0) return;

    setIsUploading(categoryId);
    setUploadProgress(0);
    try {
      const cat = categories.find((c) => c.id === categoryId);
      const startPosition = cat?.images?.length || 0;

      const progress = validFiles.map(() => 0);
      const results = await settleWithLimit(validFiles, UPLOADS_AT_ONCE, (file, i) =>
        processUploadedImage(file, startPosition + i, {
          moodBoardId,
          sectionRole: "room",
          onProgress: (pct) => {
            progress[i] = pct;
            setUploadProgress(Math.round(progress.reduce((sum, p) => sum + p, 0) / progress.length));
          },
        })
      );

      const uploaded = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
      if (uploaded.length > 0) onAddImagesToCategory(categoryId, uploaded);

      const failed = validFiles.filter((_, i) => results[i].status === "rejected");
      if (failed.length > 0) {
        const first = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
        const reason = first.reason?.message || "Please try again.";
        setUploadError(
          `${failed.length} of ${validFiles.length} images did not upload (${failed
            .map((f) => f.name)
            .join(", ")}). ${reason}`
        );
      }
    } catch (err: any) {
      setUploadError(err?.message || "Failed to upload images.");
    } finally {
      setIsUploading(null);
      setUploadProgress(0);
    }
  };

  const handleReplaceFileSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !replaceTarget) return;
    const file = fileList[0];
    const msg = validateMoodBoardImageFile(file);
    if (msg) {
      setUploadError(msg);
      setReplaceTarget(null);
      return;
    }
    setIsUploading(replaceTarget.categoryId);
    setUploadError(null);
    try {
      const newImg = await processUploadedImage(file, 0, {
        moodBoardId,
        sectionRole: "room",
      });
      onReplaceImage?.(replaceTarget.categoryId, replaceTarget.imageId, newImg);
    } catch (err: any) {
      setUploadError(err?.message || "Failed to replace image.");
    } finally {
      setIsUploading(null);
      setReplaceTarget(null);
    }
  };

  const handleDeleteCategoryPrompt = (cat: MoodBoardCategory, e: React.MouseEvent) => {
    e.stopPropagation();
    const count = cat.images?.length || 0;
    if (count > 0) {
      const confirmed = window.confirm(
        `Category "${cat.name}" contains ${count} ${
          count === 1 ? "image" : "images"
        }. Are you sure you want to delete it? This cannot be undone.`
      );
      if (!confirmed) return;
    }
    onDeleteCategory(cat.id);
  };

  return (
    <section className="categories-section mb-section-card mb-categories-management" aria-labelledby="mb-categories-heading">
      <div className="mb-categories-header-wrap">
        <div className="mb-categories-header-left">
          <h2 id="mb-categories-heading" className="mb-categories-section-title">
            Categories &amp; Rooms
          </h2>
          <span className="mb-categories-total-badge">
            {categories.length} {categories.length === 1 ? "Category" : "Categories"}
          </span>
        </div>

        <button
          type="button"
          className="mb-btn-add-category"
          data-test="Add More Category"
          onClick={() => setIsAddModalOpen(true)}
          title="Add a new custom room or category"
        >
          <Plus size={16} />
          <span>Add Category</span>
        </button>
      </div>

      <p className="mb-categories-sub-hint">
        Open a room, add its images and give each one a title. Drag to reorder.
      </p>

      {/* Quick-add Room Presets */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
        {ROOM_PRESETS.filter(
          (preset) => !categories.some((c) => c.name.toLowerCase() === preset.toLowerCase())
        ).map((preset) => (
          <button
            key={preset}
            type="button"
            className="mb-preset-chip"
            onClick={() => onAddCategory(preset)}
          >
            + {preset}
          </button>
        ))}
      </div>

      {uploadError && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
            background: "var(--danger-bg)",
            border: "1px solid var(--danger-border)",
            borderRadius: 6,
            padding: "8px 12px",
            color: "var(--danger-fg)",
            fontSize: 13,
            marginBottom: 12,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <AlertCircle size={15} />
            {uploadError}
          </span>
          <button type="button" onClick={() => setUploadError(null)} style={{ border: "none", background: "transparent", cursor: "pointer" }}>
            <X size={14} />
          </button>
        </div>
      )}

      {categories.length === 0 && (
        <p className="mb-rooms-status">
          Choose a project in Details and its rooms appear here, or add a room above.
        </p>
      )}

      {/* Categories Accordion List */}
      <div className="mb-categories-accordion-list" role="list">
        {categories.map((category, index) => {
          const isSelected = category.id === activeCategoryId;
          const isExpanded = category.expanded ?? true;
          const images = category.images || [];
          const imageCount = images.length;
          const isCategoryUploading = isUploading === category.id;
          const isDragOver = dragOverCatId === category.id;
          const layoutType: MoodBoardRoomLayout =
            category.layoutType || (index === 2 ? "layout-b" : "layout-a");

          return (
            <div
              key={category.id}
              className={`mb-category-accordion-card ${
                isSelected ? "is-selected-category" : ""
              } ${isExpanded ? "is-expanded" : "is-collapsed"}`}
              draggable={!draggedImg}
              onDragStart={() => {
                if (!draggedImg) handleDragStart(index);
              }}
              onDragOver={(e) => {
                if (!draggedImg) handleDragOver(e, index);
              }}
              onDragEnd={handleDragEnd}
            >
              {/* Category Accordion Header */}
              <div
                className="category-header mb-category-accordion-header"
                onClick={() => {
                  onSelectCategory(category.id);
                  onToggleExpand(category.id);
                }}
                role="button"
                tabIndex={0}
                aria-expanded={isExpanded}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectCategory(category.id);
                    onToggleExpand(category.id);
                  }
                }}
              >
                <div className="mb-cat-head-left">
                  <div
                    className="mb-cat-drag-handle"
                    title="Drag to reorder category"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <GripVertical size={16} />
                  </div>

                  {editingCatId === category.id ? (
                    <div
                      className="mb-cat-inline-edit"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="mb-cat-inline-edit-row">
                        <input
                          type="text"
                          autoFocus
                          value={editCatName}
                          aria-label={`Edit category title for ${category.name}`}
                          aria-invalid={!!editCatError}
                          onChange={(e) => {
                            setEditCatName(e.target.value);
                            if (editCatError) setEditCatError("");
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSaveRename(category.id);
                            }
                            if (e.key === "Escape") handleCancelRename();
                          }}
                          className={`mb-cat-inline-rename-input ${editCatError ? "error" : ""}`}
                        />
                        <button
                          type="button"
                          className="mb-cat-inline-save"
                          onClick={() => handleSaveRename(category.id)}
                          aria-label="Save category title"
                          title="Save Changes"
                        >
                          <Check size={14} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          className="mb-cat-inline-cancel"
                          onClick={handleCancelRename}
                          aria-label="Cancel category title edit"
                          title="Cancel"
                        >
                          <X size={14} />
                          <span>Cancel</span>
                        </button>
                      </div>
                      {editCatError && (
                        <p className="mb-cat-inline-error">{editCatError}</p>
                      )}
                    </div>
                  ) : (
                    <div className="mb-cat-name-group">
                      <span className="mb-cat-title-text">{category.name}</span>
                      <span className="mb-cat-image-count-tag">
                        ({imageCount} {imageCount === 1 ? "Image" : "Images"})
                      </span>
                    </div>
                  )}
                </div>

                <div className="mb-cat-head-right" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="mb-cat-icon-action"
                    onClick={(e) => handleStartRename(category, e)}
                    title="Rename category"
                    aria-label={`Rename ${category.name}`}
                  >
                    <Edit2 size={14} />
                  </button>

                  {categories.length > 1 && (
                    <button
                      type="button"
                      className="mb-cat-icon-action delete"
                      onClick={(e) => handleDeleteCategoryPrompt(category, e)}
                      title="Delete category"
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}

                  <button
                    type="button"
                    className="mb-cat-icon-action expand"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCategory(category.id);
                      onToggleExpand(category.id);
                    }}
                    aria-label={isExpanded ? "Collapse category" : "Expand category"}
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
              </div>

              {/* Accordion Body */}
              {isExpanded && (
                <div className="mb-category-accordion-body">
                  {/* Room Metadata & Layout Selection */}
                  {onUpdateCategoryMeta && (
                    <div className="mb-room-meta-controls">
                      <div className="mb-two-col-row">
                        <div className="mb-editor-field flex-1">
                          <label className="mb-editor-label" style={{ fontSize: 12 }}>
                            <span>PDF Page Layout</span>
                          </label>
                          <select
                            className="mb-editor-select"
                            value={layoutType}
                            onChange={(e) =>
                              onUpdateCategoryMeta(category.id, {
                                layoutType: e.target.value as MoodBoardRoomLayout,
                              })
                            }
                          >
                            <option value="layout-a">Collage, 4 images a page</option>
                            <option value="layout-b">Side by side, 2 images a page</option>
                            <option value="grid-4x4">Grid, 8 images a page</option>
                            <option value="split">Three columns, 6 images a page</option>
                          </select>
                        </div>

                        <label className="mb-toggle-pill-label" style={{ alignSelf: "end", marginBottom: 4 }}>
                          <input
                            type="checkbox"
                            checked={category.includeInPdf !== false}
                            onChange={(e) =>
                              onUpdateCategoryMeta(category.id, {
                                includeInPdf: e.target.checked,
                              })
                            }
                          />
                          <span>Include in PDF</span>
                        </label>
                      </div>

                      <div className="mb-two-col-row" style={{ marginTop: 8 }}>
                        <input
                          type="text"
                          className="mb-editor-input"
                          placeholder="Room description (optional)"
                          value={category.description || ""}
                          onChange={(e) =>
                            onUpdateCategoryMeta(category.id, { description: e.target.value })
                          }
                        />
                        <input
                          type="text"
                          className="mb-editor-input"
                          placeholder="Design notes (optional)"
                          value={category.designNotes || ""}
                          onChange={(e) =>
                            onUpdateCategoryMeta(category.id, { designNotes: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  )}

                  {images.length === 0 ? (
                    <div
                      className={`mb-category-empty-dropzone ${
                        isDragOver ? "is-dragover" : ""
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverCatId(category.id);
                      }}
                      onDragLeave={() => setDragOverCatId(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverCatId(null);
                        handleFilesSelected(category.id, e.dataTransfer.files);
                      }}
                      onClick={() => fileInputRefs.current[category.id]?.click()}
                    >
                      <input
                        ref={(el) => {
                          fileInputRefs.current[category.id] = el;
                        }}
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/jpg,image/gif"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const files = e.target.files ? Array.from(e.target.files) : null;
                          e.target.value = ""; // lets the same file be chosen again
                          void handleFilesSelected(category.id, files);
                        }}
                      />

                      <div className="mb-empty-upload-icon-circle">
                        {isCategoryUploading ? (
                          <Loader2 size={24} className="animate-spin text-blue-600" />
                        ) : (
                          <UploadCloud size={24} className="text-blue-600" />
                        )}
                      </div>

                      <h4 className="mb-empty-upload-title">
                        Upload images to this category
                      </h4>
                      <p className="mb-empty-upload-sub">
                        Drag and drop or browse files (JPG, PNG, WEBP)
                      </p>

                      <button
                        type="button"
                        className="mb-btn-browse-images"
                        disabled={isCategoryUploading}
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRefs.current[category.id]?.click();
                        }}
                      >
                        {isCategoryUploading ? `Uploading (${uploadProgress}%)...` : "Add Images"}
                      </button>
                    </div>
                  ) : (
                    <div className="mb-category-images-container">
                      <div
                        className={`category-image-grid mb-category-images-grid ${
                          isDragOver ? "is-grid-dragover" : ""
                        }`}
                        onDragOver={(e) => {
                          if (e.dataTransfer.types.includes("Files")) {
                            e.preventDefault();
                            setDragOverCatId(category.id);
                          }
                        }}
                        onDragLeave={() => setDragOverCatId(null)}
                        onDrop={(e) => {
                          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                            e.preventDefault();
                            setDragOverCatId(null);
                            handleFilesSelected(category.id, e.dataTransfer.files);
                          }
                        }}
                      >
                        {images.map((img, imgIdx) => {
                          const displayTitle = img.title || img.name || "Untitled";
                          const hasTitle = Boolean(img.title && img.title.trim());

                          return (
                            <div
                              key={img.id}
                              className="mb-image-card"
                              draggable
                              onDragStart={(e) => {
                                e.stopPropagation();
                                setDraggedImg({ catId: category.id, idx: imgIdx });
                              }}
                              onDragOver={(e) => handleImageDragOver(e, category.id, imgIdx)}
                              onDragEnd={() => setDraggedImg(null)}
                            >
                              <div className="mb-image-thumb-wrapper">
                                <img
                                  src={img.previewUrl}
                                  alt={displayTitle}
                                  className="mb-image-thumb"
                                  loading="lazy"
                                  style={{
                                    objectPosition: `${img.cropSettings?.x ?? 50}% ${img.cropSettings?.y ?? 50}%`,
                                  }}
                                />

                                <span className="mb-img-roman-pill">
                                  {formatRomanLabel(imgIdx + 1)}
                                </span>

                                <button
                                  type="button"
                                  className="mb-img-remove-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onRemoveImageFromCategory(category.id, img.id);
                                  }}
                                  title="Remove image"
                                  aria-label={`Remove ${displayTitle}`}
                                >
                                  <X size={14} />
                                </button>

                                <div className="mb-image-hover-bar">
                                  {onReorderImagesInCategory && (
                                    <>
                                      <button
                                        type="button"
                                        className="mb-img-hover-action-btn"
                                        disabled={imgIdx === 0}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveImageStep(category.id, imgIdx, -1);
                                        }}
                                        title="Move earlier"
                                      >
                                        <ArrowLeft size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        className="mb-img-hover-action-btn"
                                        disabled={imgIdx === images.length - 1}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          moveImageStep(category.id, imgIdx, 1);
                                        }}
                                        title="Move later"
                                      >
                                        <ArrowRight size={12} />
                                      </button>
                                    </>
                                  )}

                                  <button
                                    type="button"
                                    className="mb-img-hover-action-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setTitleModalState({
                                        isOpen: true,
                                        categoryId: category.id,
                                        imageId: img.id,
                                        currentTitle: img.title || "",
                                        currentCaption: img.caption || "",
                                        currentLabel: img.label || "",
                                        currentCrop: img.cropSettings || { x: 50, y: 50, zoom: 1 },
                                        thumbnail: img.previewUrl,
                                      });
                                    }}
                                    title="Edit title & crop"
                                  >
                                    <Edit2 size={13} />
                                    <span>Edit</span>
                                  </button>

                                  {onReplaceImage && (
                                    <button
                                      type="button"
                                      className="mb-img-hover-action-btn"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setReplaceTarget({
                                          categoryId: category.id,
                                          imageId: img.id,
                                        });
                                        replaceInputRefs.current[category.id]?.click();
                                      }}
                                      title="Replace image"
                                    >
                                      <RefreshCw size={13} />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="mb-image-card-footer">
                                <input
                                  type="text"
                                  className={`mb-image-title-text mb-image-title-input ${
                                    !hasTitle ? "needs-title" : ""
                                  }`}
                                  value={img.title ?? ""}
                                  maxLength={300}
                                  placeholder="Add a title"
                                  aria-label={`Title for image ${imgIdx + 1} in ${category.name}`}
                                  // Dragging the card must not start while text is being selected
                                  draggable
                                  onDragStart={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                  onChange={(e) =>
                                    onUpdateImageTitle(category.id, img.id, e.target.value)
                                  }
                                />
                              </div>
                            </div>
                          );
                        })}

                        <div
                          className="mb-add-more-tile"
                          onClick={() => !isCategoryUploading && fileInputRefs.current[category.id]?.click()}
                          title="Upload more images to this category"
                        >
                          {isCategoryUploading ? (
                            <Loader2 size={20} className="animate-spin text-blue-600" />
                          ) : (
                            <Plus size={20} className="mb-add-more-icon" />
                          )}
                          <span className="mb-add-more-label">
                            {isCategoryUploading ? `${uploadProgress}%` : "Add Images"}
                          </span>
                        </div>
                      </div>

                      <input
                        ref={(el) => {
                          fileInputRefs.current[category.id] = el;
                        }}
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/jpg,image/gif"
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const files = e.target.files ? Array.from(e.target.files) : null;
                          e.target.value = ""; // lets the same file be chosen again
                          void handleFilesSelected(category.id, files);
                        }}
                      />
                    </div>
                  )}

                  <input
                    ref={(el) => {
                      replaceInputRefs.current[category.id] = el;
                    }}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg,image/gif"
                    style={{ display: "none" }}
                    onChange={(e) => handleReplaceFileSelected(e.target.files)}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <AddCategoryModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAddCategory={(catName, catDesc) => {
          onAddCategory(catName, catDesc);
          setIsAddModalOpen(false);
        }}
        existingNames={categories.map((c) => c.name)}
      />

      <EditImageTitleModal
        isOpen={titleModalState.isOpen}
        onClose={() => setTitleModalState((prev) => ({ ...prev, isOpen: false }))}
        currentTitle={titleModalState.currentTitle}
        currentCaption={titleModalState.currentCaption}
        currentLabel={titleModalState.currentLabel}
        currentCrop={titleModalState.currentCrop}
        imageThumbnail={titleModalState.thumbnail}
        onSaveTitle={(newTitle, meta) => {
          onUpdateImageTitle(
            titleModalState.categoryId,
            titleModalState.imageId,
            newTitle,
            meta
          );
        }}
      />
    </section>
  );
}
