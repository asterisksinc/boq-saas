"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Download, ExternalLink, FileText, Loader2, X } from "lucide-react";
import { fetchMoodBoardPdf, sanitizeFilename } from "@/lib/mood-boards/export-service";
import type { MoodBoard } from "@/lib/mood-boards/types";

interface MoodBoardPdfPreviewModalProps {
  isOpen: boolean;
  moodBoard: MoodBoard | null;
  /** Print what is on screen instead of the last saved version. */
  useCurrentEdits?: boolean;
  onClose: () => void;
}

export default function MoodBoardPdfPreviewModal({
  isOpen,
  moodBoard,
  useCurrentEdits = false,
  onClose,
}: MoodBoardPdfPreviewModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  const revokeUrl = () => {
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
  };

  const generatePreview = useCallback(async () => {
    if (!moodBoard) return;
    setLoading(true);
    setError(null);
    revokeUrl();
    try {
      const { blob } = await fetchMoodBoardPdf(moodBoard, { useCurrentEdits });
      const url = URL.createObjectURL(blob);
      activeUrlRef.current = url;
      setPdfBlob(blob);
      setPdfUrl(url);
    } catch (err: any) {
      setError(err?.message || "Failed to generate PDF preview.");
    } finally {
      setLoading(false);
    }
  }, [moodBoard, useCurrentEdits]);

  useEffect(() => {
    if (isOpen && moodBoard) {
      void generatePreview();
    } else {
      revokeUrl();
      setPdfUrl(null);
      setPdfBlob(null);
    }
    return () => revokeUrl();
  }, [isOpen, moodBoard, generatePreview]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !moodBoard || typeof document === "undefined") return null;

  const handleDownload = () => {
    if (!pdfBlob) return;
    const url = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = sanitizeFilename(moodBoard.name || "Moodboard");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  return createPortal(
    <div
      className="mb-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Exact Moodboard PDF Preview"
      onClick={onClose}
      style={{ zIndex: 13000 }}
    >
      <div
        className="mb-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ width: "min(1120px, 94vw)", maxWidth: "none", height: "90vh", display: "flex", flexDirection: "column" }}
      >
        <div className="mb-modal-header">
          <div>
            <h2 className="mb-modal-title">Exact PDF Output Preview — {moodBoard.name || "Moodboard"}</h2>
            <p className="mb-modal-subtitle">
              A4 Landscape Architectural Presentation rendered directly from the PDF engine.
            </p>
          </div>
          <button type="button" className="mb-modal-close" onClick={onClose} aria-label="Close PDF preview">
            <X size={20} />
          </button>
        </div>

        <div className="mb-modal-body" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: 16 }}>
          {loading ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, color: "var(--text-secondary)" }}>
              <Loader2 size={28} className="animate-spin" color="var(--link)" />
              <span>Rendering high-resolution A4 landscape PDF...</span>
            </div>
          ) : error ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, color: "var(--danger-fg)" }}>
              <AlertCircle size={28} />
              <span>{error}</span>
              <button type="button" className="mb-btn mb-btn-secondary" onClick={generatePreview}>
                Retry PDF Generation
              </button>
            </div>
          ) : pdfUrl ? (
            <iframe
              src={`${pdfUrl}#toolbar=1&navpanes=0&view=Fit`}
              title="Moodboard PDF Preview"
              style={{ width: "100%", flex: 1, border: "1px solid var(--border-default)", borderRadius: 8, background: "var(--x-bg-1c1c1c)" }}
            />
          ) : null}
        </div>

        <div className="mb-modal-footer" style={{ justifyContent: "space-between" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-tertiary)" }}>
            <FileText size={14} />
            <span>Embedded fonts & storage images included</span>
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {pdfUrl && (
              <a
                href={pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mb-btn mb-btn-secondary"
                style={{ textDecoration: "none" }}
              >
                <ExternalLink size={15} />
                <span>Open in New Tab</span>
              </a>
            )}
            <button type="button" className="mb-btn mb-btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="mb-btn mb-btn-primary"
              disabled={!pdfBlob || loading}
              onClick={handleDownload}
            >
              <Download size={15} />
              <span>Download PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
