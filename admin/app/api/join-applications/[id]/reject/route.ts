import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { decideJoinApplication, getJoinApplication } from "@ijaac/data-store";
import { sendJoinApplicationDeclinedEmail } from "@ijaac/email";
import { requireSession } from "@/lib/requireSession";

const schema = z.object({
  note: z.string().trim().max(1000).optional(),
  /** Also email the applicant (the note is included in the email when given). */
  notify: z.boolean().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const app = await getJoinApplication(params.id);
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  if (app.status === "APPROVED") {
    return NextResponse.json({ error: "Approved applications cannot be declined - remove the profile instead" }, { status: 409 });
  }

  const updated = await decideJoinApplication(app.id, {
    status: "REJECTED",
    decidedBy: session.user?.email ?? undefined,
    decisionNote: parsed.data.note || undefined,
  });
  let emailSent = false;
  if (parsed.data.notify) {
    await sendJoinApplicationDeclinedEmail(updated, parsed.data.note || undefined)
      .then(() => (emailSent = true))
      .catch((err) => console.error("[join] decline email failed", err));
  }
  return NextResponse.json({ application: updated, emailSent });
}
