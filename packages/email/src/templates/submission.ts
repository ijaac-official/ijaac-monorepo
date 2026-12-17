import type { Submission } from "@ijaac/shared";
import { emailLayout } from "./layout";

export function submissionReceivedTemplate(submission: Submission): { subject: string; html: string } {
  return {
    subject: `Manuscript received: "${submission.title}"`,
    html: emailLayout(
      "Manuscript Received",
      `<p>Dear Author,</p>
       <p>Thank you for submitting your manuscript titled:</p>
       <p style="font-weight:bold;">${escapeHtml(submission.title)}</p>
       <p>Your submission has been received and is now <b>pending initial screening</b>. You will receive a
       further email once the editorial team has made a decision.</p>
       <p>Submission ID: <code>${submission.id}</code></p>
       <p>Regards,<br/>Editorial Office</p>`
    ),
  };
}

export function submissionEditorNotificationTemplate(
  submission: Submission,
  adminReviewUrl: string
): { subject: string; html: string } {
  return {
    subject: `New submission for review: "${submission.title}"`,
    html: emailLayout(
      "New Manuscript Submitted",
      `<p>A new manuscript has been submitted and is awaiting review:</p>
       <p style="font-weight:bold;">${escapeHtml(submission.title)}</p>
       <p>Corresponding author: ${escapeHtml(submission.correspondingEmail)}</p>
       <p><a href="${adminReviewUrl}" style="background:#0d2b4e;color:#fff;padding:10px 20px;border-radius:4px;text-decoration:none;display:inline-block;">Review in Admin Dashboard</a></p>`
    ),
  };
}

export interface ApcEmailInfo {
  /** "DUE" shows the amount and the payment button; "WAIVED"/"PAID" say no payment is needed. */
  status: "DUE" | "PAID" | "WAIVED";
  amountLabel?: string;
  payUrl?: string;
  waiverPercent?: number;
  /** Online payment unavailable (international on hold): the office sends instructions. */
  manual?: boolean;
}

function apcBlock(apc?: ApcEmailInfo): string {
  if (!apc) return "";
  if (apc.status !== "DUE") {
    return `<div style="background:#f7f5f2;border-left:3px solid #d4a017;padding:12px 16px;margin:14px 0;">
      <b>Article Processing Charge (APC):</b> ${apc.status === "WAIVED" ? "waived" : "already paid"} - no payment is needed.
      Your article will now proceed to publication.</div>`;
  }
  if (apc.manual) {
    return `<div style="background:#f7f5f2;border-left:3px solid #d4a017;padding:12px 16px;margin:14px 0;">
      <b>Next step: Article Processing Charge (APC)</b><br/>
      To publish your article, an APC of <b>${escapeHtml(apc.amountLabel ?? "")}</b>${
        apc.waiverPercent ? ` (after a ${apc.waiverPercent}% waiver)` : ""
      } is payable. The editorial office will email you payment instructions shortly. Your article is scheduled for
      publication once the payment is received.
    </div>`;
  }
  return `<div style="background:#f7f5f2;border-left:3px solid #d4a017;padding:12px 16px;margin:14px 0;">
      <b>Next step: Article Processing Charge (APC)</b><br/>
      To publish your article, please pay the APC of <b>${escapeHtml(apc.amountLabel ?? "")}</b>${
        apc.waiverPercent ? ` (after a ${apc.waiverPercent}% waiver)` : ""
      } using the secure link below. Your article is scheduled for publication once the payment is received.
    </div>
    <p><a href="${apc.payUrl}" style="background:#7a1f2b;color:#ffffff;padding:11px 22px;text-decoration:none;display:inline-block;font-weight:bold;">Pay the APC securely</a></p>
    <p style="font-size:12px;color:#666;">This link is personal to your article. Payments are processed by Razorpay; a receipt is emailed
    after payment. If the button does not work, copy this address into your browser:<br/>${escapeHtml(apc.payUrl ?? "")}</p>`;
}

export function submissionDecisionTemplate(
  submission: Submission,
  status: "APPROVED" | "REJECTED",
  apc?: ApcEmailInfo
): { subject: string; html: string } {
  const isApproved = status === "APPROVED";
  return {
    subject: isApproved
      ? `Your manuscript has been accepted: "${submission.title}"`
      : `Decision on your manuscript: "${submission.title}"`,
    html: emailLayout(
      isApproved ? "Manuscript Accepted" : "Manuscript Decision",
      `<p>Dear Author,</p>
       <p>Regarding your manuscript:</p>
       <p style="font-weight:bold;">${escapeHtml(submission.title)}</p>
       ${
         isApproved
           ? `<p>We are pleased to inform you that, following peer review, your manuscript has been
              <b>accepted for publication</b> in the International Journal of Applied AI &amp; Computing (IJAAC).</p>
              ${apcBlock(apc)}`
           : `<p>After careful review, we regret to inform you that your manuscript has <b>not been accepted</b>
              for publication at this time.</p>`
       }
       ${
         submission.reviewComment
           ? `<p><b>Reviewer / Editor comments:</b></p><p style="background:#f4f5f7;padding:12px;border-radius:4px;">${escapeHtml(
               submission.reviewComment
             )}</p>`
           : ""
       }
       <p>Regards,<br/>Editorial Office</p>`
    ),
  };
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
