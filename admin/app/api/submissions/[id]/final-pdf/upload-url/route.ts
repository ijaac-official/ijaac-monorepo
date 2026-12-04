import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSubmission } from "@ijaac/data-store";
import { S3_PREFIXES, presignPutUrl } from "@ijaac/aws";
import { requireSession } from "@/lib/requireSession";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FINAL_PDF_BYTES = 40 * 1024 * 1024;

const schema = z.object({
  fileName: z.string().trim().min(1).max(255),
  fileSize: z.number().int().positive().max(MAX_FINAL_PDF_BYTES, "The PDF must be 40 MB or smaller"),
});

/** Signed S3 PUT URL for the editor's final (camera-ready) PDF - uploaded straight from the browser. */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
  }
  if (!/\.pdf$/i.test(parsed.data.fileName)) {
    return NextResponse.json({ error: "Choose a PDF file" }, { status: 400 });
  }
  const submission = await getSubmission(params.id);
  if (!submission) return NextResponse.json({ error: "Submission not found" }, { status: 404 });

  const key = `${S3_PREFIXES.manuscripts}final/${submission.id}/${randomUUID()}.pdf`;
  const uploadUrl = await presignPutUrl(key, "application/pdf");
  return NextResponse.json({ uploadUrl, key });
}
