"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import type { MoodBoardContactSection, MoodBoardDefaults, MoodBoardImage } from "@/lib/mood-boards/types";
import ImageSlotPicker from "./ImageSlotPicker";

interface ContactSectionEditorProps {
  value: MoodBoardContactSection;
  companyDefaults?: MoodBoardDefaults | null;
  availableImages: MoodBoardImage[];
  moodBoardId?: string;
  onChange: (next: MoodBoardContactSection) => void;
}

export default function ContactSectionEditor({
  value,
  companyDefaults,
  availableImages,
  moodBoardId,
  onChange,
}: ContactSectionEditorProps) {
  const images = value.images || [];

  const updateField = <K extends keyof MoodBoardContactSection>(
    key: K,
    val: MoodBoardContactSection[K]
  ) => {
    onChange({
      ...value,
      [key]: val,
      overrideCompanyProfile: true,
    });
  };

  const resetFromProfile = () => {
    if (!companyDefaults) return;
    onChange({
      ...value,
      phone: companyDefaults.phone || "",
      website: companyDefaults.website || "",
      email: companyDefaults.email || "",
      address: companyDefaults.address || "",
      companyName: companyDefaults.companyName || "",
      tagline: companyDefaults.tagline || "Thoughtful design. Meaningful spaces.",
      overrideCompanyProfile: false,
    });
  };

  const updateImageSlot = (slotIdx: number, img: MoodBoardImage | null) => {
    const next = [...images];
    if (img) {
      next[slotIdx] = img;
    } else {
      next.splice(slotIdx, 1);
    }
    onChange({
      ...value,
      images: next.filter(Boolean),
    });
  };

  return (
    <section className="mb-section-card" aria-label="Contact & Closing Page Configuration">
      <div className="mb-section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2 className="mb-section-heading">Contact &amp; Closing Page (Page 9)</h2>
        {companyDefaults && (
          <button
            type="button"
            className="mb-mini-link-btn"
            onClick={resetFromProfile}
            title="Restore contact details from your Organization Settings"
          >
            <RotateCcw size={13} />
            <span>Sync Company Profile</span>
          </button>
        )}
      </div>

      <div className="mb-inner-white-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="mb-editor-field">
          <label htmlFor="mb-contact-heading" className="mb-editor-label">
            <span>Closing Heading</span>
          </label>
          <input
            id="mb-contact-heading"
            type="text"
            className="mb-editor-input"
            value={value.heading}
            onChange={(e) => updateField("heading", e.target.value)}
            placeholder="LET'S CREATE SPACES THAT MATTER."
          />
        </div>

        <div className="mb-editor-field">
          <label htmlFor="mb-contact-desc" className="mb-editor-label">
            <span>Closing Description</span>
          </label>
          <textarea
            id="mb-contact-desc"
            rows={3}
            className="mb-editor-textarea"
            value={value.description}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Every project begins with a conversation..."
          />
        </div>

        <div className="mb-two-col-row">
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-contact-phone" className="mb-editor-label">
              <span>Contact Phone</span>
            </label>
            <input
              id="mb-contact-phone"
              type="text"
              className="mb-editor-input"
              value={value.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="+91 98000 00000"
            />
          </div>
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-contact-website" className="mb-editor-label">
              <span>Website</span>
            </label>
            <input
              id="mb-contact-website"
              type="text"
              className="mb-editor-input"
              value={value.website}
              onChange={(e) => updateField("website", e.target.value)}
              placeholder="https://studio.example.com"
            />
          </div>
        </div>

        <div className="mb-two-col-row">
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-contact-email" className="mb-editor-label">
              <span>Email</span>
            </label>
            <input
              id="mb-contact-email"
              type="email"
              className="mb-editor-input"
              value={value.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="hello@studio.com"
            />
          </div>
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-contact-company" className="mb-editor-label">
              <span>Company Name (Closing Sign-off)</span>
            </label>
            <input
              id="mb-contact-company"
              type="text"
              className="mb-editor-input"
              value={value.companyName}
              onChange={(e) => updateField("companyName", e.target.value)}
              placeholder="Studio Name"
            />
          </div>
        </div>

        <div className="mb-editor-field">
          <label htmlFor="mb-contact-address" className="mb-editor-label">
            <span>Address</span>
          </label>
          <input
            id="mb-contact-address"
            type="text"
            className="mb-editor-input"
            value={value.address}
            onChange={(e) => updateField("address", e.target.value)}
            placeholder="Studio street address, city, postal code"
          />
        </div>

        <div className="mb-editor-field">
          <label htmlFor="mb-contact-tagline" className="mb-editor-label">
            <span>Company Tagline</span>
          </label>
          <input
            id="mb-contact-tagline"
            type="text"
            className="mb-editor-input"
            value={value.tagline}
            onChange={(e) => updateField("tagline", e.target.value)}
            placeholder="Thoughtful design. Meaningful spaces."
          />
        </div>

        <div className="mb-two-col-row">
          <ImageSlotPicker
            label="Closing Image 1 (Lower-Left Narrow)"
            image={images[0] || null}
            availableImages={availableImages}
            moodBoardId={moodBoardId}
            sectionRole="closing"
            aspectRatio="3 / 4"
            onChange={(img) => updateImageSlot(0, img)}
          />
          <ImageSlotPicker
            label="Closing Image 2 (Lower-Left Wide)"
            image={images[1] || null}
            availableImages={availableImages}
            moodBoardId={moodBoardId}
            sectionRole="closing"
            aspectRatio="16 / 10"
            onChange={(img) => updateImageSlot(1, img)}
          />
        </div>
      </div>
    </section>
  );
}
