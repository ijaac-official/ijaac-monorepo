import { NextRequest, NextResponse } from "next/server";
import { getJoinApplication } from "@ijaac/data-store";
import { getObjectStream } from "@ijaac/aws";
import { requireSession } from "@/lib/requireSession";

/** Streams an applicant's (private) photo to signed-in editors. */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const app = await getJoinApplication(params.id);
  if (!app?.photoKey) return NextResponse.json({ error: "No photo" }, { status: 404 });
  const object = await getObjectStream(app.photoKey);
  if (!object) return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  return new NextResponse(object.stream, {
    headers: { "Content-Type": app.photoType ?? "image/jpeg", "Cache-Control": "private, max-age=300" },
  });
}
