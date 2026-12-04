import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getIssue, getSubmission, updateSubmission } from "@ijaac/data-store";
import { S3_PREFIXES, getObjectBuffer, headObject } from "@ijaac/aws";
import { inspectPdf } from "@ijaac/certificate";
import { requireSession } from "@/lib/requireSession";
import { buildTypesetPublishedPdf, type TypesettingReport } from "@/lib/publish";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_FINAL_PDF_BYTES = 40 * 1024 * 1024;

const schema = z.object({
  key: z.string().min(1),
  fileName: z.string().trim().min(1).max(255),
});

/**
 * Confirms an uploaded final PDF: checks it really is a readable PDF, stores
 * it as the publishing source, and - if the paper is already published -
 * re-typesets it so readers get the journal header/footer version right away.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { key, fileName } = parsed.data;

  const submission = await getSubmission(params.id);
  if (!submission) return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  // The key must be one we issued for this submission.
  if (!key.startsWith(`${S3_PREFIXES.manuscripts}final/${submission.id}/`)) {
    return NextResponse.json({ error: "Invalid upload" }, { status: 400 });
  }

  const head = await headObject(key);
  if (!head || head.size === 0) return NextResponse.json({ error: "Upload not found - try again" }, { status: 400 });
  if (head.size > MAX_FINAL_PDF_BYTES) return NextResponse.json({ error: "The PDF must be 40 MB or smaller" }, { status: 400 });

  const bytes = await getObjectBuffer(key);
  if (!bytes || bytes.length === 0) return NextResponse.json({ error: "Upload not found - try again" }, { status: 400 });
  const check = await inspectPdf(bytes);
  if (!check.ok) {
    return NextResponse.json(
      { error: `This file is not a readable PDF (${check.reason ?? "invalid"}). Export it again as PDF and retry.` },
      { status: 400 }
    );
  }

  let updated = await updateSubmission(submission.id, {
    finalPdfKey: key,
    finalPdfName: fileName,
    finalPdfUploadedAt: new Date().toISOString(),
  });

  let typesetting: TypesettingReport | undefined;
  if (updated.status === "PUBLISHED" && updated.articleNumber) {
    const issue = updated.issueId ? await getIssue(updated.issueId).catch(() => null) : null;
    const outcome = await buildTypesetPublishedPdf(updated, updated.articleNumber, issue).catch(
      (err): { key?: string; report: TypesettingReport } => ({
        report: { result: "original", reason: (err as Error)?.message ?? "Typesetting failed" },
      })
    );
    typesetting = outcome.report;
    if (outcome.key) updated = await updateSubmission(submission.id, { publishedFileKey: outcome.key });
  }

  return NextResponse.json({ ok: true, finalPdfName: fileName, pageCount: check.pageCount, typesetting });
}
