import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { joinApplicationSchema } from "@ijaac/shared";
import { createJoinApplication } from "@ijaac/data-store";
import { putObjectBuffer } from "@ijaac/aws";
import { sendJoinApplicationEditorNotification, sendJoinApplicationReceivedEmail } from "@ijaac/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_PREFIX = "join-applications/photos/";

// Basic per-IP rate limit (per server instance) - blunts casual spam.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? req.ip ?? "unknown";
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, t] of hits) if (!t.some((x) => now - x < WINDOW_MS)) hits.delete(k);
  return false;
}

/** Real image type from the first bytes (never trust the browser's type). */
function imageType(b: Buffer): { ext: string; mime: string } | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return { ext: "png", mime: "image/png" };
  if (b.length >= 12 && b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP")
    return { ext: "webp", mime: "image/webp" };
  return null;
}

const fail = (error: string, status = 400, fieldErrors?: unknown) =>
  NextResponse.json({ error, ...(fieldErrors ? { fieldErrors } : {}) }, { status });

/** multipart/form-data: payload (JSON string), photo (optional JPG/PNG/WEBP, max 2 MB), website (honeypot) */
export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  if (!form) return fail("Invalid form data");

  // Honeypot: real users never see or fill it. Pretend success.
  const honeypot = form.get("website");
  if (typeof honeypot === "string" && honeypot.trim() !== "") return NextResponse.json({ ok: true }, { status: 201 });

  if (rateLimited(clientIp(req))) return fail("Too many applications from this network. Please try again later.", 429);

  const raw = form.get("payload");
  if (typeof raw !== "string") return fail("Missing form data");
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return fail("Malformed form data");
  }
  const parsed = joinApplicationSchema.safeParse(json);
  if (!parsed.success) return fail("Please correct the highlighted fields", 400, parsed.error.flatten().fieldErrors);

  let photoKey: string | undefined;
  let photoType: string | undefined;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    if (photo.size > MAX_PHOTO_BYTES) return fail("The photo must be 2 MB or smaller");
    const buf = Buffer.from(await photo.arrayBuffer());
    const kind = imageType(buf);
    if (!kind) return fail("The photo must be a JPG, PNG or WEBP image");
    photoKey = `${PHOTO_PREFIX}${randomUUID()}.${kind.ext}`;
    photoType = kind.mime;
    try {
      await putObjectBuffer(photoKey, buf, kind.mime);
    } catch (err) {
      console.error("[join] photo upload failed", err);
      return fail("Could not upload the photo, please try again", 502);
    }
  }

  const { consent: _consent, ...fields } = parsed.data;
  const clean = Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, typeof v === "string" ? v.trim() || undefined : v])
  ) as typeof fields;

  let result: Awaited<ReturnType<typeof createJoinApplication>>;
  try {
    result = await createJoinApplication({ ...clean, photoKey, photoType });
  } catch (err) {
    console.error("[join] failed to save application", err);
    return fail("Could not save your application. Please try again.", 500);
  }
  if (!result.ok) return fail(result.reason, 409);

  const outcomes = await Promise.allSettled([
    sendJoinApplicationReceivedEmail(result.application),
    sendJoinApplicationEditorNotification(result.application),
  ]);
  outcomes.forEach((o, i) => {
    if (o.status === "rejected") console.error(`[join] ${i === 0 ? "acknowledgement" : "editor notification"} email failed`, o.reason);
  });

  return NextResponse.json({ ok: true, id: result.application.id }, { status: 201 });
}
