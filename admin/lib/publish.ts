import type { Issue, Submission } from "@ijaac/shared";
import { getObjectBuffer, getObjectHead, putObjectBuffer, S3_PREFIXES } from "@ijaac/aws";
import { inspectPdf, tryTypesetPdf } from "@ijaac/certificate";
import { loadLogoPng } from "@/app/api/submissions/[id]/certificates/_lib";

export interface TypesettingReport {
  /** "typeset" = journal template applied; "original" = original file is what gets published */
  result: "typeset" | "original";
  reason?: string;
  pageCount?: number;
}

/** The file publishing works from: the editor's final PDF if uploaded, else the author's manuscript. */
export function publishSourceKey(s: Pick<Submission, "finalPdfKey" | "fileKey">): string {
  return s.finalPdfKey || s.fileKey;
}

/** True when the publishing source is a real PDF (checked by its first bytes, not the file name). */
export async function hasPdfSource(s: Pick<Submission, "finalPdfKey" | "fileKey">): Promise<boolean> {
  const head = await getObjectHead(publishSourceKey(s), 8).catch(() => null);
  return !!head && head.length >= 4 && String.fromCharCode(...head.slice(0, 4)) === "%PDF";
}

export const WORD_FILE_MESSAGE =
  "This paper is a Word file. Upload its final PDF (Manuscript File panel) before publishing - the journal header and footer can only be added to a PDF.";

export async function buildTypesetPublishedPdf(
  submission: Submission,
  articleNumber: string,
  issue: Issue | null
): Promise<{ key?: string; report: TypesettingReport }> {
  const original = await getObjectBuffer(publishSourceKey(submission));
  if (!original || original.length === 0) {
    return { report: { result: "original", reason: "Original manuscript not found in storage" } };
  }

  const publishedAt = submission.publishedAt ? new Date(submission.publishedAt) : new Date();
  const result = await tryTypesetPdf(new Uint8Array(original), {
    title: submission.title,
    authors: submission.authors.map((a) => ({
      name: a.name,
      affiliation: a.affiliation,
      email: a.email,
      isCorresponding: a.isCorresponding,
    })),
    abstract: submission.abstract,
    keywords: submission.keywords,
    volume: submission.volume,
    issueNumber: submission.issueNumber,
    year: issue?.year ?? publishedAt.getUTCFullYear(),
    month: issue?.month ?? (issue ? undefined : publishedAt.getUTCMonth() + 1),
    articleNumber,
    receivedDate: new Date(submission.submittedAt),
    acceptedDate: submission.decidedAt ? new Date(submission.decidedAt) : undefined,
    publishedDate: publishedAt,
    logoPng: await loadLogoPng(),
    usesTemplate: !!submission.usesIjaacTemplate,
  });

  if (!result.ok) {
    return { report: { result: "original", reason: `${result.code}: ${result.reason}` } };
  }

  // Belt and braces: never write an empty/invalid PDF to S3.
  const check = await inspectPdf(result.pdf);
  if (!check.ok) {
    return { report: { result: "original", reason: `Typeset output invalid: ${check.reason}` } };
  }

  const key = `${S3_PREFIXES.published}${submission.id}/typeset.pdf`;
  await putObjectBuffer(key, Buffer.from(result.pdf), "application/pdf");
  return { key, report: { result: "typeset", pageCount: check.pageCount } };
}
