/** Figma #67: the clients who can be named as an approver. */
export interface ClientApprover {
    name: string;
    email: string | null;
    userId: string | null;
    projectIds: string[];
}

export function mergeClientApprovers(input: {
    projects: { id: string; client_name?: string | null; client_email?: string | null }[];
    invitations: { project_id: string; email?: string | null; client_name?: string | null }[];
    access: { project_id: string; user_id: string }[];
    profiles: { user_id: string; display_name?: string | null }[];
}): ClientApprover[] {
    const people: ClientApprover[] = [];
    const clean = (v?: string | null) => v?.trim() || "";

    // One entry per person: matched by account, then email, then name
    const add = (name: string, email: string, userId: string | null, projectId: string) => {
        if (!name) return;
        const found = people.find(
            (p) =>
                (userId && p.userId === userId) ||
                (email && p.email?.toLowerCase() === email.toLowerCase()) ||
                ((!email || !p.email) && p.name.toLowerCase() === name.toLowerCase())
        );
        if (!found) {
            people.push({ name, email: email || null, userId, projectIds: [projectId] });
            return;
        }
        found.userId ||= userId;
        found.email ||= email || null;
        if (!found.projectIds.includes(projectId)) found.projectIds.push(projectId);
    };

    for (const p of input.projects) add(clean(p.client_name), clean(p.client_email), null, p.id);
    for (const i of input.invitations) add(clean(i.client_name) || clean(i.email), clean(i.email), null, i.project_id);
    for (const a of input.access) {
        const name = clean(input.profiles.find((u) => u.user_id === a.user_id)?.display_name);
        add(name, "", a.user_id, a.project_id);
    }

    // The dropdown picks by name, so two people with one name are told apart by email
    const counts = new Map<string, number>();
    for (const p of people) counts.set(p.name.toLowerCase(), (counts.get(p.name.toLowerCase()) ?? 0) + 1);
    return people
        .map((p) => ((counts.get(p.name.toLowerCase()) ?? 0) > 1 && p.email ? { ...p, name: `${p.name} (${p.email})` } : p))
        .sort((a, b) => a.name.localeCompare(b.name));
}
