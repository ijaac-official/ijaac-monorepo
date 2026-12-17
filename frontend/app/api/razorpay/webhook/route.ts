import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getRazorpay } from "@/lib/pricing";
import { recordApcPayment } from "@/lib/apc-pay";
import { getSubmission } from "@ijaac/data-store";
import { formatApc } from "@ijaac/shared";
import { sendApcPaidEditorNotification } from "@ijaac/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Razorpay webhook (Dashboard > Settings > Webhooks), events: payment.captured
 * and order.paid. Razorpay calls this directly for every successful payment,
 * so an APC is recorded even if the author's browser closes before it can
 * confirm. Requests are accepted only with a valid X-Razorpay-Signature made
 * with RAZORPAY_WEBHOOK_SECRET. Non-APC orders (e.g. books) are ignored.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("[webhook] RAZORPAY_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: { payment?: { entity?: Record<string, unknown> }; order?: { entity?: Record<string, unknown> } };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Malformed body" }, { status: 400 });
  }
  if (event.event !== "payment.captured" && event.event !== "order.paid") {
    return NextResponse.json({ ok: true, ignored: event.event });
  }

  const p = event.payload?.payment?.entity;
  const orderId = typeof p?.order_id === "string" ? p.order_id : undefined;
  if (!p || !orderId) return NextResponse.json({ ok: true, ignored: "no order" });

  try {
    // Re-fetch both from Razorpay rather than trusting the webhook body.
    const razorpay = getRazorpay();
    const [payment, order] = await Promise.all([razorpay.payments.fetch(String(p.id)), razorpay.orders.fetch(orderId)]);
    const notes = (order.notes ?? {}) as Record<string, string>;
    if (notes.kind !== "APC") return NextResponse.json({ ok: true, ignored: "not an APC order" });

    const result = await recordApcPayment(
      { id: payment.id, order_id: String(payment.order_id), amount: payment.amount, currency: payment.currency, status: payment.status },
      { id: String(order.id), amount: order.amount, currency: order.currency, notes: order.notes },
      "webhook"
    );
    if (!result.ok) {
      // A failed check will not pass on retry either - acknowledge, but log loudly.
      console.error(`[webhook] APC payment ${payment.id} not recorded: ${result.error}`);
      const submission = notes.submissionId ? await getSubmission(notes.submissionId).catch(() => null) : null;
      if (submission) {
        await sendApcPaidEditorNotification(submission, {
          amountLabel: formatApc(Number(payment.amount), payment.currency === "USD" ? "USD" : "INR"),
          paymentId: payment.id,
          warning: `Razorpay reported a payment for this paper that could not be matched automatically (${result.error}). Verify it in the Razorpay dashboard and, if correct, use "Mark as paid offline".`,
        }).catch((err) => console.error("[webhook] warning email failed", err));
      }
      return NextResponse.json({ ok: false, error: result.error });
    }
    return NextResponse.json({ ok: true, recorded: result.recorded });
  } catch (err) {
    console.error("[webhook] processing failed", err);
    // 500 makes Razorpay retry later.
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
