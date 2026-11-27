import type { EditorialBoardMember } from "@ijaac/shared";

export type AcademicLinkKind = "institution" | "scholar" | "scopus" | "orcid" | "linkedin";

export interface AcademicLink {
  kind: AcademicLinkKind;
  label: string;
  href: string;
}

function safeUrl(value?: string): string | undefined {
  const v = value?.trim();
  if (!v) return undefined;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Accepts a bare ORCID iD or an orcid.org link; returns the canonical https link. */
export function orcidUrl(value?: string): string | undefined {
  const m = value?.trim().match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dXx])/);
  return m ? `https://orcid.org/${m[1].toUpperCase()}` : undefined;
}

export function orcidId(value?: string): string | undefined {
  return orcidUrl(value)?.replace("https://orcid.org/", "");
}

const isScholar = (url?: string) => !!url && /scholar\.google\./i.test(url);

/**
 * Profile links in a fixed order. Some older entries stored a Google Scholar
 * link in the LinkedIn field; those are shown as Google Scholar instead.
 */
export function academicLinks(m: EditorialBoardMember): AcademicLink[] {
  const linkedin = safeUrl(m.linkedinUrl);
  const scholar = safeUrl(m.googleScholarUrl) ?? (isScholar(linkedin) ? linkedin : undefined);
  const links: (AcademicLink | undefined)[] = [
    (() => {
      const href = safeUrl(m.institutionalProfileUrl);
      return href ? { kind: "institution", label: "Institutional Profile", href } : undefined;
    })(),
    scholar ? { kind: "scholar", label: "Google Scholar", href: scholar } : undefined,
    (() => {
      const href = safeUrl(m.scopusUrl);
      return href ? { kind: "scopus", label: "Scopus", href } : undefined;
    })(),
    (() => {
      const href = orcidUrl(m.orcid);
      return href ? { kind: "orcid", label: "ORCID", href } : undefined;
    })(),
    linkedin && !isScholar(linkedin) ? { kind: "linkedin", label: "LinkedIn", href: linkedin } : undefined,
  ];
  return links.filter((l): l is AcademicLink => !!l);
}

/** "One entry per line" text -> clean list (drops bullets / numbering people paste in). */
export function lineItems(text?: string): string[] {
  return (text ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•▪●]|\(?\d{1,3}[.)\]])\s*/, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** Comma / semicolon / newline separated interests -> unique tags. */
export function interestTags(text?: string): string[] {
  const seen = new Set<string>();
  return (text ?? "")
    .split(/[,;\n]/)
    .map((t) => t.replace(/^\s*[-*•]\s*/, "").replace(/\s+/g, " ").trim())
    .filter((t) => {
      const k = t.toLowerCase();
      if (!t || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
}
