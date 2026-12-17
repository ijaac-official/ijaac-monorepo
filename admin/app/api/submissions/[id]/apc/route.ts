import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apcInfo, formatApc } from "@ijaac/shared";
import { apcPayUrl, getSettings, getSubmission, updateSubmission } from "@ijaac/data-store";
import { sendApcPaymentRequestEmail } from "@ijaac/email";
import { requireSession } from "@/lib/requireSession";

export const runtime = "nodejs";

const schema = z.discriminatedUnion("action", [
  /** Grant (50 / 100) or remove (0) an APC waiver. */
  z.object({ action: z.literal("waive"), percent: z.union([z.literal(0), z.literal(50), z.literal(100)]) }),
  /** Record a payment made outside the website (bank transfer, payment link...). */
  z.object({ action: z.literal("mark-paid"), note: z.string().trim().min(3, "Add a short note (e.g. bank reference)").max(300) }),
  /** Email the payment link to the corresponding author (again). */
  z.object({ action: z.literal("send-link") }),
  /** Correct the author's region (India / outside India), which sets the currency. */
  z.object({ action: z.literal("region"), region: z.enum(["INDIA", "INTERNATIONAL"]) }),
]);

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });

  const s = await getSubmission(params.id);
  if (!s) return NextResponse.json({ error: "Submission not found" }, { status: 404 });
  const settings = await getSettings();
  const now = new Date().toISOString();
  const by = session.user?.email ?? undefined;
  const current = apcInfo(s, settings);

  switch (parsed.data.action) {
    case "waive": {
      if (current.status === "PAID") return NextResponse.json({ error: "The APC is already paid" }, { status: 409 });
      const percent = parsed.data.percent;
      const updated = await updateSubmission(s.id, {
        apcWaiverPercent: percent,
        apcStatus: percent >= 100 ? "WAIVED" : "DUE",
        apcUpdatedAt: now,
      });
      return NextResponse.json({ ok: true, apc: apcInfo(updated, settings) });
    }
    case "mark-paid": {
      if (current.status === "PAID") return NextResponse.json({ error: "The APC is already paid" }, { status: 409 });
      const updated = await updateSubmission(s.id, {
        apcStatus: "PAID",
        apcOfflinePayment: { note: parsed.data.note, recordedBy: by, recordedAt: now },
        apcUpdatedAt: now,
      });
      return NextResponse.json({ ok: true, apc: apcInfo(updated, settings) });
    }
    case "region": {
      if (current.status === "PAID") return NextResponse.json({ error: "The APC is already paid" }, { status: 409 });
      const updated = await updateSubmission(s.id, { apcRegion: parsed.data.region, apcUpdatedAt: now });
      return NextResponse.json({ ok: true, apc: apcInfo(updated, settings) });
    }
    case "send-link": {
      if (s.status !== "APPROVED" && s.status !== "PUBLISHED") {
        return NextResponse.json({ error: "The payment link can be sent only after the paper is accepted" }, { status: 409 });
      }
      if (current.status !== "DUE") return NextResponse.json({ error: "No APC is due for this paper" }, { status: 409 });
      if (current.currency === "USD" && !settings.internationalPaymentsEnabled) {
        return NextResponse.json(
          {
            error:
              "International online payments are on hold (Fees & Charges). Send the author payment instructions by email, then record the payment with Mark as paid offline.",
          },
          { status: 409 }
        );
      }
      try {
        await sendApcPaymentRequestEmail(s, {
          amountLabel: formatApc(current.dueMinor, current.currency),
          payUrl: apcPayUrl(s.id),
          waiverPercent: current.waiverPercent || undefined,
        });
      } catch (err) {
        console.error("APC link email failed", err);
        return NextResponse.json({ error: "The email could not be sent" }, { status: 502 });
      }
      await updateSubmission(s.id, { apcLinkSentAt: now });
      return NextResponse.json({ ok: true, payUrl: apcPayUrl(s.id) });
    }
  }
}
