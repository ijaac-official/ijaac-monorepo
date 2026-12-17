import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { publicSubmissionSchema } from "@ijaac/shared";
import { S3_PREFIXES, putObjectBuffer } from "@ijaac/aws";
import { createSubmission } from "@ijaac/data-store";
import { sendSubmissionEditorNotification, sendSubmissionReceivedEmail } from "@ijaac/email";
import { displayName, promoteUpload, verifyUpload } from "@/lib/uploads";
import {
  MANUSCRIPT_MIME,
  checkManuscriptBytes,
  checkManuscriptMeta,
  firstIssueMessage,
  kindFromName,
  normalizeSubmissionInput,
} from "@/app/submit-paper/manuscript-checks";

export const runtime = "nodejs";

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-150);
}

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * Manuscript submission. No payment is taken here: the Article Processing
 * Charge (APC) is charged only after acceptance, through a secure link in the
 * acceptance email (see /pay/apc/[id]).
 */
export async function POST(req: NextRequest) {
  const formData = await req.formData().catch(() => null);
  if (!formData) return fail("Invalid form data");

  const payloadRaw = formData.get("payload");
  const file = formData.get("file");
  // Preferred path: the browser already PUT the file to S3 via /api/uploads/upload-url.
  const fileKeyRaw = formData.get("fileKey");
  const fileTokenRaw = formData.get("fileToken");
  const fileNameRaw = formData.get("fileName");
  const direct = typeof fileKeyRaw === "string" && fileKeyRaw.length > 0;

  if (typeof payloadRaw !== "string" || (!direct && !(file instanceof File))) return fail("Missing form fields");

  let payloadJson: unknown;
  try {
    payloadJson = JSON.parse(payloadRaw);
  } catch {
    return fail("Malformed payload");
  }
  const raw = (payloadJson && typeof payloadJson === "object" ? payloadJson : {}) as Record<string, unknown>;
  const parsed = publicSubmissionSchema.safeParse({
    ...(normalizeSubmissionInput(payloadJson) as Record<string, unknown>),
    apcRegion: raw.apcRegion,
    apcWaiverRequested: raw.apcWaiverRequested,
    apcWaiverCountry: raw.apcWaiverCountry,
    apcWaiverReason: raw.apcWaiverReason,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssueMessage(parsed.error), issues: parsed.error.issues }, { status: 400 });
  }

  // File checks: non-empty, allowed extension/MIME, size limit, and magic bytes
  // matching the extension. Direct uploads must carry our HMAC token.
  let buffer: Buffer | null = null;
  let pendingKey: string | null = null;
  let originalName: string;
  let fileSize: number;
  if (direct) {
    let verified;
    try {
      verified = await verifyUpload("paper-manuscript", fileKeyRaw, fileTokenRaw);
    } catch (err) {
      console.error("Upload verification failed", err);
      return fail("Could not verify the uploaded file, please try again", 502);
    }
    if (!verified.ok) return fail(verified.error);
    pendingKey = verified.key;
    originalName = displayName(fileNameRaw, verified.key);
    fileSize = verified.size;
  } else {
    const f = file as File;
    const metaError = checkManuscriptMeta(f);
    if (metaError) return fail(metaError);
    buffer = Buffer.from(await f.arrayBuffer());
    if (buffer.length === 0) return fail("The selected file is empty.");
    const bytesError = checkManuscriptBytes(f.name, new Uint8Array(buffer.subarray(0, 1024)));
    if (bytesError) return fail(bytesError);
    originalName = f.name;
    fileSize = buffer.length;
  }
  const fileKind = kindFromName(originalName)!;
  const fileType = MANUSCRIPT_MIME[fileKind];

  const fileKey = `${S3_PREFIXES.manuscripts}${randomUUID()}/${sanitizeFileName(originalName)}`;
  try {
    if (pendingKey) await promoteUpload(pendingKey, fileKey);
    else await putObjectBuffer(fileKey, buffer!, fileType);
  } catch (err) {
    console.error("S3 upload failed", err);
    return fail("File upload failed, please try again", 502);
  }

  const { apcRegion, apcWaiverRequested, apcWaiverCountry, apcWaiverReason, ...fields } = parsed.data;
  const now = new Date().toISOString();
  const submission = await createSubmission({
    ...fields,
    id: randomUUID(),
    fileKey,
    fileName: originalName,
    fileType,
    fileSize,
    apcRegion,
    apcStatus: "DUE",
    apcUpdatedAt: now,
    ...(apcWaiverRequested && apcWaiverCountry && apcWaiverReason
      ? { apcWaiverRequest: { country: apcWaiverCountry, reason: apcWaiverReason, requestedAt: now } }
      : {}),
  });

  // Best-effort notifications - the manuscript is already safely stored.
  const results = await Promise.allSettled([
    sendSubmissionReceivedEmail(submission),
    sendSubmissionEditorNotification(submission),
  ]);
  results.forEach((r) => {
    if (r.status === "rejected") console.error("Submission email failed", r.reason);
  });

  return NextResponse.json({ id: submission.id }, { status: 201 });
}
