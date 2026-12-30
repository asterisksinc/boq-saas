"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import TableEmptyState from "@/components/shared/TableEmptyState";
import { moodBoardRepository } from "@/lib/mood-boards/repository";
import { formatRelativeDate } from "@/lib/mood-boards/helpers";
import type { MoodBoard } from "@/lib/mood-boards/types";
import MoodBoardStatusBadge from "./MoodBoardStatusBadge";

/** The project's moodboards, with a create button that carries the project along. */
export default function ProjectMoodBoards({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [boards, setBoards] = useState<MoodBoard[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const items = await moodBoardRepository.getAll({ projectId });
      setBoards(items.filter((b) => b.status !== "ARCHIVED"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Moodboards could not be loaded.");
    }
  }, [projectId]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = () =>
    router.push(`/mood-boards/new?mode=blank&projectId=${encodeURIComponent(projectId)}`);

  if (error) {
    return (
      <div className="ld-error" role="alert">
        <span>{error}</span>
        <button type="button" className="ld-btn" onClick={() => void load()}>
          Try again
        </button>
      </div>
    );
  }
  if (!boards) return <p role="status">Loading moodboards...</p>;
  if (!boards.length) {
    return (
      <TableEmptyState
        compact
        title="No Moodboards found"
        text="Collect references for this project's rooms and share them with the client."
        actionLabel="Create Moodboard"
        onAction={create}
      />
    );
  }

  return (
    <section aria-label="Project moodboards">
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <button type="button" className="ld-btn ld-btn--primary" onClick={create}>
          <Plus size={16} /> Create Moodboard
        </button>
      </div>
      <div className="ld-table-scroll">
        <table className="ld-table ld-table--compact">
          <thead>
            <tr>
              <th>Moodboard</th>
              <th>Images</th>
              <th>Status</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {boards.map((board) => (
              <tr key={board.id}>
                <td>
                  <button
                    type="button"
                    className="ld-link"
                    onClick={() => router.push(`/mood-boards/${board.id}`)}
                  >
                    {board.name}
                  </button>
                </td>
                <td>{board.images.length}</td>
                <td>
                  <MoodBoardStatusBadge status={board.status} />
                </td>
                <td>{formatRelativeDate(board.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
