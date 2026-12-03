"use client";

import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { generateId } from "@/lib/mood-boards/helpers";
import { DEFAULT_DESIGN_FOCUS_SUGGESTIONS } from "@/lib/mood-boards/presentation";
import type { MoodBoardAboutStudio, MoodBoardImage } from "@/lib/mood-boards/types";
import ImageSlotPicker from "./ImageSlotPicker";
import { Padding } from "maplibre-gl";

interface AboutStudioSectionEditorProps {
  value: MoodBoardAboutStudio;
  availableImages: MoodBoardImage[];
  moodBoardId?: string;
  onChange: (next: MoodBoardAboutStudio) => void;
}

export default function AboutStudioSectionEditor({
  value,
  availableImages,
  moodBoardId,
  onChange,
}: AboutStudioSectionEditorProps) {
  const focusItems = (value.focusItems || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);

  const updateField = <K extends keyof MoodBoardAboutStudio>(
    key: K,
    val: MoodBoardAboutStudio[K]
  ) => {
    onChange({ ...value, [key]: val });
  };

  const addFocusItem = (label = "") => {
    const next = [
      ...focusItems,
      {
        id: generateId("focus"),
        label,
        displayOrder: focusItems.length,
      },
    ];
    updateField("focusItems", next);
  };

  const updateFocusLabel = (id: string, label: string) => {
    updateField(
      "focusItems",
      focusItems.map((it) => (it.id === id ? { ...it, label } : it))
    );
  };

  const removeFocusItem = (id: string) => {
    updateField(
      "focusItems",
      focusItems
        .filter((it) => it.id !== id)
        .map((it, idx) => ({ ...it, displayOrder: idx }))
    );
  };

  const moveFocusItem = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= focusItems.length) return;
    const copy = [...focusItems];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    updateField(
      "focusItems",
      copy.map((it, i) => ({ ...it, displayOrder: i }))
    );
  };

  return (
    <section className="mb-section-card" aria-label="About the Studio Configuration">
      <div className="mb-section-header">
        <h2 className="mb-section-heading">About the Studio (Page 2)</h2>
      </div>

      <div className="mb-inner-white-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="mb-editor-field">
          <label htmlFor="mb-studio-heading" className="mb-editor-label">
            <span>About Studio Heading</span>
          </label>
          <input
            id="mb-studio-heading"
            type="text"
            className="mb-editor-input"
            value={value.heading}
            onChange={(e) => updateField("heading", e.target.value)}
            placeholder="ABOUT THE STUDIO"
          />
        </div>

        <div className="mb-editor-field">
          <label htmlFor="mb-studio-p1" className="mb-editor-label">
            <span>Studio Description Paragraph 1</span>
          </label>
          <textarea
            id="mb-studio-p1"
            rows={3}
            className="mb-editor-textarea"
            value={value.paragraph1}
            onChange={(e) => updateField("paragraph1", e.target.value)}
            placeholder="Introduce your architectural practice, ethos, and design philosophy..."
          />
        </div>

        <div className="mb-editor-field">
          <label htmlFor="mb-studio-p2" className="mb-editor-label">
            <span>Studio Description Paragraph 2</span>
          </label>
          <textarea
            id="mb-studio-p2"
            rows={3}
            className="mb-editor-textarea"
            value={value.paragraph2}
            onChange={(e) => updateField("paragraph2", e.target.value)}
            placeholder="Describe how your studio collaborates with clients from concept through execution..."
          />
        </div>

        <div className="mb-two-col-row">
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-approach-heading" className="mb-editor-label">
              <span>Our Approach Heading</span>
            </label>
            <input
              id="mb-approach-heading"
              type="text"
              className="mb-editor-input"
              value={value.approachHeading}
              onChange={(e) => updateField("approachHeading", e.target.value)}
              placeholder="OUR APPROACH"
            />
          </div>
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-focus-heading" className="mb-editor-label">
              <span>Design Focus Heading</span>
            </label>
            <input
              id="mb-focus-heading"
              type="text"
              className="mb-editor-input"
              value={value.focusHeading}
              onChange={(e) => updateField("focusHeading", e.target.value)}
              placeholder="DESIGN FOCUS"
            />
          </div>
        </div>

        <div className="mb-editor-field">
          <label htmlFor="mb-approach-desc" className="mb-editor-label">
            <span>Our Approach Description</span>
          </label>
          <textarea
            id="mb-approach-desc"
            rows={3}
            className="mb-editor-textarea"
            value={value.approachDescription}
            onChange={(e) => updateField("approachDescription", e.target.value)}
            placeholder="Summarize your studio methodology and material-led approach..."
          />
        </div>

        {/* Dynamic Design Focus List */}
        <div className="mb-editor-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <label className="mb-editor-label" style={{ marginBottom: 0 }}>
              <span style={{ padding: "10px" }}>Design Focus Items ({focusItems.length})</span>
            </label>
            <button
              type="button"
              className="mb-btn-add-category"
              style={{ height: 32, padding: "0 10px", fontSize: 12 }}
              onClick={() => addFocusItem("")}
            >
              <Plus size={14} />
              <span>Add Focus</span>
            </button>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
            {DEFAULT_DESIGN_FOCUS_SUGGESTIONS.filter(
              (sug) => !focusItems.some((f) => f.label.toLowerCase() === sug.toLowerCase())
            ).map((sug) => (
              <button
                key={sug}
                type="button"
                className="mb-preset-chip"
                onClick={() => addFocusItem(sug)}
              >
                + {sug}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {focusItems.map((item, idx) => (
              <div key={item.id} className="mb-dynamic-row">
                <input
                  type="text"
                  className="mb-editor-input"
                  value={item.label}
                  placeholder="e.g. Residential Architecture"
                  onChange={(e) => updateFocusLabel(item.id, e.target.value)}
                />
                <button
                  type="button"
                  className="mb-row-icon-btn"
                  disabled={idx === 0}
                  onClick={() => moveFocusItem(idx, -1)}
                  aria-label="Move up"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="mb-row-icon-btn"
                  disabled={idx === focusItems.length - 1}
                  onClick={() => moveFocusItem(idx, 1)}
                  aria-label="Move down"
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="mb-row-icon-btn danger"
                  onClick={() => removeFocusItem(item.id)}
                  aria-label="Delete focus item"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>

        <ImageSlotPicker
          label="Studio Feature Photograph (Page 2 Right)"
          hint="Recommended square or portrait architectural detail photograph."
          image={value.featuredImage}
          availableImages={availableImages}
          moodBoardId={moodBoardId}
          sectionRole="studio"
          aspectRatio="1 / 1.05"
          onChange={(img) => updateField("featuredImage", img)}
        />
      </div>
    </section>
  );
}
