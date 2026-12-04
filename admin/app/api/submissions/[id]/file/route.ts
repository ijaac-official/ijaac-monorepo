import { NextRequest, NextResponse } from "next/server";
import { getSubmission } from "@ijaac/data-store";
import { getObjectStream } from "@ijaac/aws";
import { requireSession } from "@/lib/requireSession";

export const runtime = "nodejs";

/**
 * Streams a submission's file through the admin's own domain so the S3
 * bucket URL never appears. `?version=published` serves the typeset PDF.
 * PDFs open inline in the browser; DOC/DOCX download.
 */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const submission = await getSubmission(params.id);
  if (!submission) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const version = req.nextUrl.searchParams.get("version");
  const key =
    version === "published" && submission.publishedFileKey
      ? submission.publishedFileKey
      : version === "final" && submission.finalPdfKey
        ? submission.finalPdfKey
        : submission.fileKey;
  // Both the typeset file and the editor's final PDF are always PDFs.
  const isTypeset = key === submission.publishedFileKey || key === submission.finalPdfKey;

  // Stream from S3 (no full in-memory buffer; avoids response-size limits for large manuscripts)
  const object = await getObjectStream(key);
  if (!object) return NextResponse.json({ error: "File not found" }, { status: 404 });

  const contentType = isTypeset ? "application/pdf" : submission.fileType;
  const fileName =
    key === submission.finalPdfKey
      ? submission.finalPdfName ?? `${submission.id}-final.pdf`
      : isTypeset
        ? `${submission.articleNumber ?? submission.id}.pdf`
        : submission.fileName;
  const disposition = contentType === "application/pdf" ? "inline" : "attachment";

  return new NextResponse(object.stream, {
    status: 200,
    headers: {
      ...(object.contentLength != null ? { "Content-Length": String(object.contentLength) } : {}),
      "Content-Type": contentType,
      "Content-Disposition": `${disposition}; filename="${fileName.replace(/[^\x20-\x7e]|"/g, "_")}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "private, no-store",
    },
  });
}
