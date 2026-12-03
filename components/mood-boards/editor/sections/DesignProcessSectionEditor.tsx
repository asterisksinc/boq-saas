"use client";

import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { generateId } from "@/lib/mood-boards/helpers";
import type { MoodBoardImage, MoodBoardProcessSection, MoodBoardProcessStep } from "@/lib/mood-boards/types";
import ImageSlotPicker from "./ImageSlotPicker";

interface DesignProcessSectionEditorProps {
  value: MoodBoardProcessSection;
  availableImages: MoodBoardImage[];
  moodBoardId?: string;
  onChange: (next: MoodBoardProcessSection) => void;
}

export default function DesignProcessSectionEditor({
  value,
  availableImages,
  moodBoardId,
  onChange,
}: DesignProcessSectionEditorProps) {
  const steps = (value.steps || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);
  const gallery = value.galleryImages || [];

  const addStep = () => {
    const num = String(steps.length + 1).padStart(2, "0");
    onChange({
      ...value,
      steps: [
        ...steps,
        {
          id: generateId("proc"),
          number: num,
          title: "",
          description: "",
          image: null,
          displayOrder: steps.length,
        },
      ],
    });
  };

  const updateStep = (id: string, patch: Partial<MoodBoardProcessStep>) => {
    onChange({
      ...value,
      steps: steps.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeStep = (id: string) => {
    onChange({
      ...value,
      steps: steps
        .filter((s) => s.id !== id)
        .map((s, idx) => ({
          ...s,
          displayOrder: idx,
          number: String(idx + 1).padStart(2, "0"),
        })),
    });
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    const copy = [...steps];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange({
      ...value,
      steps: copy.map((s, i) => ({
        ...s,
        displayOrder: i,
        number: String(i + 1).padStart(2, "0"),
      })),
    });
  };

  const updateGallerySlot = (slotIdx: number, img: MoodBoardImage | null) => {
    const next = [...gallery];
    while (next.length < 3) next.push(undefined as unknown as MoodBoardImage);
    if (img) {
      next[slotIdx] = img;
    } else {
      next.splice(slotIdx, 1);
    }
    onChange({
      ...value,
      galleryImages: next.filter(Boolean),
    });
  };

  return (
    <section className="mb-section-card" aria-label="Design Process Configuration">
      <div className="mb-section-header">
        <h2 className="mb-section-heading">Design Process (Dark Page 8)</h2>
      </div>

      <div className="mb-inner-white-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="mb-editor-field">
          <label htmlFor="mb-process-heading" className="mb-editor-label">
            <span>Process Section Heading</span>
          </label>
          <input
            id="mb-process-heading"
            type="text"
            className="mb-editor-input"
            value={value.heading}
            onChange={(e) => onChange({ ...value, heading: e.target.value })}
            placeholder="DESIGN PROCESS"
          />
        </div>

        {/* Steps */}
        <div className="mb-editor-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <label className="mb-editor-label" style={{ marginBottom: 0 }}>
              <span style={{ padding: "10px" }}>Process Steps ({steps.length}) — 4 columns per page</span>
            </label>
            <button
              type="button"
              className="mb-btn-add-category"
              style={{ height: 32, padding: "0 10px", fontSize: 12 }}
              onClick={addStep}
            >
              <Plus size={14} />
              <span>Add Step</span>
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {steps.map((step, idx) => (
              <div key={step.id} className="mb-process-editor-card">
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="text"
                    className="mb-editor-input"
                    style={{ width: 62, textAlign: "center" }}
                    value={step.number}
                    onChange={(e) => updateStep(step.id, { number: e.target.value })}
                  />
                  <input
                    type="text"
                    className="mb-editor-input"
                    style={{ flex: 1 }}
                    placeholder="Step Title (e.g. RESEARCH)"
                    value={step.title}
                    onChange={(e) => updateStep(step.id, { title: e.target.value })}
                  />
                  <button
                    type="button"
                    className="mb-row-icon-btn"
                    disabled={idx === 0}
                    onClick={() => moveStep(idx, -1)}
                    aria-label="Move step up"
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    className="mb-row-icon-btn"
                    disabled={idx === steps.length - 1}
                    onClick={() => moveStep(idx, 1)}
                    aria-label="Move step down"
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    className="mb-row-icon-btn danger"
                    onClick={() => removeStep(step.id)}
                    aria-label="Remove step"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <textarea
                  rows={2}
                  className="mb-editor-textarea"
                  placeholder="Short description for this design stage..."
                  value={step.description}
                  onChange={(e) => updateStep(step.id, { description: e.target.value })}
                />

                <ImageSlotPicker
                  label={`Optional Step ${step.number} Image`}
                  image={step.image}
                  availableImages={availableImages}
                  moodBoardId={moodBoardId}
                  sectionRole="process"
                  aspectRatio="16 / 9"
                  onChange={(img) => updateStep(step.id, { image: img })}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Bottom 3-panel gallery strip */}
        <div className="mb-editor-field">
          <label className="mb-editor-label">
            <span>Bottom Architectural Showcase Strip (up to 3 images)</span>
          </label>
          <div className="mb-three-col-row">
            {[0, 1, 2].map((slotIdx) => (
              <ImageSlotPicker
                key={slotIdx}
                label={slotIdx === 1 ? "Center Wide Photo" : slotIdx === 0 ? "Left Photo" : "Right Photo"}
                image={gallery[slotIdx] || null}
                availableImages={availableImages}
                moodBoardId={moodBoardId}
                sectionRole="process"
                aspectRatio={slotIdx === 1 ? "16 / 9" : "4 / 3"}
                onChange={(img) => updateGallerySlot(slotIdx, img)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
