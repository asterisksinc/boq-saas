import {
  MoodBoard,
  CreateMoodBoardInput,
  UpdateMoodBoardInput,
  MoodBoardRepository,
  MoodBoardTemplate,
  MoodBoardDefaults,
} from "./types";
import { MOOD_BOARD_TEMPLATES } from "./templates";
import {
  saveDraftMoodBoard,
  loadDraftMoodBoard,
  clearDraftMoodBoard,
} from "./storage";

async function moodApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/v1/mood-boards${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(payload?.error?.message || "Mood board request failed.") as Error & {
      status?: number;
    };
    err.status = response.status;
    throw err;
  }
  return payload.data as T;
}

export class ApiMoodBoardRepository implements MoodBoardRepository {
  async getAll(): Promise<MoodBoard[]> {
    const result = await moodApi<{ items: MoodBoard[]; total: number }>("");
    return result.items || [];
  }

  async getById(id: string): Promise<MoodBoard | null> {
    try {
      return await moodApi<MoodBoard>(`/${encodeURIComponent(id)}`);
    } catch (err) {
      if ((err as { status?: number })?.status === 404) {
        return null;
      }
      throw err;
    }
  }

  async create(input: CreateMoodBoardInput): Promise<MoodBoard> {
    return moodApi<MoodBoard>("", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async update(id: string, input: UpdateMoodBoardInput): Promise<MoodBoard> {
    return moodApi<MoodBoard>(`/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  }

  async delete(id: string): Promise<void> {
    await moodApi(`/${encodeURIComponent(id)}`, { method: "DELETE" });
  }

  async duplicate(id: string): Promise<MoodBoard> {
    return moodApi<MoodBoard>(`/${encodeURIComponent(id)}/duplicate`, {
      method: "POST",
    });
  }

  async archive(id: string): Promise<MoodBoard> {
    return this.update(id, { status: "ARCHIVED" });
  }

  async getTemplates(): Promise<MoodBoardTemplate[]> {
    return MOOD_BOARD_TEMPLATES;
  }

  async getDefaults(): Promise<MoodBoardDefaults> {
    return moodApi<MoodBoardDefaults>("/defaults");
  }

  saveDraft(data: unknown): void {
    saveDraftMoodBoard(data);
  }

  loadDraft(): any | null {
    return loadDraftMoodBoard();
  }

  clearDraft(): void {
    clearDraftMoodBoard();
  }
}

export const LocalMoodBoardRepository = ApiMoodBoardRepository;
export const moodBoardRepository = new ApiMoodBoardRepository();
