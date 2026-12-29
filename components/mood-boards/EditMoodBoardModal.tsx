"use client";

import React, { useState, useEffect, useRef } from "react";
import { X, UploadCloud } from "lucide-react";
import { MoodBoard, MoodBoardDefaults, UpdateMoodBoardInput, MoodBoardStatus } from "@/lib/mood-boards/types";
import { moodBoardRepository } from "@/lib/mood-boards/repository";

interface EditMoodBoardModalProps {
  isOpen: boolean;
  moodBoard: MoodBoard | null;
  defaults?: MoodBoardDefaults | null;
  onClose: () => void;
  onSubmit: (id: string, input: UpdateMoodBoardInput) => void;
}

export default function EditMoodBoardModal({
  isOpen,
  moodBoard,
  defaults: propDefaults,
  onClose,
  onSubmit,
}: EditMoodBoardModalProps) {
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [clientId, setClientId] = useState("");
  const [clientSubtitle, setClientSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<MoodBoardStatus>("DRAFT");
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [liveDefaults, setLiveDefaults] = useState<MoodBoardDefaults | null>(propDefaults ?? null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (moodBoard) {
      setName(moodBoard.name);
      setProjectId(moodBoard.projectId || "");
      setClientId(moodBoard.clientName || moodBoard.clientId || "");
      setClientSubtitle(moodBoard.clientSubtitle || "");
      setDescription(moodBoard.description || "");
      setStatus(moodBoard.status);
      setCoverPreview(moodBoard.coverImage || null);
    }
    if (isOpen) {
      if (propDefaults) {
        setLiveDefaults(propDefaults);
      } else {
        moodBoardRepository.getDefaults().then(setLiveDefaults).catch(() => {});
      }
    }
  }, [moodBoard, isOpen, propDefaults]);

  if (!isOpen || !moodBoard) return null;

  const baseProjects = liveDefaults?.projects || [];
  const projectOptions =
    moodBoard.projectId && !baseProjects.some((p) => p.id === moodBoard.projectId)
      ? [{ id: moodBoard.projectId, name: moodBoard.projectName, clientName: moodBoard.clientName, projectType: moodBoard.clientSubtitle }, ...baseProjects]
      : baseProjects;

  const baseClients = liveDefaults?.clients || [];
  const currentClientLabel = moodBoard.clientName || "";
  const clientOptions =
    currentClientLabel && !baseClients.some((c) => c.name === currentClientLabel)
      ? [{ id: currentClientLabel, name: currentClientLabel, subtitle: moodBoard.clientSubtitle }, ...baseClients]
      : baseClients;

  const handleProjectChange = (selectedProjectId: string) => {
    setProjectId(selectedProjectId);
    const project = projectOptions.find((p) => p.id === selectedProjectId);
    if (project) {
      if (project.clientName) setClientId(project.clientName);
      setClientSubtitle(project.projectType || "");
    }
  };

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof e.target?.result === "string") {
        setCoverPreview(e.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const isFormValid = Boolean(name.trim() && (projectId || moodBoard.projectName) && clientId.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid) return;

    const matchedProject = projectOptions.find((p) => p.id === projectId);
    const matchedClient = clientOptions.find((c) => c.id === clientId || c.name === clientId);

    const input: UpdateMoodBoardInput = {
      name: name.trim(),
      projectId: matchedProject?.id || projectId,
      projectName: matchedProject?.name || moodBoard.projectName,
      clientId: matchedClient?.id || clientId.trim(),
      clientName: matchedClient?.name || clientId.trim() || moodBoard.clientName,
      clientSubtitle: clientSubtitle || matchedClient?.subtitle || "",
      description: description.trim() || undefined,
      status,
      coverImage: coverPreview || undefined,
    };

    onSubmit(moodBoard.id, input);
  };

  return (
    <div
      className="mb-modal-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-mb-title"
    >
      <div className="mb-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="mb-modal-header">
          <div>
            <h2 id="edit-mb-title" className="mb-modal-title">
              Edit Mood Board
            </h2>
            <p className="mb-modal-subtitle">Update presentation details, project, or status.</p>
          </div>
          <button
            type="button"
            className="mb-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-modal-body">
            {/* Mood Board Name */}
            <div className="mb-form-group">
              <label htmlFor="edit-mb-name" className="mb-form-label">
                Mood Board Name <span className="mb-form-req">*</span>
              </label>
              <input
                id="edit-mb-name"
                type="text"
                className="mb-form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Project Selector */}
            <div className="mb-form-group">
              <label htmlFor="edit-mb-project" className="mb-form-label">
                Associated Project <span className="mb-form-req">*</span>
              </label>
              <select
                id="edit-mb-project"
                className="mb-form-select"
                value={projectId}
                onChange={(e) => handleProjectChange(e.target.value)}
              >
                <option value="">{moodBoard.projectName || "Select a project..."}</option>
                {projectOptions.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Client Selector */}
            <div className="mb-form-group">
              <label htmlFor="edit-mb-client" className="mb-form-label">
                Client <span className="mb-form-req">*</span>
              </label>
              {clientOptions.length > 0 ? (
                <select
                  id="edit-mb-client"
                  className="mb-form-select"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  required
                >
                  {clientOptions.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} {c.subtitle ? `(${c.subtitle})` : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="edit-mb-client"
                  type="text"
                  className="mb-form-input"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  required
                />
              )}
            </div>

            {/* Status */}
            <div className="mb-form-group">
              <label htmlFor="edit-mb-status" className="mb-form-label">
                Status
              </label>
              <select
                id="edit-mb-status"
                className="mb-form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as MoodBoardStatus)}
              >
                <option value="DRAFT">Draft</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            {/* Description */}
            <div className="mb-form-group">
              <label htmlFor="edit-mb-desc" className="mb-form-label">
                Description
              </label>
              <textarea
                id="edit-mb-desc"
                className="mb-form-textarea"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Cover Image Upload */}
            <div className="mb-form-group">
              <label className="mb-form-label">Cover Image</label>
              {coverPreview ? (
                <div style={{ position: "relative", width: "100%", height: 160, borderRadius: 8, overflow: "hidden" }}>
                  <img
                    src={coverPreview}
                    alt="Cover preview"
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                  <button
                    type="button"
                    onClick={() => setCoverPreview(null)}
                    style={{
                      position: "absolute",
                      top: 8,
                      right: 8,
                      background: "color-mix(in srgb, var(--scrim-ink) 75%, transparent)",
                      color: "var(--on-brand)",
                      border: "none",
                      borderRadius: 4,
                      padding: 4,
                      cursor: "pointer",
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div
                  className="mb-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <UploadCloud size={28} className="mb-dropzone-icon" />
                  <span className="mb-dropzone-text">Click to choose replacement cover image</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageFile(file);
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="mb-modal-footer">
            <button
              type="button"
              className="mb-btn mb-btn-secondary"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="mb-btn mb-btn-primary"
              disabled={!isFormValid}
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
