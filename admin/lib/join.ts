import { randomUUID } from "node:crypto";
import type { BoardRole, EditorialBoardMember, JoinApplication, Reviewer } from "@ijaac/shared";
import { S3_PREFIXES, copyObject, publicUrl } from "@ijaac/aws";
import { createEditorialBoardMember, createReviewer, listEditorialBoard } from "@ijaac/data-store";

const PLACEHOLDER_PHOTO = "https://placehold.co/300x300?text=Board+Member";

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "photo";

/** Copies the applicant's private photo to a public key (photos are only public after approval). */
async function publishPhoto(app: JoinApplication, folder: "editorial-board" | "reviewers"): Promise<string> {
  if (!app.photoKey) return PLACEHOLDER_PHOTO;
  const ext = app.photoKey.split(".").pop() || "jpg";
  const key = `${S3_PREFIXES.publicAssets}${folder}/${randomUUID()}-${slug(app.name)}.${ext}`;
  await copyObject(app.photoKey, key);
  return publicUrl(key);
}

const opt = (v?: string) => (v && v.trim() ? v.trim() : undefined);

function interestTags(text?: string): string[] {
  const seen = new Set<string>();
  return (text ?? "")
    .split(/[,;\n]/)
    .map((t) => t.trim())
    .filter((t) => {
      const k = t.toLowerCase();
      if (!t || seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 12);
}

/** Creates the public editorial board member from an approved application. */
export async function createBoardMemberFromApplication(app: JoinApplication, role: BoardRole): Promise<EditorialBoardMember> {
  const [photoUrl, members] = await Promise.all([publishPhoto(app, "editorial-board"), listEditorialBoard().catch(() => [])]);
  const displayOrder = members.reduce((max, m) => Math.max(max, m.displayOrder ?? 0), 0) + 1;
  return createEditorialBoardMember({
    name: app.name.trim(),
    designation: opt(app.designation),
    department: opt(app.department),
    affiliation: opt(app.affiliation),
    country: opt(app.country),
    address: opt(app.address),
    qualification: opt(app.qualification),
    qualificationInstitution: opt(app.qualificationInstitution),
    specialization: opt(app.specialization),
    photoUrl,
    bio: opt(app.bio),
    email: opt(app.email),
    linkedinUrl: opt(app.linkedinUrl),
    institutionalProfileUrl: opt(app.institutionalProfileUrl),
    googleScholarUrl: opt(app.googleScholarUrl),
    scopusUrl: opt(app.scopusUrl),
    orcid: opt(app.orcid),
    researchInterests: opt(app.researchInterests),
    publications: opt(app.publications),
    awards: opt(app.awards),
    memberships: opt(app.memberships),
    role,
    displayOrder,
    isActive: true,
  });
}

/** Creates the public, approved reviewer profile from an approved application. */
export async function createReviewerFromApplication(app: JoinApplication): Promise<Reviewer> {
  const photoUrl = await publishPhoto(app, "reviewers");
  const now = new Date().toISOString();
  const areas = interestTags([app.specialization, app.researchInterests].filter(Boolean).join(","));
  return createReviewer({
    name: app.name.trim(),
    designation: [opt(app.designation), opt(app.department)].filter(Boolean).join(", ") || undefined,
    affiliation: opt(app.affiliation),
    country: opt(app.country),
    photoUrl,
    bio: opt(app.bio),
    email: app.email.trim().toLowerCase(),
    linkedinUrl: opt(app.linkedinUrl),
    areasOfInterest: areas,
    status: "APPROVED",
    phone: opt(app.phone),
    orcid: opt(app.orcid),
    qualification: opt(app.qualification),
    experienceYears: app.experienceYears,
    motivation: opt(app.statement),
    appliedAt: app.submittedAt,
    approvedAt: now,
    isActive: true,
  });
}
