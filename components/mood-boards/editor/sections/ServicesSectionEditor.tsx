"use client";

import React from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { generateId } from "@/lib/mood-boards/helpers";
import type { MoodBoardImage, MoodBoardServiceItem, MoodBoardServicesSection } from "@/lib/mood-boards/types";
import ImageSlotPicker from "./ImageSlotPicker";

interface ServicesSectionEditorProps {
  value: MoodBoardServicesSection;
  availableImages: MoodBoardImage[];
  moodBoardId?: string;
  onChange: (next: MoodBoardServicesSection) => void;
}

export default function ServicesSectionEditor({
  value,
  availableImages,
  moodBoardId,
  onChange,
}: ServicesSectionEditorProps) {
  const items = (value.items || []).slice().sort((a, b) => a.displayOrder - b.displayOrder);

  const addService = () => {
    const nextNum = String(items.length + 1).padStart(2, "0");
    onChange({
      ...value,
      items: [
        ...items,
        {
          id: generateId("srv"),
          number: nextNum,
          name: "",
          description: "",
          displayOrder: items.length,
        },
      ],
    });
  };

  const updateService = (id: string, patch: Partial<MoodBoardServiceItem>) => {
    onChange({
      ...value,
      items: items.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeService = (id: string) => {
    onChange({
      ...value,
      items: items
        .filter((s) => s.id !== id)
        .map((s, idx) => ({
          ...s,
          displayOrder: idx,
          number: String(idx + 1).padStart(2, "0"),
        })),
    });
  };

  const moveService = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChange({
      ...value,
      items: copy.map((s, i) => ({
        ...s,
        displayOrder: i,
        number: String(i + 1).padStart(2, "0"),
      })),
    });
  };

  return (
    <section className="mb-section-card" aria-label="Services Configuration">
      <div className="mb-section-header">
        <h2 className="mb-section-heading">Our Services (Split Page 7)</h2>
      </div>

      <div className="mb-inner-white-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="mb-two-col-row">
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-services-heading" className="mb-editor-label">
              <span>Services Heading</span>
            </label>
            <input
              id="mb-services-heading"
              type="text"
              className="mb-editor-input"
              value={value.heading}
              onChange={(e) => onChange({ ...value, heading: e.target.value })}
              placeholder="OUR SERVICES"
            />
          </div>
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-services-sub" className="mb-editor-label">
              <span>Services Subtitle</span>
            </label>
            <input
              id="mb-services-sub"
              type="text"
              className="mb-editor-input"
              value={value.subtitle}
              onChange={(e) => onChange({ ...value, subtitle: e.target.value })}
              placeholder="WHAT WE OFFER:"
            />
          </div>
        </div>

        <div className="mb-editor-field">
          <label htmlFor="mb-services-desc" className="mb-editor-label">
            <span>Supporting Statement (Right Column)</span>
          </label>
          <textarea
            id="mb-services-desc"
            rows={2}
            className="mb-editor-textarea"
            value={value.description}
            onChange={(e) => onChange({ ...value, description: e.target.value })}
            placeholder="EACH SERVICE IS SHAPED AROUND THE PROJECT'S CONTEXT, FUNCTION, AND VISION."
          />
        </div>

        <div className="mb-editor-field">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <label className="mb-editor-label" style={{ marginBottom: 0 }}>
              <span style={{ padding: "10px" }}>Service Items ({items.length})</span>
            </label>
            <button
              type="button"
              className="mb-btn-add-category"
              style={{ height: 32, padding: "0 10px", fontSize: 12 }}
              onClick={addService}
            >
              <Plus size={14} />
              <span>Add Service</span>
            </button>
          </div>

          <div className="mb-service-editor-list">
            {items.map((srv, idx) => (
              <div key={srv.id} className="mb-service-editor-row">
                <div className="mb-service-editor-top">
                  <input
                    type="text"
                    className="mb-editor-input mb-service-number"
                    aria-label="Service number"
                    value={srv.number}
                    onChange={(e) => updateService(srv.id, { number: e.target.value })}
                  />
                  <div className="mb-service-editor-actions">
                    <button
                      type="button"
                      className="mb-row-icon-btn"
                      disabled={idx === 0}
                      onClick={() => moveService(idx, -1)}
                      aria-label="Move service up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      className="mb-row-icon-btn"
                      disabled={idx === items.length - 1}
                      onClick={() => moveService(idx, 1)}
                      aria-label="Move service down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      className="mb-row-icon-btn danger"
                      onClick={() => removeService(srv.id)}
                      aria-label="Remove service"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="mb-service-editor-fields">
                  <input
                    type="text"
                    className="mb-editor-input"
                    placeholder="Service Name (e.g. Architectural Design)"
                    value={srv.name}
                    onChange={(e) => updateService(srv.id, { name: e.target.value })}
                  />
                  <input
                    type="text"
                    className="mb-editor-input"
                    placeholder="Optional short description"
                    value={srv.description || ""}
                    onChange={(e) => updateService(srv.id, { description: e.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <ImageSlotPicker
          label="Services Split Photograph (Page 7 Right)"
          hint="Full-height vertical architectural image with clean upper brightness for readability."
          image={value.featuredImage}
          availableImages={availableImages}
          moodBoardId={moodBoardId}
          sectionRole="service"
          aspectRatio="3 / 4"
          onChange={(img) => onChange({ ...value, featuredImage: img })}
        />
      </div>
    </section>
  );
}
