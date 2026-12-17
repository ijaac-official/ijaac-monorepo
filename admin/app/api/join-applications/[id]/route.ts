import { NextRequest, NextResponse } from "next/server";
import { joinApplicationUpdateSchema } from "@ijaac/shared";
import { getJoinApplication, updateJoinApplication } from "@ijaac/data-store";
import { requireSession } from "@/lib/requireSession";

/** Admin edit of a received application. Approved records are edited on the board / reviewer pages instead. */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const app = await getJoinApplication(params.id);
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  if (app.status === "APPROVED") {
    return NextResponse.json(
      { error: "This application is approved - edit the published profile on the Editorial Board or Reviewers page" },
      { status: 409 }
    );
  }

  const parsed = joinApplicationUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please correct the highlighted fields", fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const patch = Object.fromEntries(
    Object.entries(parsed.data).map(([k, v]) => [k, typeof v === "string" ? v.trim() || undefined : v])
  );
  const updated = await updateJoinApplication(app.id, patch);
  return NextResponse.json(updated);
}
