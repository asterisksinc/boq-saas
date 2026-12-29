import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { documentDeleteSchema } from "../lib/api/validation";
import { permissionsFor } from "../lib/domain/permissions";

describe("Project Documents — File Deletion Modal, Backend Consistency & Security", () => {
  const projectPagePath = join(process.cwd(), "app", "projects", "[id]", "page.tsx");
  const projectDocsCssPath = join(process.cwd(), "app", "projects", "[id]", "project-documents.css");
  const routePath = join(process.cwd(), "app", "api", "v1", "[...path]", "route.ts");

  const pageContent = readFileSync(projectPagePath, "utf-8");
  const docsCss = readFileSync(projectDocsCssPath, "utf-8");
  const routeContent = readFileSync(routePath, "utf-8");

  describe("1. Validation & Permission Policy", () => {
    const projectUuid = "11111111-1111-4111-8111-111111111111";

    it("accepts documentDeleteSchema with optional or nullable projectId", () => {
      expect(documentDeleteSchema.parse({})).toEqual({});
      expect(documentDeleteSchema.parse({ projectId: projectUuid })).toEqual({
        projectId: projectUuid,
      });
      expect(documentDeleteSchema.parse({ projectId: null })).toEqual({
        projectId: null,
      });
    });

    it("rejects malformed projectId or unknown properties in documentDeleteSchema", () => {
      expect(() => documentDeleteSchema.parse({ projectId: "not-a-uuid" })).toThrow();
      expect(() => documentDeleteSchema.parse({ storagePath: "hack/path" })).toThrow();
    });

    it("restricts file deletion to elevated roles in workspace permissions", () => {
      expect(permissionsFor("owner").canDeleteDocuments).toBe(true);
      expect(permissionsFor("admin").canDeleteDocuments).toBe(true);
      expect(permissionsFor("member").canDeleteDocuments).toBe(false);
      expect(permissionsFor("viewer").canDeleteDocuments).toBe(false);
    });
  });

  describe("2. Backend File Deletion Consistency & Isolation", () => {
    const fnStart = routeContent.indexOf("async function deleteDocument(");
    const fnEnd = routeContent.indexOf("async function approveDocument(");
    const deleteFn = routeContent.slice(fnStart, fnEnd);

    it("enforces workspace scoping, role/ownership authorization, and cross-project isolation", () => {
      expect(deleteFn).toContain("workspaceAccess(supabase, id, true, false)");
      expect(deleteFn).toContain('.eq("workspace_id", scoped.access.workspaceId)');
      expect(deleteFn).toContain('.eq("id", documentId)');
      expect(deleteFn).toContain('scoped.access.role === "client"');
      expect(deleteFn).toContain('!["owner", "admin"].includes(scoped.access.role)');
      expect(deleteFn).toContain('.from("projects")');
      expect(deleteFn).toContain("result.data.project_id !== targetProjectId");
      expect(deleteFn).toContain("409");
    });

    it("removes storage object and verifies DB row deletion before updating folder timestamp", () => {
      expect(deleteFn).toContain('.from("workspace-documents").remove([result.data.storage_path])');
      expect(deleteFn).toContain('.from("documents")');
      expect(deleteFn).toContain(".delete()");
      expect(deleteFn).toContain('.select("id")');
      expect(deleteFn).toContain("if (!deleted.data)");
      expect(deleteFn).toContain('.from("document_folders")');
      expect(deleteFn).toContain('await audit(supabase, "document.deleted", id)');
    });
  });

  describe("3. Frontend File Delete Modal, Accessibility & Responsive Styling", () => {
    it("uses Figma outer/inner modal card, dynamic filename, file-type icon, and 20px checkbox", () => {
      expect(pageContent).toContain("fileToDelete &&");
      expect(pageContent).toContain('aria-labelledby="delete-file-modal-title"');
      expect(pageContent).toContain('aria-describedby="delete-file-modal-desc"');
      expect(pageContent).toContain("Delete File?");
      expect(pageContent).toContain('This file will be permanently deleted from &quot;{fileToDelete.name}&quot;. This action cannot be undone.');
      expect(pageContent).toContain("workspace-doc-delete-file-badge is-file-badge");
      expect(pageContent).toContain("renderFileIcon(fileToDelete.name)");
      expect(pageContent).toContain("size(fileToDelete.sizeBytes)");
      expect(pageContent).toContain("I understand this action cannot be undone");
      expect(pageContent).toContain("No, Keep It,");
      expect(pageContent).toContain("Yes, Delete!");
    });

    it("guards duplicate submits, shows inline errors, handles keyboard isolation, and updates UI immediately", () => {
      expect(pageContent).toContain("if (!fileToDelete || isDeletingFile) return;");
      expect(pageContent).toContain("deleteFileError");
      expect(pageContent).toContain("onDocDeleted?.(targetDoc.id)");
      expect(pageContent).toContain("closeDeleteFileModal");
      expect(pageContent).toContain("if (!isDeletingFile) closeDeleteFileModal(true)");
      expect(pageContent).toContain('handleDeleteDoc(x, e)');
    });

    it("defines #F2F3F2 file badge, 20px checkbox, long-name wrap protection, and viewport scroll safety in CSS", () => {
      expect(docsCss).toContain(".is-file-badge");
      expect(docsCss).toContain("background: var(--x-bg-f2f3f2)");
      expect(docsCss).toContain("max-height: calc(100dvh - 32px)");
      expect(docsCss).toContain("overflow-wrap: anywhere");
      expect(docsCss).toContain("width: 20px");
      expect(docsCss).toContain("height: 20px");
    });
  });
});
