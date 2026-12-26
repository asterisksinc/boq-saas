import { apiRequest, isApiError } from "../api/client";
import {
  MoodBoard,
  CreateMoodBoardInput,
  UpdateMoodBoardInput,
  MoodBoardRepository,
  MoodBoardTemplate,
  MoodBoardDefaults,
} from "./types";
import type { ProjectRoomRef } from "./flow";
import { MOOD_BOARD_TEMPLATES } from "./templates";
import {
  saveDraftMoodBoard,
  loadDraftMoodBoard,
  clearDraftMoodBoard,
} from "./storage";

async function moodApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiRequest<T>(`/api/v1/mood-boards${path}`, options);
}

function stripServerOwnedMoodBoardFields(raw: Record<string, unknown>): Record<string, unknown> {
  const {
    id: _id,
    createdBy: _createdBy,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    workspaceId: _workspaceId,
    userId: _userId,
    role: _role,
    permissions: _permissions,
    version: _version,
    useCount: _useCount,
    ...rest
  } = raw;
  return rest;
}

export class ApiMoodBoardRepository implements MoodBoardRepository {
  async getAll(filter: { projectId?: string } = {}): Promise<MoodBoard[]> {
    const query = filter.projectId ? `?projectId=${encodeURIComponent(filter.projectId)}` : "";
    const result = await moodApi<{ items: MoodBoard[]; total: number }>(query);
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
      body: JSON.stringify(stripServerOwnedMoodBoardFields(input as unknown as Record<string, unknown>)),
    });
  }

  async update(id: string, input: UpdateMoodBoardInput): Promise<MoodBoard> {
    return moodApi<MoodBoard>(`/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(stripServerOwnedMoodBoardFields(input as unknown as Record<string, unknown>)),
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

  async getProjectRooms(projectId: string): Promise<ProjectRoomRef[]> {
    const result = await apiRequest<{ items: ProjectRoomRef[] }>(
      `/api/v1/projects/${encodeURIComponent(projectId)}/rooms`
    );
    return result.items || [];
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
