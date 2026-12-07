import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getIssue, getSubmission, updateSubmission } from "@ijaac/data-store";
import { requireSession } from "@/lib/requireSession";
import { buildTypesetPublishedPdf, hasPdfSource, type TypesettingReport } from "@/lib/publish";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const schema = z.object({ usesIjaacTemplate: z.boolean() });

/**
 * Marks whether the paper was written in the IJAAC Word template. Template
 * papers already leave the masthead area empty, so page 1 is published at
 * full size. Re-typesets straight away if the paper is already published.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const submission = await getSubmission(params.id);
  if (!submission) return NextResponse.json({ error: "Submission not found" }, { status: 404 });

  let updated = await updateSubmission(submission.id, { usesIjaacTemplate: parsed.data.usesIjaacTemplate });

  let typesetting: TypesettingReport | undefined;
  if (updated.status === "PUBLISHED" && updated.articleNumber && (await hasPdfSource(updated))) {
    const issue = updated.issueId ? await getIssue(updated.issueId).catch(() => null) : null;
    const outcome = await buildTypesetPublishedPdf(updated, updated.articleNumber, issue).catch(
      (err): { key?: string; report: TypesettingReport } => ({
        report: { result: "original", reason: (err as Error)?.message ?? "Typesetting failed" },
      })
    );
    typesetting = outcome.report;
    if (outcome.key) updated = await updateSubmission(submission.id, { publishedFileKey: outcome.key });
  }
  return NextResponse.json({ ok: true, usesIjaacTemplate: updated.usesIjaacTemplate, typesetting });
}
