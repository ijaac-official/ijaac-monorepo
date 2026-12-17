import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { decideJoinApplication, getJoinApplication } from "@ijaac/data-store";
import { sendBoardWelcomeEmail, sendReviewerApprovedEmail } from "@ijaac/email";
import { requireSession } from "@/lib/requireSession";
import { createBoardMemberFromApplication, createReviewerFromApplication } from "@/lib/join";

export const runtime = "nodejs";
export const maxDuration = 60;

const schema = z.object({
  role: z.enum(["EDITOR_IN_CHIEF", "ASSOCIATE_EDITOR", "MEMBER", "ADVISORY_BOARD"]).optional(),
  sendEmail: z.boolean().optional(),
});

/**
 * Approves an application: publishes the profile (board member or reviewer)
 * and sends the welcome email. Only now does the person appear on the website.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });

  const app = await getJoinApplication(params.id);
  if (!app) return NextResponse.json({ error: "Application not found" }, { status: 404 });
  if (app.status === "APPROVED") return NextResponse.json({ error: "This application is already approved" }, { status: 409 });

  const decidedBy = session.user?.email ?? undefined;
  const sendEmail = parsed.data.sendEmail !== false;
  let emailSent = false;
  let emailError: string | undefined;

  if (app.applyAs === "BOARD") {
    const role = parsed.data.role ?? "MEMBER";
    const member = await createBoardMemberFromApplication(app, role);
    const updated = await decideJoinApplication(app.id, {
      status: "APPROVED",
      decidedBy,
      approvedRole: role,
      editorialBoardMemberId: member.id,
    });
    if (sendEmail) {
      await sendBoardWelcomeEmail(member, role)
        .then(() => (emailSent = true))
        .catch((err) => {
          emailError = (err as Error)?.message ?? String(err);
          console.error("[join] welcome email failed", err);
        });
    }
    return NextResponse.json({ application: updated, memberId: member.id, emailSent, emailError });
  }

  const reviewer = await createReviewerFromApplication(app);
  const updated = await decideJoinApplication(app.id, { status: "APPROVED", decidedBy, reviewerId: reviewer.id });
  if (sendEmail) {
    await sendReviewerApprovedEmail(reviewer)
      .then(() => (emailSent = true))
      .catch((err) => {
        emailError = (err as Error)?.message ?? String(err);
        console.error("[join] reviewer approval email failed", err);
      });
  }
  return NextResponse.json({ application: updated, reviewerId: reviewer.id, emailSent, emailError });
}
