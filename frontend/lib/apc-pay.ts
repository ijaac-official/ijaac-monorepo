// Server-only helpers for the post-acceptance APC payment.
import { apcInfo, discountedAmountPaise, formatApc, type ApcInfo, type Submission } from "@ijaac/shared";
import {
  getSettings,
  getSubmission,
  isPaymentOrderUsedAnywhere,
  recordPaidRedemption,
  updateSubmission,
  verifyApcPayToken,
} from "@ijaac/data-store";
import { sendApcPaidEditorNotification, sendPaymentReceiptEmail } from "@ijaac/email";
import { generateReceiptPdf } from "@ijaac/certificate";

export type PayableResult =
  | { ok: true; submission: Submission; info: ApcInfo }
  | { ok: false; error: string; status: number };

/** Loads a submission for the APC page after checking the link token and state. */
export async function loadPayable(id: string, token: unknown): Promise<PayableResult> {
  if (!verifyApcPayToken(id, token)) return { ok: false, error: "This payment link is not valid.", status: 403 };
  const submission = await getSubmission(id);
  if (!submission) return { ok: false, error: "Submission not found.", status: 404 };
  const info = apcInfo(submission, await getSettings());
  if (submission.status !== "APPROVED" && submission.status !== "PUBLISHED") {
    return { ok: false, error: "The APC becomes payable only after the paper is accepted.", status: 409 };
  }
  return { ok: true, submission, info };
}

// ---------------------------------------------------------------------------
// Recording a payment - shared by the browser confirmation and the Razorpay
// webhook, so a payment is recorded even if the author's browser closes.
// ---------------------------------------------------------------------------

interface RzpPaymentLike {
  id: string;
  order_id: string;
  amount: number | string;
  currency: string;
  status: string;
}
interface RzpOrderLike {
  id: string;
  amount: number | string;
  currency: string;
  notes?: Record<string, string> | unknown;
}

export type RecordResult =
  | { ok: true; recorded: boolean; alreadyRecorded?: boolean }
  | { ok: false; error: string; status: number };

/**
 * Records a verified APC payment exactly once. Every check is repeated here
 * (order tied to this submission, captured status, amount and currency equal
 * to the server-computed APC, order not used elsewhere). Safe to call twice
 * for the same payment - the second call reports `alreadyRecorded`.
 */
export async function recordApcPayment(payment: RzpPaymentLike, order: RzpOrderLike, source: "browser" | "webhook"): Promise<RecordResult> {
  const notes = (order.notes ?? {}) as Record<string, string>;
  if (notes.kind !== "APC" || !notes.submissionId) return { ok: false, error: "Not an APC order", status: 400 };
  if (payment.order_id !== order.id || !["authorized", "captured"].includes(payment.status)) {
    return { ok: false, error: "Payment could not be confirmed", status: 402 };
  }

  const submission = await getSubmission(notes.submissionId);
  if (!submission) return { ok: false, error: "Submission not found", status: 404 };
  if (submission.payment?.orderId === order.id) return { ok: true, recorded: false, alreadyRecorded: true };

  const info = apcInfo(submission, await getSettings());
  const paid = Number(payment.amount);
  const orderAmount = Number(order.amount);
  const discountPercent = notes.discountPercent ? Number(notes.discountPercent) : 0;
  const amountLabel = formatApc(paid, payment.currency === "USD" ? "USD" : "INR");

  if (info.status !== "DUE") {
    // Money arrived for a paper that was already paid / waived / marked paid offline.
    await sendApcPaidEditorNotification(submission, {
      amountLabel,
      paymentId: payment.id,
      warning: `A payment was received for this paper after its APC was already ${info.status === "PAID" ? "paid" : "waived"}. Check whether a refund is due.`,
    }).catch((err) => console.error("[apc] editor warning email failed", err));
    return { ok: true, recorded: false, alreadyRecorded: true };
  }

  if (paid !== orderAmount || payment.currency !== info.currency || order.currency !== info.currency) {
    return { ok: false, error: "Payment amount does not match the order", status: 402 };
  }
  if (Number(notes.baseMinor) !== info.dueMinor || discountedAmountPaise(info.dueMinor, discountPercent) !== orderAmount) {
    return { ok: false, error: "Payment amount does not match the APC", status: 402 };
  }
  if (await isPaymentOrderUsedAnywhere(order.id)) return { ok: false, error: "This payment has already been used", status: 409 };

  const paidAt = new Date().toISOString();
  const receiptNumber = `IJAAC-APC-${paidAt.slice(0, 10).replace(/-/g, "")}-${submission.id.slice(0, 6).toUpperCase()}`;
  let transitioned = false;
  const updated = await updateSubmission(submission.id, (current) => {
    // Re-checked inside the write: if the other path recorded it first, change nothing.
    if (current.apcStatus === "PAID" || current.payment?.orderId === order.id) return {};
    transitioned = true;
    return {
      payment: {
        orderId: order.id,
        paymentId: payment.id,
        amountInPaise: paid,
        baseAmountInPaise: info.baseMinor,
        currency: info.currency,
        paidAt,
        receiptNumber,
      },
      apcStatus: "PAID",
      apcUpdatedAt: paidAt,
      ...(notes.couponCode ? { couponCode: notes.couponCode, discountPercent } : {}),
    };
  });
  if (!transitioned) return { ok: true, recorded: false, alreadyRecorded: true };
  console.log(`[apc] payment ${payment.id} recorded for ${submission.id} via ${source}`);

  if (notes.couponCode) await recordPaidRedemption(notes.couponCode).catch(() => undefined);

  const emails = await Promise.allSettled([
    (async () => {
      const corresponding = updated.authors.find((a) => a.isCorresponding) ?? updated.authors[0];
      const pdf = await generateReceiptPdf({
        receiptNumber,
        paidAt: new Date(paidAt),
        payerName: corresponding?.name ?? updated.correspondingEmail,
        payerEmail: updated.correspondingEmail,
        submissionId: updated.id,
        paperTitle: updated.title,
        baseAmountPaise: info.dueMinor,
        discountPercent: discountPercent || undefined,
        couponCode: notes.couponCode,
        amountPaidPaise: paid,
        razorpayPaymentId: payment.id,
        razorpayOrderId: order.id,
        itemLabel: "Article Processing Charge (APC)",
        titleLabel: "Accepted article",
        currency: info.currency,
      });
      await sendPaymentReceiptEmail({
        to: updated.correspondingEmail,
        paperTitle: updated.title,
        amountLabel,
        receiptNumber,
        receiptPdf: pdf,
      });
    })(),
    sendApcPaidEditorNotification(updated, { amountLabel, paymentId: payment.id, receiptNumber }),
  ]);
  emails.forEach((e, i) => {
    if (e.status === "rejected") console.error(`[apc] ${i === 0 ? "receipt" : "editor notification"} email failed`, e.reason);
  });

  return { ok: true, recorded: true };
}
