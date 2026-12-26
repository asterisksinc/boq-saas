"use client";

import React, { useMemo, useRef, useState } from "react";
import { ChevronDown, UploadCloud, X } from "lucide-react";
import type {
  MoodBoardDefaults,
  MoodBoardGeneralInfo,
  MoodBoardImage,
  MoodBoardThemeMode,
  ImageCropSettings,
} from "@/lib/mood-boards/types";
import { processUploadedImage } from "@/lib/mood-boards/image-utils";
import ImageSlotPicker from "./sections/ImageSlotPicker";

export interface MoodBoardBasicDetailsProps {
  name: string;
  projectId: string;
  clientId?: string;
  leadId?: string;
  description: string;
  onNameChange: (val: string) => void;
  onProjectChange: (val: string) => void;
  onClientChange?: (val: string) => void;
  onLeadChange?: (val: string) => void;
  onDescriptionChange: (val: string) => void;
  // Extended architectural presentation props
  projectName?: string;
  clientName?: string;
  onProjectNameChange?: (val: string) => void;
  onClientNameChange?: (val: string) => void;
  generalInfo?: MoodBoardGeneralInfo;
  onGeneralInfoChange?: (next: MoodBoardGeneralInfo) => void;
  coverImage?: string;
  onCoverImageChange?: (url: string, pos?: ImageCropSettings) => void;
  theme?: MoodBoardThemeMode;
  onThemeChange?: (theme: MoodBoardThemeMode) => void;
  defaults?: MoodBoardDefaults | null;
  availableImages?: MoodBoardImage[];
  moodBoardId?: string;
  roomsState?: { status: "idle" | "loading" | "ready" | "error"; count: number };
  onRetryRooms?: () => void;
  onOpenRooms?: () => void;
  errors?: {
    name?: string;
    project?: string;
    client?: string;
    lead?: string;
  };
}

export default function MoodBoardBasicDetails({
  name,
  projectId,
  clientId,
  leadId,
  description,
  onNameChange,
  onProjectChange,
  onClientChange,
  onLeadChange,
  onDescriptionChange,
  projectName,
  clientName,
  onProjectNameChange,
  onClientNameChange,
  generalInfo,
  onGeneralInfoChange,
  coverImage,
  onCoverImageChange,
  theme = "editorial",
  onThemeChange,
  defaults,
  availableImages = [],
  moodBoardId,
  roomsState,
  onRetryRooms,
  onOpenRooms,
  errors,
}: MoodBoardBasicDetailsProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [logoUploading, setLogoUploading] = useState(false);

  const projectOptions = useMemo(() => {
    const liveProjects = defaults?.projects || [];
    return liveProjects.map((p) => ({
      id: p.id,
      name: p.name,
      defaultClientId: clientId || p.clientName || "custom-client",
      defaultClientName: p.clientName || "",
      boqReference: p.projectCode || undefined,
      location: p.location || undefined,
      projectType: p.projectType || undefined,
    }));
  }, [defaults?.projects, clientId]);

  const selectedProject = useMemo(() => {
    return projectOptions.find((p) => p.id === projectId);
  }, [projectOptions, projectId]);

  const clientOptions = useMemo(() => {
    return defaults?.clients || [];
  }, [defaults?.clients]);

  const leadOptions = useMemo(() => {
    return defaults?.leads || [];
  }, [defaults?.leads]);

  const updateGen = <K extends keyof MoodBoardGeneralInfo>(
    key: K,
    val: MoodBoardGeneralInfo[K]
  ) => {
    if (!generalInfo || !onGeneralInfoChange) return;
    onGeneralInfoChange({ ...generalInfo, [key]: val });
  };

  const handleLogoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || !generalInfo || !onGeneralInfoChange) return;
    setLogoUploading(true);
    try {
      const uploaded = await processUploadedImage(files[0], 0, {
        moodBoardId,
        sectionRole: "logo",
      });
      onGeneralInfoChange({ ...generalInfo, companyLogo: uploaded.previewUrl });
    } finally {
      setLogoUploading(false);
    }
  };

  const coverSlotImage: MoodBoardImage | null = coverImage
    ? {
        id: "cover-current",
        name: "Cover Image",
        previewUrl: coverImage,
        cropSettings: generalInfo?.coverImagePosition || { x: 50, y: 50, zoom: 1 },
      }
    : null;

  return (
    <section className="basic-details-section mb-section-card" aria-labelledby="mb-basic-details-title">
      <div className="mb-section-header">
        <h2 id="mb-basic-details-title" className="mb-section-heading">
          Moodboard details
        </h2>
      </div>

      <div className="basic-details-card mb-inner-white-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Field 1: Moodboard Name * */}
        <div className="mb-editor-field">
          <label htmlFor="mb-name-input" className="mb-editor-label">
            <span>Moodboard Name</span>
            <span className="mb-required-star">*</span>
          </label>
          <div className="mb-input-wrapper">
            <input
              id="mb-name-input"
              type="text"
              placeholder="Enter moodboard name"
              data-alt-placeholder="Enter Mood Board Name"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              className={`mb-editor-input ${errors?.name ? "error" : ""}`}
            />
          </div>
          {errors?.name && <p className="mb-editor-error-msg">{errors.name}</p>}
        </div>

        {/* Field 2 Row: Project * & Client * */}
        <div className="two-column-row mb-two-col-row mb-editor-row">
          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-project-select" className="mb-editor-label">
              <span>Project</span>
              <span className="mb-required-star">*</span>
            </label>
            <div className="mb-select-wrapper">
              <select
                id="mb-project-select"
                value={projectId}
                onChange={(e) => onProjectChange(e.target.value)}
                className={`mb-editor-select ${errors?.project ? "error" : ""}`}
              >
                <option value="">{defaults ? "Select Project" : "Loading projects..."}</option>
                {projectOptions.map((proj) => (
                  <option key={proj.id} value={proj.id}>
                    {proj.name}
                  </option>
                ))}
                <option value="custom-project">Custom Project Name...</option>
              </select>
              <ChevronDown size={18} className="mb-select-chevron" />
            </div>
            {projectId === "custom-project" && onProjectNameChange && (
              <input
                type="text"
                className="mb-editor-input"
                style={{ marginTop: 8 }}
                value={projectName || ""}
                onChange={(e) => onProjectNameChange(e.target.value)}
                placeholder="Enter custom project name"
              />
            )}
            {errors?.project && <p className="mb-editor-error-msg">{errors.project}</p>}
            {roomsState && roomsState.status !== "idle" && (
              <p className="mb-rooms-status" role="status">
                {roomsState.status === "loading" && "Getting this project's rooms..."}
                {roomsState.status === "ready" && roomsState.count > 0 && (
                  <>
                    {roomsState.count} {roomsState.count === 1 ? "room" : "rooms"} added from this project.{" "}
                    <button type="button" onClick={onOpenRooms}>Add images</button>
                  </>
                )}
                {roomsState.status === "ready" && roomsState.count === 0 && (
                  <>
                    This project has no rooms yet.{" "}
                    <button type="button" onClick={onOpenRooms}>Add rooms here</button>
                  </>
                )}
                {roomsState.status === "error" && (
                  <>
                    The project&apos;s rooms could not be loaded.{" "}
                    <button type="button" onClick={onRetryRooms}>Try again</button>
                  </>
                )}
              </p>
            )}
          </div>

          <div className="mb-editor-field flex-1">
            <label htmlFor="mb-client-name-input" className="mb-editor-label">
              <span>Client</span>
              <span className="mb-optional-badge">(From the project)</span>
            </label>
            {onClientNameChange ? (
              <input
                id="mb-client-name-input"
                type="text"
                className={`mb-editor-input ${errors?.client ? "error" : ""}`}
                value={clientName || ""}
                onChange={(e) => onClientNameChange(e.target.value)}
                placeholder="Enter client name"
              />
            ) : (
              <div className="mb-select-wrapper">
                <select
                  id="mb-client-select"
                  value={clientId || (selectedProject ? selectedProject.defaultClientId : "")}
                  onChange={(e) => onClientChange?.(e.target.value)}
                  className={`mb-editor-select ${errors?.client ? "error" : ""}`}
                >
                  <option value="">Select Client</option>
                  {clientOptions.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.name} {client.subtitle ? `(${client.subtitle})` : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown size={18} className="mb-select-chevron" />
              </div>
            )}
            {errors?.client && <p className="mb-editor-error-msg">{errors.client}</p>}
          </div>
        </div>

        {/* Field 3: Project Description */}
        <div className="mb-editor-field moodboard-description-field">
          <label htmlFor="mb-desc-input" className="mb-editor-label">
            <span>Description</span>
            <span className="mb-optional-badge">(Optional)</span>
          </label>
          <div className="moodboard-description mb-textarea-wrapper">
            <textarea
              id="mb-desc-input"
              rows={3}
              placeholder="Describe the concept, theme, or design direction."
              data-alt-placeholder="Enter description..."
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              className="mb-editor-textarea"
            />
          </div>
        </div>

        {/* Cover Image Picker & Positioning */}
        {onCoverImageChange && (
          <ImageSlotPicker
            label="Cover image"
            hint="Optional. If you leave this empty, the first room image is used."
            image={coverSlotImage}
            availableImages={availableImages}
            moodBoardId={moodBoardId}
            sectionRole="cover"
            aspectRatio="16 / 9"
            onChange={(img) => {
              if (img) {
                onCoverImageChange(img.previewUrl, img.cropSettings);
              } else {
                onCoverImageChange("", { x: 50, y: 50, zoom: 1 });
              }
            }}
          />
        )}

        {/* Everything the client document can carry but the user doesn't have to fill in */}
        {generalInfo && onGeneralInfoChange && (
          <details className="mb-optional-meta-box">
            <summary className="mb-optional-meta-title">More cover details (optional)</summary>
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 14 }}>
              {/* Company Name & Logo */}
              <div className="mb-two-col-row">
                <div className="mb-editor-field flex-1">
                  <label htmlFor="mb-company-name" className="mb-editor-label">
                    <span>Company Name</span>
                  </label>
                  <input
                    id="mb-company-name"
                    type="text"
                    className="mb-editor-input"
                    value={generalInfo.companyName}
                    onChange={(e) => updateGen("companyName", e.target.value)}
                    placeholder="Studio / Company Name"
                  />
                </div>

                <div className="mb-editor-field flex-1">
                  <label className="mb-editor-label">
                    <span>Company Logo</span>
                  </label>
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    style={{ display: "none" }}
                    onChange={(e) => handleLogoUpload(e.target.files)}
                  />
                  <div className="mb-logo-inline-row">
                    {generalInfo.companyLogo ? (
                      <div className="mb-logo-preview-pill">
                        <img src={generalInfo.companyLogo} alt="Company Logo" />
                        <button
                          type="button"
                          onClick={() => updateGen("companyLogo", null)}
                          aria-label="Clear company logo"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      className="mb-btn mb-btn-secondary"
                      style={{ height: 38, padding: "0 12px", fontSize: 12 }}
                      onClick={() => logoInputRef.current?.click()}
                      disabled={logoUploading}
                    >
                      <UploadCloud size={14} />
                      <span>{logoUploading ? "Uploading..." : generalInfo.companyLogo ? "Replace Logo" : "Upload Logo"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Subtitle / Tagline & Theme */}
              <div className="mb-two-col-row">
                <div className="mb-editor-field flex-1">
                  <label htmlFor="mb-subtitle-tagline" className="mb-editor-label">
                    <span>Cover Statement / Tagline</span>
                  </label>
                  <input
                    id="mb-subtitle-tagline"
                    type="text"
                    className="mb-editor-input"
                    value={generalInfo.subtitle}
                    onChange={(e) => updateGen("subtitle", e.target.value)}
                    placeholder="DESIGNING SPACES WITH PURPOSE."
                  />
                </div>

                {onThemeChange && (
                  <div className="mb-editor-field flex-1">
                    <label htmlFor="mb-theme-select" className="mb-editor-label">
                      <span>Presentation Theme</span>
                    </label>
                    <select
                      id="mb-theme-select"
                      className="mb-editor-select"
                      value={theme}
                      onChange={(e) => onThemeChange(e.target.value as MoodBoardThemeMode)}
                    >
                      <option value="editorial">Editorial (Reference Template)</option>
                      <option value="light">Light Architectural</option>
                      <option value="dark">Dark Charcoal</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="mb-three-col-row">
                <div className="mb-editor-field">
                  <label htmlFor="mb-proj-location" className="mb-editor-label">
                    <span>Project Location</span>
                  </label>
                  <input
                    id="mb-proj-location"
                    type="text"
                    className="mb-editor-input"
                    value={generalInfo.projectLocation || ""}
                    onChange={(e) => updateGen("projectLocation", e.target.value)}
                    placeholder="City / Site Location"
                  />
                </div>
                <div className="mb-editor-field">
                  <label htmlFor="mb-proj-type" className="mb-editor-label">
                    <span>Project Type</span>
                  </label>
                  <input
                    id="mb-proj-type"
                    type="text"
                    className="mb-editor-input"
                    value={generalInfo.projectType || ""}
                    onChange={(e) => updateGen("projectType", e.target.value)}
                    placeholder="Residential / Commercial / Hospitality"
                  />
                </div>
                <div className="mb-editor-field">
                  <label htmlFor="mb-creation-date" className="mb-editor-label">
                    <span>Creation Date</span>
                  </label>
                  <input
                    id="mb-creation-date"
                    type="date"
                    className="mb-editor-input"
                    value={generalInfo.creationDate || ""}
                    onChange={(e) => updateGen("creationDate", e.target.value)}
                  />
                </div>
              </div>

              {/* Document details */}
              <div>
                {onLeadChange && (
                  <div className="mb-editor-field">
                    <label htmlFor="mb-lead-select" className="mb-editor-label">
                      <span>Lead</span>
                    </label>
                    <select
                      id="mb-lead-select"
                      value={leadId || ""}
                      onChange={(e) => onLeadChange(e.target.value)}
                      className="mb-editor-select"
                    >
                      <option value="">No lead</option>
                      {leadOptions.map((lead) => (
                        <option key={lead.id} value={lead.id}>
                          {lead.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="mb-three-col-row" style={{ marginTop: 10 }}>
                  <div className="mb-editor-field">
                    <label htmlFor="mb-ref-no" className="mb-editor-label">
                      <span>Project Reference No.</span>
                    </label>
                    <input
                      id="mb-ref-no"
                      type="text"
                      className="mb-editor-input"
                      value={generalInfo.referenceNumber || ""}
                      onChange={(e) => updateGen("referenceNumber", e.target.value)}
                      placeholder="e.g. PRJ-2026-01"
                    />
                  </div>
                  <div className="mb-editor-field">
                    <label htmlFor="mb-prepared-by" className="mb-editor-label">
                      <span>Prepared By</span>
                    </label>
                    <input
                      id="mb-prepared-by"
                      type="text"
                      className="mb-editor-input"
                      value={generalInfo.preparedBy || ""}
                      onChange={(e) => updateGen("preparedBy", e.target.value)}
                      placeholder="Lead Architect / Designer"
                    />
                  </div>
                  <div className="mb-editor-field">
                    <label htmlFor="mb-version-no" className="mb-editor-label">
                      <span>Version Number</span>
                    </label>
                    <input
                      id="mb-version-no"
                      type="text"
                      className="mb-editor-input"
                      value={generalInfo.versionNumber || ""}
                      onChange={(e) => updateGen("versionNumber", e.target.value)}
                      placeholder="v1.0"
                    />
                  </div>
                </div>
                <div className="mb-editor-field" style={{ marginTop: 10 }}>
                  <label htmlFor="mb-add-notes" className="mb-editor-label">
                    <span>Internal notes</span>
                  </label>
                  <textarea
                    id="mb-add-notes"
                    rows={2}
                    className="mb-editor-textarea"
                    value={generalInfo.additionalNotes || ""}
                    onChange={(e) => updateGen("additionalNotes", e.target.value)}
                    placeholder="For your team. These notes are not printed in the PDF."
                  />
                </div>
              </div>
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
