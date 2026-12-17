import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { discountedAmountPaise } from "@ijaac/shared";
import { getSettings, redeemCoupon, updateSubmission, validateCoupon } from "@ijaac/data-store";
import { getRazorpay } from "@/lib/pricing";
import { loadPayable } from "@/lib/apc-pay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Opens a Razorpay order for an accepted paper's APC (INR in India, USD
 * outside). The amount is computed here from settings, waiver and coupon -
 * never taken from the client. A coupon covering the whole APC settles it
 * without payment.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const body = (await req.json().catch(() => null)) as { t?: string; couponCode?: string } | null;
  const loaded = await loadPayable(params.id, body?.t);
  if (!loaded.ok) return NextResponse.json({ error: loaded.error }, { status: loaded.status });
  const { submission, info } = loaded;
  if (info.status !== "DUE") return NextResponse.json({ error: "The APC for this paper is already settled." }, { status: 409 });
  if (info.currency === "USD" && !(await getSettings()).internationalPaymentsEnabled) {
    return NextResponse.json(
      {
        error:
          "Online payment for authors outside India is not available yet. The editorial office will email you payment instructions - or write to ijaac.official@gmail.com.",
      },
      { status: 409 }
    );
  }

  let amount = info.dueMinor;
  let couponCode: string | undefined;
  let discountPercent = 0;
  const code = body?.couponCode?.trim();
  if (code) {
    const check = await validateCoupon(code, "PAPER");
    if (!check.ok) return NextResponse.json({ error: check.reason }, { status: 400 });
    couponCode = check.coupon.code;
    discountPercent = check.coupon.discountPercent;
    amount = discountedAmountPaise(info.dueMinor, discountPercent);
  }

  if (amount === 0) {
    const redemption = await redeemCoupon(code!, "PAPER");
    if (!redemption.ok) return NextResponse.json({ error: redemption.reason }, { status: 400 });
    await updateSubmission(submission.id, {
      apcStatus: "WAIVED",
      couponCode: redemption.coupon.code,
      discountPercent: redemption.coupon.discountPercent,
      apcUpdatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ free: true });
  }

  try {
    const order = await getRazorpay().orders.create({
      amount,
      currency: info.currency,
      receipt: `apc_${randomUUID().slice(0, 24)}`,
      notes: {
        kind: "APC",
        submissionId: submission.id,
        baseMinor: String(info.dueMinor),
        ...(couponCode ? { couponCode, discountPercent: String(discountPercent) } : {}),
      },
    });
    return NextResponse.json({
      free: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("[apc] Razorpay order creation failed", err);
    const usd = info.currency === "USD";
    return NextResponse.json(
      {
        error: usd
          ? "International (USD) card payments are not available right now. Please write to ijaac.official@gmail.com and the editorial office will send you a payment link."
          : "Could not start the payment. Please try again in a moment.",
      },
      { status: 502 }
    );
  }
}
