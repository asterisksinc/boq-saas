"use client";

import { ArrowDown, ArrowUp, Edit3, Trash2 } from "lucide-react";
import type { ActivityStage } from "@/lib/types";

interface StageListProps {
    stages: ActivityStage[];
    projectCount: (stage: ActivityStage) => number;
    /** Off while searching or filtering: neighbours on screen are then not neighbours in the order */
    canReorder: boolean;
    busy: boolean;
    onMove: (stageId: string, step: -1 | 1) => void;
    onEdit: (stage: ActivityStage) => void;
    onDelete: (stageId: string) => void;
}

/** Figma #47: stages as a list, where they can be reordered, edited and deleted. */
export default function StageList({ stages, projectCount, canReorder, busy, onMove, onEdit, onDelete }: StageListProps) {
    return (
        <div className="activities-tasks-table-frame tasks-table-card">
            <div className="activities-tasks-table-wrap tasks-table-wrap">
                <table className="activities-tasks-table tasks-table activities-stage-list">
                    <thead>
                        <tr>
                            <th>ORDER</th>
                            <th>STAGE</th>
                            <th>TYPE</th>
                            <th>PROJECTS</th>
                            <th>ACTIONS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {stages.map((stage, index) => (
                            <tr key={stage.id}>
                                <td>{canReorder ? index + 1 : "—"}</td>
                                <td>
                                    <span className="activities-stage-list-dot" style={{ background: stage.color || "var(--brand)" }} />
                                    {stage.name}
                                </td>
                                <td>{stage.terminalType === "completed" ? "Completed" : stage.terminalType === "lost" ? "Lost" : "Active"}</td>
                                <td>{projectCount(stage)}</td>
                                <td>
                                    <div className="activities-stage-list-actions">
                                        <button type="button" aria-label={`Move ${stage.name} up`} disabled={!canReorder || busy || index === 0} onClick={() => onMove(stage.id, -1)}>
                                            <ArrowUp size={15} />
                                        </button>
                                        <button type="button" aria-label={`Move ${stage.name} down`} disabled={!canReorder || busy || index === stages.length - 1} onClick={() => onMove(stage.id, 1)}>
                                            <ArrowDown size={15} />
                                        </button>
                                        <button type="button" aria-label={`Edit ${stage.name}`} onClick={() => onEdit(stage)}>
                                            <Edit3 size={15} />
                                        </button>
                                        <button type="button" className="danger" aria-label={`Delete ${stage.name}`} onClick={() => onDelete(stage.id)}>
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
