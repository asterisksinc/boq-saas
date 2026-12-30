import { describe, expect, it } from "vitest";
import { mergeClientApprovers } from "../lib/activities/approvers";

describe("client approvers (figma #67)", () => {
  it("lists one person once across project, invitation and dashboard access", () => {
    const out = mergeClientApprovers({
      projects: [{ id: "p1", client_name: "Asha Rao", client_email: "asha@test.invalid" }, { id: "p2", client_name: "Asha Rao" }],
      invitations: [{ project_id: "p3", client_name: "Asha", email: "ASHA@test.invalid" }],
      access: [{ project_id: "p1", user_id: "u1" }],
      profiles: [{ user_id: "u1", display_name: "Asha Rao" }],
    });
    expect(out).toEqual([{ name: "Asha Rao", email: "asha@test.invalid", userId: "u1", projectIds: ["p1", "p2", "p3"] }]);
  });

  it("tells two people with one name apart", () => {
    const out = mergeClientApprovers({
      projects: [{ id: "p1", client_name: "Ravi", client_email: "a@test.invalid" }, { id: "p2", client_name: "Ravi", client_email: "b@test.invalid" }],
      invitations: [], access: [], profiles: [],
    });
    expect(out.map((p) => p.name)).toEqual(["Ravi (a@test.invalid)", "Ravi (b@test.invalid)"]);
  });
});
