import type { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ApiErrorCode } from "@/lib/api/response";
import type { permissionsFor } from "@/lib/domain/permissions";

export interface WorkspaceAccessContext {
  userId: string;
  email?: string | null;
  displayName?: string | null;
  workspaceId: string;
  workspaceName?: string | null;
  currency: string;
  role: "owner" | "admin" | "member" | "viewer" | "client";
  permissions: ReturnType<typeof permissionsFor>;
}

export type WorkspaceAccessResult =
  | { access: WorkspaceAccessContext }
  | { response: NextResponse };

export interface ServerRouteDeps {
  ok: <T>(data: T, status?: number, id?: string) => NextResponse;
  fail: (
    code: ApiErrorCode,
    message: string,
    status: number,
    id: string,
    fields?: Record<string, string[]>
  ) => NextResponse;
  body: (request: Request) => Promise<any>;
  audit: (
    supabase: SupabaseClient,
    action: string,
    id: string,
    meta?: Record<string, unknown>
  ) => Promise<void>;
  workspaceAccess: (
    supabase: SupabaseClient,
    id: string,
    write?: boolean,
    admin?: boolean
  ) => Promise<WorkspaceAccessResult>;
}
