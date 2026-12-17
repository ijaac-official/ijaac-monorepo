import type { Submission } from "@ijaac/shared";
import { getFromAddress, getTransporter } from "./transporter";
import {
  submissionDecisionTemplate,
  submissionEditorNotificationTemplate,
  submissionReceivedTemplate,
  type ApcEmailInfo,
} from "./templates/submission";
export type { ApcEmailInfo } from "./templates/submission";
import { certificateEmailTemplate } from "./templates/certificate";
import { receiptEmailTemplate } from "./templates/receipt";
import { emailLayout } from "./templates/layout";
import { loginOtpTemplate } from "./templates/login-otp";

export async function sendLoginOtpEmail(to: string, code: string, ttlMinutes: number): Promise<void> {
  const { subject, html } = loginOtpTemplate(code, ttlMinutes);
  await getTransporter().sendMail({ from: getFromAddress(), to, subject, html });
}

/** Sends (or re-sends) only the APC payment request for an accepted paper. */
export async function sendApcPaymentRequestEmail(
  submission: Submission,
  apc: { amountLabel: string; payUrl: string; waiverPercent?: number }
): Promise<void> {
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  await getTransporter().sendMail({
    from: getFromAddress(),
    to: submission.correspondingEmail,
    replyTo: process.env.EDITOR_NOTIFICATION_EMAIL || process.env.GMAIL_USER || undefined,
    subject: `Article Processing Charge for your accepted article: "${submission.title}"`,
    html: emailLayout(
      "Article Processing Charge",
      `<p>Dear Author,</p>
       <p>Your article has been accepted for publication in the International Journal of Applied AI &amp; Computing (IJAAC):</p>
       <p style="font-weight:bold;">${esc(submission.title)}</p>
       <p>To publish it, please pay the Article Processing Charge (APC) of <b>${esc(apc.amountLabel)}</b>${
         apc.waiverPercent ? ` (after a ${apc.waiverPercent}% waiver)` : ""
       } using your secure payment link:</p>
       <p><a href="${apc.payUrl}" style="background:#7a1f2b;color:#ffffff;padding:11px 22px;text-decoration:none;display:inline-block;font-weight:bold;">Pay the APC securely</a></p>
       <p style="font-size:12px;color:#666;">If the button does not work, copy this address into your browser:<br/>${esc(apc.payUrl)}</p>
       <p>Regards,<br/>Editorial Office, IJAAC</p>`
    ),
  });
}

/**
 * Tells the editorial office (EDITOR_NOTIFICATION_EMAIL) that an accepted
 * paper's APC has been paid, so it can be published. `warning` flags payments
 * that need attention (for example one made after the APC was already settled).
 */
export async function sendApcPaidEditorNotification(
  submission: Submission,
  info: { amountLabel: string; paymentId: string; receiptNumber?: string; warning?: string }
): Promise<void> {
  const to = process.env.EDITOR_NOTIFICATION_EMAIL;
  if (!to) return;
  const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const admin = (process.env.ADMIN_URL ?? "https://admin.ijaac.in").replace(/\/$/, "");
  await getTransporter().sendMail({
    from: getFromAddress(),
    to,
    subject: info.warning
      ? `Check needed: APC payment for "${submission.title}"`
      : `APC received - ready to publish: "${submission.title}"`,
    html: emailLayout(
      info.warning ? "APC Payment - Check Needed" : "APC Received - Ready to Publish",
      `${info.warning ? `<p style="background:#fff4e5;border-left:3px solid #e65100;padding:10px 14px;"><b>${esc(info.warning)}</b></p>` : ""}
       <p>The Article Processing Charge has been paid for:</p>
       <p style="font-weight:bold;">${esc(submission.title)}</p>
       <table cellpadding="0" cellspacing="0" style="font-size:14px;">
         <tr><td style="padding:3px 12px 3px 0;color:#8a8f98;">Amount</td><td>${esc(info.amountLabel)}</td></tr>
         <tr><td style="padding:3px 12px 3px 0;color:#8a8f98;">Razorpay payment</td><td>${esc(info.paymentId)}</td></tr>
         ${info.receiptNumber ? `<tr><td style="padding:3px 12px 3px 0;color:#8a8f98;">Receipt</td><td>${esc(info.receiptNumber)}</td></tr>` : ""}
         <tr><td style="padding:3px 12px 3px 0;color:#8a8f98;">Corresponding author</td><td>${esc(submission.correspondingEmail)}</td></tr>
       </table>
       <p>${info.warning ? "Please review this paper in the admin panel." : "The paper can now be published from the admin panel."}</p>
       <p><a href="${admin}/submissions/${submission.id}" style="background:#7a1f2b;color:#ffffff;padding:11px 22px;text-decoration:none;display:inline-block;font-weight:bold;">Open the paper in the admin</a></p>`
    ),
  });
}

export async function sendPaymentReceiptEmail(input: {
  to: string;
  paperTitle: string;
  amountLabel: string;
  receiptNumber: string;
  receiptPdf: Uint8Array;
}): Promise<void> {
  const { subject, html } = receiptEmailTemplate(input.paperTitle, input.amountLabel, input.receiptNumber);
  await getTransporter().sendMail({
    from: getFromAddress(),
    to: input.to,
    subject,
    html,
    attachments: [
      {
        filename: `receipt-${input.receiptNumber}.pdf`,
        content: Buffer.from(input.receiptPdf),
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendSubmissionReceivedEmail(submission: Submission): Promise<void> {
  const { subject, html } = submissionReceivedTemplate(submission);
  await getTransporter().sendMail({
    from: getFromAddress(),
    to: submission.correspondingEmail,
    subject,
    html,
  });
}

export async function sendSubmissionEditorNotification(submission: Submission): Promise<void> {
  const adminUrl = process.env.ADMIN_URL ?? "http://localhost:3001";
  const editorEmail = process.env.EDITOR_NOTIFICATION_EMAIL;
  if (!editorEmail) return; // optional

  const { subject, html } = submissionEditorNotificationTemplate(
    submission,
    `${adminUrl}/submissions/${submission.id}`
  );
  await getTransporter().sendMail({
    from: getFromAddress(),
    to: editorEmail,
    subject,
    html,
  });
}

export async function sendSubmissionDecisionEmail(
  submission: Submission,
  status: "APPROVED" | "REJECTED",
  apc?: ApcEmailInfo
): Promise<void> {
  const { subject, html } = submissionDecisionTemplate(submission, status, apc);
  await getTransporter().sendMail({
    from: getFromAddress(),
    to: submission.correspondingEmail,
    subject,
    html,
  });
}

export interface CertificateAttachment {
  authorEmail: string;
  authorName: string;
  certificatePdf: Uint8Array;
  /** Defaults to "certificate-of-publication.pdf" */
  certificateFileName?: string;
  /** The paper: typeset published PDF if available, else the original manuscript. */
  manuscript: { buffer: Buffer; fileName: string; contentType?: string };
  credentialUrl?: string;
  credentialLive?: boolean;
  paperKind?: "published" | "manuscript";
  issueLabel?: string;
}

export async function sendCertificateEmail(
  paperTitle: string,
  attachment: CertificateAttachment
): Promise<void> {
  const { subject, html, text } = certificateEmailTemplate(attachment.authorName, paperTitle, {
    credentialUrl: attachment.credentialUrl,
    credentialLive: attachment.credentialLive,
    paperKind: attachment.paperKind,
    issueLabel: attachment.issueLabel,
  });
  await getTransporter().sendMail({
    from: getFromAddress(),
    to: attachment.authorEmail,
    replyTo: process.env.EDITOR_NOTIFICATION_EMAIL || process.env.GMAIL_USER || undefined,
    subject,
    html,
    text,
    attachments: [
      {
        filename: attachment.certificateFileName ?? "certificate-of-publication.pdf",
        content: Buffer.from(attachment.certificatePdf),
        contentType: "application/pdf",
      },
      {
        filename: attachment.manuscript.fileName,
        content: attachment.manuscript.buffer,
        ...(attachment.manuscript.contentType ? { contentType: attachment.manuscript.contentType } : {}),
      },
    ],
  });
}
