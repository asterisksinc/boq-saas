"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import "@/app/leads/leads.css";
import { Drawer, Field, SelectInput } from "@/components/leads/LeadUi";
import { getCostingCategories } from "@/lib/api/costing";
import { categoryOptions } from "@/lib/boq/categoryChecklist";
import { describeRoom, roomMeasurements, type RoomUnit } from "@/lib/boq/roomDimensions";

export interface NewRoom {
    name: string;
    /** Empty when no category was picked */
    category: string;
    /** Readable dimensions, area and volume; empty when nothing was measured */
    description: string;
}

interface AddRoomDrawerProps {
    /** Names already in this BOQ: a BOQ cannot hold two rooms with one name */
    existingNames: string[];
    onClose: () => void;
    /** Resolves to an error message, or null once the room is saved */
    onSubmit: (room: NewRoom) => Promise<string | null>;
}

const SIDES = [["length", "Length"], ["width", "Width"], ["height", "Height"]] as const;
const show = (value: number) => value.toLocaleString("en-IN");

/** Figma #98: add a room from a form on the right, with its category, dimensions, area and volume. */
export default function AddRoomDrawer({ existingNames, onClose, onSubmit }: AddRoomDrawerProps) {
    const formId = useId();
    const [name, setName] = useState("");
    const [category, setCategory] = useState("");
    const [unit, setUnit] = useState<RoomUnit>("ft");
    const [sides, setSides] = useState({ length: "", width: "", height: "" });
    const [options, setOptions] = useState<string[]>(() => categoryOptions([]));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        // The system list shows at once; the workspace's own categories join it if they load
        getCostingCategories({ pageSize: 100, seed: false })
            .then((res) => { if (!cancelled) setOptions(categoryOptions(res.items)); })
            .catch(() => undefined);
        return () => { cancelled = true; };
    }, []);

    const { area, volume } = roomMeasurements(sides);
    const close = () => { if (!saving) onClose(); };

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        if (saving) return;
        const title = name.trim();
        if (!title) return setError("Enter a room name.");
        if (existingNames.some((n) => n.trim().toLowerCase() === title.toLowerCase())) return setError(`This BOQ already has a room called "${title}".`);
        if (SIDES.some(([key]) => sides[key] !== "" && !(Number(sides[key]) > 0))) return setError("Dimensions must be greater than 0.");
        setSaving(true);
        setError("");
        const failed = await onSubmit({ name: title, category, description: describeRoom(sides, unit) });
        if (failed) {
            setError(failed);
            setSaving(false);
        }
    };

    return createPortal(
        <div className="leads-page">
            <Drawer
                title="Add Room"
                open
                onClose={close}
                footer={
                    <>
                        <button type="button" className="ld-btn" onClick={close} disabled={saving}>Cancel</button>
                        <button type="submit" form={formId} className="ld-btn ld-btn--primary" disabled={saving || !name.trim()}>
                            {saving ? "Adding…" : "Add Room"}
                        </button>
                    </>
                }
            >
                <form id={formId} className="boq-add-room-form" onSubmit={submit} noValidate>
                    {error ? <p className="ld-form-error" role="alert">{error}</p> : null}
                    <Field label="Room Name" required>
                        <input value={name} maxLength={120} placeholder="ex. Master Bedroom" onChange={(e) => setName(e.target.value)} autoFocus />
                    </Field>
                    <Field label="Linked Category">
                        <SelectInput value={category} onChange={setCategory} placeholder="Select category" options={options.map((o) => ({ value: o, label: o }))} />
                    </Field>
                    <div className="boq-add-room-dimensions" role="group" aria-label="Dimensions">
                        <Field label="Unit">
                            <SelectInput value={unit} onChange={(value) => setUnit(value as RoomUnit)} options={[{ value: "ft", label: "Feet" }, { value: "m", label: "Meters" }]} />
                        </Field>
                        <div className="boq-add-room-sides">
                            {SIDES.map(([key, label]) => (
                                <Field key={key} label={label}>
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        min="0"
                                        step="any"
                                        placeholder="0"
                                        value={sides[key]}
                                        onChange={(e) => setSides((prev) => ({ ...prev, [key]: e.target.value }))}
                                    />
                                </Field>
                            ))}
                        </div>
                    </div>
                    <dl className="boq-add-room-totals" aria-live="polite">
                        <div><dt>Area</dt><dd>{show(area)} <span>sq.{unit}</span></dd></div>
                        <div><dt>Volume</dt><dd>{show(volume)} <span>cu.{unit}</span></dd></div>
                    </dl>
                </form>
            </Drawer>
        </div>,
        document.body,
    );
}
