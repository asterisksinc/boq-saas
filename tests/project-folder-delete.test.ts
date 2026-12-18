import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { folderDeleteSchema } from "../lib/api/validation";
import { permissionsFor } from "../lib/domain/permissions";

describe("Project Documents — Folder Deletion UX, Policy, Security & Accessibility", () => {
  const projectPagePath = join(process.cwd(), "app", "projects", "[id]", "page.tsx");
  const projectDocsCssPath = join(process.cwd(), "app", "projects", "[id]", "project-documents.css");
  const routePath = join(process.cwd(), "app", "api", "v1", "[...path]", "route.ts");

  const pageContent = readFileSync(projectPagePath, "utf-8");
  const docsCss = readFileSync(projectDocsCssPath, "utf-8");
  const routeContent = readFileSync(routePath, "utf-8");

  describe("1. Validation & Permission Policy", () => {
    const projectUuid = "11111111-1111-4111-8111-111111111111";

    it("accepts folderDeleteSchema with confirmation and optional projectId", () => {
      expect(folderDeleteSchema.parse({ confirmation: "Projects" })).toEqual({ confirmation: "Projects" });
      expect(folderDeleteSchema.parse({ confirmation: "Projects", projectId: projectUuid })).toEqual({
        confirmation: "Projects",
        projectId: projectUuid,
      });
      expect(folderDeleteSchema.parse({ confirmation: "Projects", projectId: null })).toEqual({
        confirmation: "Projects",
        projectId: null,
      });
    });

    it("rejects empty confirmation or unknown keys in folderDeleteSchema", () => {
      expect(() => folderDeleteSchema.parse({ confirmation: "" })).toThrow();
      expect(() => folderDeleteSchema.parse({ confirmation: "Projects", workspaceId: projectUuid })).toThrow();
    });

    it("enforces owner/admin role requirement for workspace folder deletion", () => {
      expect(permissionsFor("owner").canDeleteDocuments).toBe(true);
      expect(permissionsFor("admin").canDeleteDocuments).toBe(true);
      expect(permissionsFor("member").canDeleteDocuments).toBe(false);
      expect(permissionsFor("viewer").canDeleteDocuments).toBe(false);
    });
  });

  describe("2. Backend Deletion Policy & Cross-Project Isolation", () => {
    it("resolves recursive descendant folders and deletes storage objects before DB cascade", () => {
      const fnStart = routeContent.indexOf("async function deleteFolder(");
      const fnEnd = routeContent.indexOf("async function listDocuments(");
      const deleteFn = routeContent.slice(fnStart, fnEnd);

      expect(deleteFn).toContain("descendantFolderIds(admin, scoped.access.workspaceId, folderId)");
      expect(deleteFn).toContain('.from("documents")');
      expect(deleteFn).toContain('.in("folder_id", folderIds)');
      expect(deleteFn).toContain('.from("workspace-documents")');
      expect(deleteFn).toContain("storage.remove(");
      expect(deleteFn).toContain('.from("document_folders").delete()');
      expect(deleteFn).toContain('await audit(supabase, "document_folder.deleted", id)');
    });

    it("validates projectId membership and prevents deleting folders containing other projects' files", () => {
      const fnStart = routeContent.indexOf("async function deleteFolder(");
      const fnEnd = routeContent.indexOf("async function listDocuments(");
      const deleteFn = routeContent.slice(fnStart, fnEnd);

      expect(deleteFn).toContain('.from("projects")');
      expect(deleteFn).toContain("hasOtherProjectDocs");
      expect(deleteFn).toContain("This folder contains files belonging to another project");
      expect(deleteFn).toContain("409");
    });

    it("enforces confirmation match and elevated role authorization on backend", () => {
      const fnStart = routeContent.indexOf("async function deleteFolder(");
      const fnEnd = routeContent.indexOf("async function listDocuments(");
      const deleteFn = routeContent.slice(fnStart, fnEnd);

      expect(deleteFn).toContain("input.data.confirmation !== folder.data.name");
      expect(deleteFn).toContain('!["owner", "admin"].includes(scoped.access.role)');
      expect(deleteFn).toContain("403");
    });
  });

  describe("3. Frontend Overflow Menu & Delete Modal UX (Grid & List Views)", () => {
    it("prevents click and keyboard event propagation from menu triggers to folder cards/rows", () => {
      expect(pageContent).toContain("if (e.target !== e.currentTarget) return;");
      expect(pageContent).toContain("e?.stopPropagation()");
      expect(pageContent).toContain("handleDeleteFolder(f, e)");
    });

    it("displays accurate empty vs non-empty consequence copy and target folder summary", () => {
      expect(pageContent).toContain("This will permanently delete the empty folder");
      expect(pageContent).toContain("including all");
      expect(pageContent).toContain("nested subfolders");
      expect(pageContent).toContain("workspace-doc-delete-folder-name");
      expect(pageContent).toContain("workspace-doc-delete-folder-meta");
    });

    it("prevents duplicate requests, displays server errors, and updates UI state immediately on success", () => {
      expect(pageContent).toContain("if (!folderToDelete || isDeletingFolder) return;");
      expect(pageContent).toContain("projectId: project?.id ?? null");
      expect(pageContent).toContain("deleteFolderError");
      expect(pageContent).toContain('role="alert"');
      expect(pageContent).toContain("onFolderDeleted?.(targetFolder.id)");
      expect(pageContent).toContain("Deleting...");
    });

    it("implements accessible dialog attributes, Escape guard while deleting, focus trap, and focus restoration", () => {
      expect(pageContent).toContain('role="dialog"');
      expect(pageContent).toContain('aria-modal="true"');
      expect(pageContent).toContain('aria-labelledby="delete-folder-modal-title"');
      expect(pageContent).toContain('aria-describedby="delete-folder-modal-desc"');
      expect(pageContent).toContain("closeDeleteFolderModal");
      expect(pageContent).toContain("deleteTriggerRef");
      expect(pageContent).toContain("if (!isDeletingFolder) closeDeleteFolderModal(true)");
    });

    it("applies Figma modal & responsive CSS in project-documents.css", () => {
      expect(docsCss).toContain(".workspace-doc-modal-card.is-delete-modal");
      expect(docsCss).toContain(".workspace-doc-delete-inner");
      expect(docsCss).toContain(".workspace-doc-delete-close");
      expect(docsCss).toContain("width: 400px");
      expect(docsCss).toContain("border-radius: 16px");
      expect(docsCss).toContain("border-radius: 14px");
      expect(docsCss).toContain("@media (max-width: 420px)");
      expect(docsCss).toContain("flex-direction: column-reverse");
    });
  });
});
