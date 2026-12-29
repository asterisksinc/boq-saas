"use client";

import React from "react";
import { Download, Eye } from "lucide-react";
import type {
  MoodBoardPdfSettings,
  MoodBoardThemeMode,
  MoodBoardTypographyPreset,
} from "@/lib/mood-boards/types";

interface PdfSettingsSectionEditorProps {
  value: MoodBoardPdfSettings;
  onChange: (next: MoodBoardPdfSettings) => void;
  onPreviewExactPdf?: () => void;
  onDownloadPdf?: () => void;
}

export default function PdfSettingsSectionEditor({
  value,
  onChange,
  onPreviewExactPdf,
  onDownloadPdf,
}: PdfSettingsSectionEditorProps) {
  const toggle = (key: keyof MoodBoardPdfSettings) => {
    onChange({ ...value, [key]: !value[key] });
  };

  return (
    <section className="mb-section-card" aria-label="PDF Export & Presentation Settings">
      <div className="mb-section-header">
        <h2 className="mb-section-heading">PDF &amp; Presentation Settings</h2>
      </div>

      <div className="mb-inner-white-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="mb-two-col-row">
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-pdf-theme" className="mb-editor-label">
              <span>Presentation Theme</span>
            </label>
            <select
              id="mb-pdf-theme"
              className="mb-editor-select"
              value={value.theme}
              onChange={(e) => onChange({ ...value, theme: e.target.value as MoodBoardThemeMode })}
            >
              <option value="editorial">Editorial (Reference Mix — Warm Paper &amp; Charcoal)</option>
              <option value="light">Light Architectural (#F4F3EF)</option>
              <option value="dark">Dark Charcoal (#1C1C1C)</option>
            </select>
          </div>

          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-pdf-typography" className="mb-editor-label">
              <span>Typography Preset</span>
            </label>
            <select
              id="mb-pdf-typography"
              className="mb-editor-select"
              value={value.typographyPreset}
              onChange={(e) =>
                onChange({ ...value, typographyPreset: e.target.value as MoodBoardTypographyPreset })
              }
            >
              <option value="architectural">Architectural Geometric (Aldrich + Inter)</option>
              <option value="modern-sans">Modern Minimalist Sans (Inter)</option>
              <option value="editorial-serif">Editorial Serif + Sans</option>
            </select>
          </div>
        </div>

        <div className="mb-two-col-row">
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-pdf-accent" className="mb-editor-label">
              <span>Accent Tone</span>
            </label>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                id="mb-pdf-accent"
                type="color"
                value={value.accentColor || "#1C1C1C"}
                onChange={(e) => onChange({ ...value, accentColor: e.target.value })}
                style={{ width: 42, height: 38, border: "1px solid var(--border-default)", borderRadius: 6, cursor: "pointer" }}
              />
              <input
                type="text"
                className="mb-editor-input"
                value={value.accentColor || "#1C1C1C"}
                onChange={(e) => onChange({ ...value, accentColor: e.target.value })}
              />
            </div>
          </div>

          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-pdf-footer-text" className="mb-editor-label">
              <span>Custom Footer Note (when Footer enabled)</span>
            </label>
            <input
              id="mb-pdf-footer-text"
              type="text"
              className="mb-editor-input"
              value={value.footerText || ""}
              onChange={(e) => onChange({ ...value, footerText: e.target.value })}
              placeholder="Confidential — Architectural Moodboard"
            />
          </div>
        </div>

        <div className="mb-editor-field">
          <label className="mb-editor-label">
            <span>Included Pages &amp; Chrome</span>
          </label>
          <div className="mb-settings-toggles-grid">
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.includeCover} onChange={() => toggle("includeCover")} />
              <span>Include Cover Page (Page 1)</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.includeAboutStudio} onChange={() => toggle("includeAboutStudio")} />
              <span>Include About Studio</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.includeMaterials} onChange={() => toggle("includeMaterials")} />
              <span>Include Materials Page</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.includeServices} onChange={() => toggle("includeServices")} />
              <span>Include Services Page</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.includeDesignProcess} onChange={() => toggle("includeDesignProcess")} />
              <span>Include Design Process Page</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.includeContact} onChange={() => toggle("includeContact")} />
              <span>Include Contact / Closing Page</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.showPageNumbers} onChange={() => toggle("showPageNumbers")} />
              <span>Show Page Numbers (Page. 02)</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.showHeader} onChange={() => toggle("showHeader")} />
              <span>Show Top Header Rule</span>
            </label>
            <label className="mb-toggle-pill-label">
              <input type="checkbox" checked={value.showFooter} onChange={() => toggle("showFooter")} />
              <span>Show Bottom Footer</span>
            </label>
          </div>
        </div>

        {(onPreviewExactPdf || onDownloadPdf) && (
          <div style={{ display: "flex", gap: 10, paddingTop: 6 }}>
            {onPreviewExactPdf && (
              <button type="button" className="mb-btn mb-btn-secondary" onClick={onPreviewExactPdf}>
                <Eye size={15} />
                <span>Preview Exact PDF</span>
              </button>
            )}
            {onDownloadPdf && (
              <button type="button" className="mb-btn mb-btn-primary" onClick={onDownloadPdf}>
                <Download size={15} />
                <span>Download A4 Landscape PDF</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
