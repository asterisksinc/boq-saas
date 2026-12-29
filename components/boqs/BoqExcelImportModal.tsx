"use client";

import React, { useState, useRef, ChangeEvent } from "react";
import { X, FileSpreadsheet, Loader2, CheckCircle2, AlertCircle, UploadCloud } from "lucide-react";
import { apiRequest, getApiErrorMessage } from "@/lib/api/client";
import { createBoq, previewBoqImport, uploadBoqImport } from "@/lib/api/boqs";
import ContextualAddAction from "@/components/shared/ContextualAddAction";

interface ProjectOption {
    id: string;
    name: string;
}

interface BoqExcelImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    projects: ProjectOption[];
    onSuccess: () => void;
}

export default function BoqExcelImportModal({
    isOpen,
    onClose,
    projects,
    onSuccess,
}: BoqExcelImportModalProps) {
    const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || "");
    const [file, setFile] = useState<File | null>(null);
    const [fileName, setFileName] = useState("");
    const [sheetNames, setSheetNames] = useState<string[]>([]);
    const [selectedSheet, setSelectedSheet] = useState("");
    const [previewRows, setPreviewRows] = useState<unknown[][]>([]);
    const [rowCount, setRowCount] = useState(0);

    const [isProcessing, setIsProcessing] = useState(false);
    const [statusMessage, setStatusMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Sync default project if not set
    React.useEffect(() => {
        if (!selectedProjectId && projects.length > 0) {
            setSelectedProjectId(projects[0].id);
        }
    }, [projects, selectedProjectId]);

    if (!isOpen) return null;

    const resetState = () => {
        setFile(null);
        setFileName("");
        setSheetNames([]);
        setSelectedSheet("");
        setPreviewRows([]);
        setRowCount(0);
        setIsProcessing(false);
        setStatusMessage("");
        setErrorMessage("");
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const handleFileSelected = async (selectedFile: File, sheetOverride?: string) => {
        setErrorMessage("");
        setStatusMessage("");
        const ext = selectedFile.name.split(".").pop()?.toLowerCase();
        if (!ext || !["xlsx", "xls", "csv"].includes(ext)) {
            setErrorMessage("Please select a valid Excel (.xlsx, .xls) or CSV spreadsheet.");
            return;
        }

        if (selectedFile.size > 25 * 1024 * 1024) {
            setErrorMessage("Spreadsheet file size cannot exceed 25 MB.");
            return;
        }

        setIsProcessing(true);
        setStatusMessage("Validating spreadsheet on server...");
        try {
            const preview = await previewBoqImport(selectedFile, selectedProjectId || undefined, sheetOverride);
            setFile(selectedFile);
            setFileName(preview.fileName || selectedFile.name);
            setSheetNames(preview.sheets || []);
            setSelectedSheet(preview.selectedSheet || "");
            setPreviewRows((preview.rows || []).slice(0, 5));
            setRowCount(Number(preview.rowCount || 0));
            setStatusMessage("");
        } catch (err) {
            setErrorMessage(getApiErrorMessage(err));
            setFile(null);
            setStatusMessage("");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const f = e.target.files?.[0];
        if (f) void handleFileSelected(f);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        const f = e.dataTransfer.files?.[0];
        if (f) void handleFileSelected(f);
    };

    const handleImportSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMessage("");
        setStatusMessage("");

        const projId = selectedProjectId || projects[0]?.id;
        if (!projId) {
            setErrorMessage("Please select an active project for this BOQ.");
            return;
        }

        if (!file) {
            setErrorMessage("Please select a spreadsheet file to import.");
            return;
        }

        setIsProcessing(true);
        setStatusMessage("Uploading spreadsheet and creating BOQ...");

        try {
            await uploadBoqImport(file, projId, {
                createBoq: true,
                sheet: selectedSheet || undefined,
            });

            setStatusMessage("BOQ successfully imported!");
            setTimeout(() => {
                handleClose();
                onSuccess();
            }, 400);
        } catch (err) {
            setErrorMessage(getApiErrorMessage(err));
        } finally {
            setIsProcessing(false);
        }
    };

    // One-click sample import preset for demo convenience
    const handleOneClickPreset = async () => {
        const projId = selectedProjectId || projects[0]?.id;
        if (!projId) {
            setErrorMessage("Please select an active project first.");
            return;
        }

        setIsProcessing(true);
        setStatusMessage("Loading 8-Room reference interior package...");
        setErrorMessage("");

        try {
            const newBoq = await createBoq({
                projectId: projId,
                method: "blank",
            });
            const boqId = newBoq?.id;

            if (boqId) {
                const sampleData = [
                    // Master Bedroom -> Furniture (8 items matching Figma specification)
                    { room: "Master Bedroom", category: "Furniture", subcategory: "Wardrobes", name: "Full Height Wardrobe", spec: "19mm BWP ply. laminate finish", unit: "Sq.ft", qty: 72, rate: 2875, waste: 5, tax: 18 },
                    { room: "Master Bedroom", category: "Furniture", subcategory: "Beds", name: "Kind Size Bed", spec: "Upholstered headboard", unit: "Nos", qty: 1, rate: 45800, waste: 0, tax: 18 },
                    { room: "Master Bedroom", category: "Furniture", subcategory: "Side Tables", name: "Side Table", spec: "600mm W, laminate finish", unit: "Nos", qty: 2, rate: 6250, waste: 5, tax: 18 },
                    { room: "Master Bedroom", category: "Furniture", subcategory: "Dressing Units", name: "Dressing Table", spec: "With mirror and drawers", unit: "Nos", qty: 1, rate: 24500, waste: 5, tax: 18 },
                    { room: "Master Bedroom", category: "Furniture", subcategory: "Study Units", name: "Study Table", spec: "Laminate top with storage", unit: "Nos", qty: 1, rate: 18750, waste: 5, tax: 18 },
                    { room: "Master Bedroom", category: "Furniture", subcategory: "TV Units", name: "TV Unit", spec: "Floating unit, laminate finish", unit: "Sq.ft", qty: 18, rate: 2650, waste: 5, tax: 18 },
                    { room: "Master Bedroom", category: "Furniture", subcategory: "Storage Units", name: "Chest of Drawers", spec: "4 drawer unit", unit: "Nos", qty: 1, rate: 16500, waste: 5, tax: 18 },
                    { room: "Master Bedroom", category: "Furniture", subcategory: "Mirrors", name: "Mirror with Frame", spec: "900mm x 1200mm", unit: "Nos", qty: 1, rate: 7250, waste: 0, tax: 18 },
                    // Master Bedroom -> Painting & Electrical categories
                    { room: "Master Bedroom", category: "Painting", subcategory: "Wall Finishing", name: "Interior Wall Paint", spec: "Premium acrylic emulsion", unit: "Sq.ft", qty: 450, rate: 45, waste: 5, tax: 18 },
                    { room: "Master Bedroom", category: "Electrical", subcategory: "Lighting", name: "Ceiling Concealed Light", spec: "12W LED warm white", unit: "Nos", qty: 8, rate: 850, waste: 0, tax: 18 },
                    // Additional Rooms
                    { room: "Bedroom 02", category: "Furniture", subcategory: "Side Tables", name: "Bedside Tables - Pair with Soft-Close", spec: "Custom, 18×24in", unit: "Set", qty: 15, rate: 2800, waste: 0, tax: 18 },
                    { room: "Bedroom 03", category: "Furniture", subcategory: "Side Tables", name: "Bedside Tables - Pair with Soft-Close", spec: "Custom, 18×24in", unit: "Set", qty: 20, rate: 2100, waste: 0, tax: 18 },
                    { room: "Living Room", category: "Furniture", subcategory: "Wardrobes", name: "Sliding Wardrobe 3-Panel Mirror Finish", spec: "MDF + PU Lacquer", unit: "RFt", qty: 10, rate: 12500, waste: 0, tax: 18 },
                    { room: "Dining Room", category: "Flooring", subcategory: "Stone", name: "Italian Marble 600×600mm Bianco Carrara", spec: "18mm thick, honed", unit: "Sqft", qty: 320, rate: 480, waste: 5, tax: 18 },
                    { room: "Kitchen", category: "Ceiling", subcategory: "Gypsum", name: "False Ceiling - Gypsum Board with Cove Lighting", spec: "Double layer GRP", unit: "No", qty: 24, rate: 3300, waste: 5, tax: 18 },
                    { room: "Study Room", category: "Furniture", subcategory: "Desks", name: "Modular Desk with Cable Management", spec: "Oak Veneer", unit: "No", qty: 2, rate: 18500, waste: 0, tax: 18 },
                    { room: "Guest Bedroom", category: "Furniture", subcategory: "Beds", name: "Queen Bed with Storage", spec: "Fabric Upholstered", unit: "No", qty: 1, rate: 38000, waste: 0, tax: 18 },
                ];

                const roomMap = new Map<string, string>();
                const categoryMap = new Map<string, string>();
                const subcategoryMap = new Map<string, { id: string; name: string }>();

                for (const sample of sampleData) {
                    let roomId = roomMap.get(sample.room.toLowerCase());
                    if (!roomId) {
                        try {
                            const rData = await apiRequest<{ id?: string }>(`/api/v1/boqs/${boqId}/rooms`, {
                                method: "POST",
                                body: JSON.stringify({ name: sample.room }),
                            });
                            if (rData?.id) {
                                roomId = rData.id;
                                roomMap.set(sample.room.toLowerCase(), roomId);
                            }
                        } catch { }
                    }

                    if (roomId) {
                        const catKey = `${roomId}:${sample.category.toLowerCase()}`;
                        let catId = categoryMap.get(catKey);
                        if (!catId) {
                            try {
                                const cData = await apiRequest<{ id?: string }>(`/api/v1/boqs/${boqId}/rooms/${roomId}/categories`, {
                                    method: "POST",
                                    body: JSON.stringify({ name: sample.category }),
                                });
                                if (cData?.id) {
                                    catId = cData.id;
                                    categoryMap.set(catKey, catId);
                                }
                            } catch { }
                        }

                        if (catId) {
                            let subcatId: string | undefined = undefined;
                            let subcatName: string | undefined = undefined;

                            if (sample.subcategory) {
                                const subKey = `${catId}:${sample.subcategory.toLowerCase()}`;
                                const existingSub = subcategoryMap.get(subKey);
                                if (existingSub) {
                                    subcatId = existingSub.id;
                                    subcatName = existingSub.name;
                                } else {
                                    try {
                                        const sData = await apiRequest<{ id?: string; name?: string }>(`/api/v1/boqs/${boqId}/categories/${catId}/subcategories`, {
                                            method: "POST",
                                            body: JSON.stringify({ name: sample.subcategory }),
                                        });
                                        if (sData?.id) {
                                            const createdId = String(sData.id);
                                            const createdName = String(sData.name || sample.subcategory);
                                            subcatId = createdId;
                                            subcatName = createdName;
                                            subcategoryMap.set(subKey, { id: createdId, name: createdName });
                                        }
                                    } catch { }
                                }
                            }

                            await apiRequest(`/api/v1/boqs/${boqId}/categories/${catId}/items`, {
                                method: "POST",
                                body: JSON.stringify({
                                    name: sample.name,
                                    description: sample.spec,
                                    unit: sample.unit,
                                    quantity: sample.qty,
                                    rate: sample.rate,
                                    wastePercent: sample.waste ?? 0,
                                    taxPercent: sample.tax ?? 18,
                                    subcategoryId: subcatId,
                                    subcategoryName: subcatName,
                                }),
                            });
                        }
                    }
                }
            }

            setStatusMessage("Sample 8-Room BOQ successfully created!");
            setTimeout(() => {
                handleClose();
                onSuccess();
            }, 500);
        } catch (err) {
            setErrorMessage(err instanceof Error ? err.message : "Failed to load sample data.");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="boq-modal-backdrop" onClick={handleClose}>
            <div
                className="boq-create-modal"
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: "560px", width: "100%" }}
            >
                <div className="boq-create-header">
                    <div>
                        <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 600, color: "var(--text-primary)", fontFamily: "'Urbanist', sans-serif" }}>
                            Import Excel Spreadsheet
                        </h3>
                        <p style={{ margin: "4px 0 0", fontSize: "14px", color: "var(--text-tertiary)", fontFamily: "'Urbanist', sans-serif" }}>
                            Upload a Bill of Quantities spreadsheet (.xlsx, .xls, .csv)
                        </p>
                    </div>
                    <button type="button" className="boq-close-button" onClick={handleClose} aria-label="Close dialog">
                        <X size={18} />
                    </button>
                </div>

                {errorMessage && (
                    <div
                        style={{
                            background: "var(--danger-bg)",
                            border: "1px solid var(--x-border-fca5a5)",
                            color: "var(--x-text-991b1b)",
                            padding: "10px 14px",
                            borderRadius: "8px",
                            fontSize: "13px",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginBottom: "16px",
                        }}
                    >
                        <AlertCircle size={16} />
                        <span>{errorMessage}</span>
                    </div>
                )}

                {statusMessage && (
                    <div
                        style={{
                            background: "var(--success-bg)",
                            border: "1px solid var(--x-border-86efac)",
                            color: "var(--x-text-166534)",
                            padding: "10px 14px",
                            borderRadius: "8px",
                            fontSize: "13px",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginBottom: "16px",
                        }}
                    >
                        <CheckCircle2 size={16} />
                        <span>{statusMessage}</span>
                    </div>
                )}

                <form onSubmit={handleImportSubmit}>
                    {/* Project & Version Selection */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 100px", gap: "12px", marginBottom: "16px" }}>
                        <div>
                            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "var(--text-primary)", marginBottom: "6px" }}>
                                Target Project *
                            </label>
                            <select
                                value={selectedProjectId}
                                onChange={(e) => setSelectedProjectId(e.target.value)}
                                style={{
                                    width: "100%",
                                    height: "42px",
                                    padding: "0 12px",
                                    border: "1px solid var(--border-strong)",
                                    borderRadius: "6px",
                                    background: "var(--surface-1)",
                                    fontFamily: "'Urbanist', sans-serif",
                                    fontSize: "14px",
                                    color: "var(--text-primary)",
                                    outline: "none",
                                }}
                            >
                                {projects.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>
                            <ContextualAddAction
                                entity="Project"
                                onClick={() => {
                                    window.location.href = "/projects?create=true&returnTo=%2Fboqs";
                                }}
                            />
                        </div>
                        <div>
                            <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "var(--text-primary)", marginBottom: "6px" }}>
                                Worksheet
                            </label>
                            <select
                                value={selectedSheet}
                                disabled={!file || sheetNames.length === 0 || isProcessing}
                                onChange={(e) => {
                                    const nextSheet = e.target.value;
                                    setSelectedSheet(nextSheet);
                                    if (file) void handleFileSelected(file, nextSheet);
                                }}
                                style={{
                                    width: "100%",
                                    height: "42px",
                                    padding: "0 12px",
                                    border: "1px solid var(--border-strong)",
                                    borderRadius: "6px",
                                    fontFamily: "'Urbanist', sans-serif",
                                    fontSize: "14px",
                                    color: "var(--text-primary)",
                                    background: "var(--surface-1)",
                                    outline: "none",
                                    boxSizing: "border-box",
                                }}
                            >
                                {sheetNames.length === 0 ? (
                                    <option value="">Auto-generated BOQ ID &amp; version</option>
                                ) : (
                                    sheetNames.map((name) => (
                                        <option key={name} value={name}>{name}</option>
                                    ))
                                )}
                            </select>
                        </div>
                    </div>

                    {/* Drag and drop upload box */}
                    <div
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                            border: file ? "2px solid var(--brand)" : "2px dashed var(--border-strong)",
                            borderRadius: "8px",
                            padding: "24px 16px",
                            textAlign: "center",
                            background: file ? "var(--info-bg)" : "var(--surface-2)",
                            cursor: "pointer",
                            marginBottom: "16px",
                            transition: "all 0.15s ease",
                        }}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            style={{ display: "none" }}
                            onChange={handleFileChange}
                        />
                        {file ? (
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                                <FileSpreadsheet size={36} color="var(--link)" />
                                <strong style={{ color: "var(--text-primary)", fontSize: "14px" }}>{fileName}</strong>
                                <span style={{ color: "var(--text-tertiary)", fontSize: "12px" }}>
                                    {rowCount} rows parsed • Ready to import
                                </span>
                            </div>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
                                <UploadCloud size={36} color="var(--text-tertiary)" />
                                <strong style={{ color: "var(--text-primary)", fontSize: "14px" }}>
                                    Click to select or drag and drop Excel file
                                </strong>
                                <span style={{ color: "var(--text-tertiary)", fontSize: "12px" }}>
                                    Supports .xlsx, .xls, .csv files (max 10 MB)
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Preview summary */}
                    {previewRows.length > 0 && (
                        <div
                            style={{
                                background: "var(--surface-1)",
                                border: "1px solid var(--border-default)",
                                borderRadius: "6px",
                                padding: "10px 12px",
                                marginBottom: "16px",
                                fontSize: "12px",
                                color: "var(--text-secondary)",
                            }}
                        >
                            <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>Detected Preview: </span>
                            {rowCount} line items across worksheets. Columns will be mapped to Room, Item, Quantity & Rate.
                        </div>
                    )}

                    {/* One-click preset option */}
                    <div
                        style={{
                            background: "var(--surface-3)",
                            border: "1px solid var(--border-default)",
                            borderRadius: "6px",
                            padding: "12px 14px",
                            marginBottom: "20px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                        }}
                    >
                        <div>
                            <strong style={{ display: "block", fontSize: "13px", color: "var(--text-primary)" }}>
                                Need sample data?
                            </strong>
                            <span style={{ fontSize: "12px", color: "var(--text-tertiary)" }}>
                                Load 8-Room reference interior fit-out package
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleOneClickPreset}
                            disabled={isProcessing}
                            style={{
                                padding: "6px 14px",
                                background: "var(--surface-1)",
                                border: "1px solid var(--border-strong)",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: 600,
                                color: "var(--link)",
                                cursor: "pointer",
                            }}
                        >
                            Load 8 Rooms
                        </button>
                    </div>

                    {/* Actions */}
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isProcessing}
                            style={{
                                height: "42px",
                                padding: "0 18px",
                                border: "1px solid var(--border-strong)",
                                borderRadius: "6px",
                                background: "var(--surface-1)",
                                color: "var(--text-secondary)",
                                fontWeight: 600,
                                fontSize: "14px",
                                cursor: "pointer",
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isProcessing || !file}
                            style={{
                                height: "42px",
                                padding: "0 20px",
                                border: "none",
                                borderRadius: "6px",
                                background: isProcessing || !file ? "var(--x-bg-93c5fd)" : "var(--brand)",
                                color: "var(--on-brand)",
                                fontWeight: 600,
                                fontSize: "14px",
                                cursor: isProcessing || !file ? "not-allowed" : "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "8px",
                            }}
                        >
                            {isProcessing && <Loader2 size={16} className="animate-spin" />}
                            <span>{isProcessing ? "Importing..." : "Import BOQ"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
