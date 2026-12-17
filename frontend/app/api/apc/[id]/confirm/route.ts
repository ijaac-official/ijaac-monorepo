import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { paymentVerificationSchema } from "@ijaac/shared";
import { getRazorpay } from "@/lib/pricing";
import { loadPayable, recordApcPayment } from "@/lib/apc-pay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * Browser-side confirmation after the Razorpay checkout closes. Verifies the
 * signature, then records the payment through the same path as the webhook.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const loaded = await loadPayable(params.id, body?.t);
  if (!loaded.ok) return bad(loaded.error, loaded.status);

  const payment = paymentVerificationSchema.safeParse(body);
  if (!payment.success) return bad("Missing payment details");
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = payment.data;

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) return bad("Payment gateway is not configured", 500);
  const expected = Buffer.from(createHmac("sha256", keySecret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest("hex"));
  const given = Buffer.from(razorpay_signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return bad("Payment verification failed", 402);

  const razorpay = getRazorpay();
  const [rzpPayment, rzpOrder] = await Promise.all([
    razorpay.payments.fetch(razorpay_payment_id),
    razorpay.orders.fetch(razorpay_order_id),
  ]);
  const notes = (rzpOrder.notes ?? {}) as Record<string, string>;
  if (notes.submissionId !== loaded.submission.id) return bad("This payment belongs to a different order", 409);

  const result = await recordApcPayment(
    { id: rzpPayment.id, order_id: String(rzpPayment.order_id), amount: rzpPayment.amount, currency: rzpPayment.currency, status: rzpPayment.status },
    { id: String(rzpOrder.id), amount: rzpOrder.amount, currency: rzpOrder.currency, notes: rzpOrder.notes },
    "browser"
  );
  if (!result.ok) return bad(result.error, result.status);
  return NextResponse.json({ ok: true, alreadyRecorded: !!result.alreadyRecorded });
}
