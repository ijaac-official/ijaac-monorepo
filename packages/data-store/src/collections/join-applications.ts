import { randomUUID } from "node:crypto";
import type { BoardRole, JoinApplication, JoinApplicationStatus, JoinApplicationType, JoinProfileFields } from "@ijaac/shared";
import { readCollection, updateCollection } from "../json-store";

const COLLECTION = "join-applications";

export type NewJoinApplicationInput = JoinProfileFields & {
  applyAs: JoinApplicationType;
  photoKey?: string;
  photoType?: string;
};

/** Newest first; optionally only one status. */
export async function listJoinApplications(status?: JoinApplicationStatus): Promise<JoinApplication[]> {
  const items = await readCollection<JoinApplication>(COLLECTION);
  return items
    .filter((a) => !status || a.status === status)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export async function getJoinApplication(id: string): Promise<JoinApplication | null> {
  const items = await readCollection<JoinApplication>(COLLECTION);
  return items.find((a) => a.id === id) ?? null;
}

/**
 * Saves a new application. A second PENDING application from the same email
 * for the same role is refused, so double-submits do not create duplicates.
 */
export async function createJoinApplication(
  input: NewJoinApplicationInput
): Promise<{ ok: true; application: JoinApplication } | { ok: false; reason: string }> {
  const now = new Date().toISOString();
  const email = input.email.trim().toLowerCase();
  let result: { ok: true; application: JoinApplication } | { ok: false; reason: string } = {
    ok: false,
    reason: "Could not save the application",
  };
  await updateCollection<JoinApplication>(COLLECTION, (items) => {
    const dup = items.find((a) => a.status === "PENDING" && a.applyAs === input.applyAs && a.email.toLowerCase() === email);
    if (dup) {
      result = {
        ok: false,
        reason: "An application with this email is already under review. The editorial office will contact you soon.",
      };
      return items;
    }
    const application: JoinApplication = {
      ...input,
      email,
      id: randomUUID(),
      status: "PENDING",
      consentAt: now,
      submittedAt: now,
      updatedAt: now,
    };
    result = { ok: true, application };
    return [...items, application];
  });
  return result;
}

export async function updateJoinApplication(
  id: string,
  patch: Partial<Omit<JoinApplication, "id" | "submittedAt">>
): Promise<JoinApplication> {
  let updated: JoinApplication | undefined;
  await updateCollection<JoinApplication>(COLLECTION, (items) =>
    items.map((a) => {
      if (a.id !== id) return a;
      updated = { ...a, ...patch, updatedAt: new Date().toISOString() };
      return updated;
    })
  );
  if (!updated) throw new Error(`Application not found: ${id}`);
  return updated;
}

export async function decideJoinApplication(
  id: string,
  decision: {
    status: Exclude<JoinApplicationStatus, "PENDING">;
    decidedBy?: string;
    decisionNote?: string;
    approvedRole?: BoardRole;
    editorialBoardMemberId?: string;
    reviewerId?: string;
  }
): Promise<JoinApplication> {
  return updateJoinApplication(id, { ...decision, decidedAt: new Date().toISOString() });
}

export async function countPendingJoinApplications(): Promise<number> {
  return (await listJoinApplications("PENDING")).length;
}
