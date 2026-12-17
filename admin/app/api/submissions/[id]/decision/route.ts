import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { apcInfo, decisionSchema, formatApc, type Issue } from "@ijaac/shared";
import {
  apcPayUrl,
  decideSubmission,
  getIssue,
  getSettings,
  getSubmission,
  nextArticleNumber,
  updateSubmission,
} from "@ijaac/data-store";
import { sendSubmissionDecisionEmail } from "@ijaac/email";
import { sendCertificatesAndPaper, type SendResult } from "../certificates/_lib";
import { WORD_FILE_MESSAGE, buildTypesetPublishedPdf, hasPdfSource, type TypesettingReport } from "@/lib/publish";

export const runtime = "nodejs";
export const maxDuration = 60;


export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await getSubmission(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  }

  const json = await req.json().catch(() => null);
  const parsed = decisionSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // The PDF is served through our own /article/view/[id] proxy route (see
  // frontend), which reads straight from the private bucket - no need to
  // copy anything to a public prefix on publish.
  let publishedFileKey: string | undefined;
  let articleNumber: string | undefined;
  let volume: string | undefined;
  let issueNumber: string | undefined;
  let issue: Issue | null = null;
  let typesetting: TypesettingReport | undefined;

  // Papers are only published from a PDF: a Word file cannot carry the
  // journal masthead/footer, and authors must receive a proper PDF.
  if (parsed.data.status === "PUBLISHED" && !(await hasPdfSource(existing))) {
    return NextResponse.json({ error: WORD_FILE_MESSAGE, code: "NEEDS_FINAL_PDF" }, { status: 422 });
  }

  // Accepted papers are published only once the Article Processing Charge is paid or waived.
  const settings = await getSettings();
  if (parsed.data.status === "PUBLISHED" && existing.status !== "PUBLISHED" && apcInfo(existing, settings).status === "DUE") {
    return NextResponse.json(
      {
        error:
          "The Article Processing Charge has not been paid yet. Wait for the author's payment, or record it in the APC panel (mark as paid / waive) before publishing.",
        code: "APC_DUE",
      },
      { status: 422 }
    );
  }

  if (parsed.data.status === "PUBLISHED") {
    // Highest existing number + 1 (never reuses a number freed by unpublishing).
    articleNumber = existing.articleNumber ?? (await nextArticleNumber());

    const issueId = parsed.data.issueId ?? existing.issueId;
    if (issueId) {
      issue = await getIssue(issueId);
      volume = issue?.volume ?? existing.volume;
      issueNumber = issue?.number ?? existing.issueNumber;
    }

    const outcome = await buildTypesetPublishedPdf(
      { ...existing, volume: volume ?? existing.volume, issueNumber: issueNumber ?? existing.issueNumber },
      articleNumber,
      issue
    ).catch((err): { key?: string; report: TypesettingReport } => {
      console.error("Typesetting failed, publishing the original file", err);
      return { report: { result: "original", reason: (err as Error)?.message ?? "Typesetting failed" } };
    });
    publishedFileKey = outcome.key;
    typesetting = outcome.report;
    if (typesetting.result === "original") {
      console.warn(`Submission ${existing.id}: publishing original file unchanged - ${typesetting.reason}`);
    }
  }

  const adminId = (session.user as { id?: string }).id;
  let updated = await decideSubmission(params.id, {
    status: parsed.data.status,
    reviewComment: parsed.data.reviewComment,
    decidedById: adminId,
    issueId: parsed.data.issueId,
    volume,
    issueNumber,
    publishedFileKey,
    articleNumber,
  });

  // A stale typeset file from an earlier publish must not outlive a failed
  // re-typeset: drop the key so readers get the original file instead.
  if (typesetting?.result === "original" && updated.publishedFileKey) {
    updated = await updateSubmission(params.id, { publishedFileKey: undefined });
  }

  if (parsed.data.status === "APPROVED") {
    // The acceptance email carries the APC payment link (or says no payment is needed).
    const apc = apcInfo(updated, settings);
    await sendSubmissionDecisionEmail(updated, "APPROVED", {
      status: apc.status,
      amountLabel: formatApc(apc.dueMinor, apc.currency),
      payUrl: apcPayUrl(updated.id),
      waiverPercent: apc.waiverPercent || undefined,
      manual: apc.currency === "USD" && !settings.internationalPaymentsEnabled,
    })
      .then(async () => {
        if (apc.status === "DUE") updated = await updateSubmission(params.id, { apcLinkSentAt: new Date().toISOString() });
      })
      .catch((err) => {
        console.error("Decision email failed", err);
      });
  } else if (parsed.data.status === "REJECTED") {
    await sendSubmissionDecisionEmail(updated, "REJECTED").catch((err) => {
      console.error("Decision email failed", err);
    });
  }

  // Certificate + the published (typeset) PDF go to every author when the
  // paper is published - not at approval, when there is no published paper
  // yet. Sent once; resends are manual via /certificates/send.
  let certificates: SendResult | undefined;
  const shouldSendCertificates = parsed.data.status === "PUBLISHED" && !updated.certificatesSentAt;
  if (shouldSendCertificates && updated.authors.some((a) => a.email?.trim())) {
    certificates = await sendCertificatesAndPaper(updated, issue).catch((err): SendResult => {
      console.error("Certificate generation/email failed", err);
      return { sent: 0, failed: updated.authors.length, skipped: 0, errors: [{ author: "*", error: String(err) }] };
    });
    if (certificates.certificatesSentAt) updated = { ...updated, certificatesSentAt: certificates.certificatesSentAt };
  }

  return NextResponse.json({ ...updated, typesetting, certificates });
}

