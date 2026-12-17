import { emailLayout } from "./layout";

export function receiptEmailTemplate(
  paperTitle: string,
  amountLabel: string,
  receiptNumber: string
): { subject: string; html: string } {
  return {
    subject: `Payment receipt ${receiptNumber} - IJAAC Article Processing Charge`,
    html: emailLayout(
      "Payment Received",
      `<p>Dear Author,</p>
       <p>We have received your payment of <b>${escapeHtml(amountLabel)}</b> towards the Article Processing Charge (APC) for your accepted article:</p>
       <p style="font-weight:bold;">${escapeHtml(paperTitle)}</p>
       <p>Your receipt (<b>${escapeHtml(receiptNumber)}</b>) is attached to this email as a PDF.</p>
       <p>Your article will now proceed to publication. You will receive your certificate of publication and the
       published article by email as soon as it is published.</p>
       <p>The APC is non-refundable once paid, except as set out in our Refund &amp; Cancellation Policy (www.ijaac.in/refund-policy).</p>
       <p>Regards,<br/>Editorial Office</p>`
    ),
  };
}

function escapeHtml(input: string): string {
  return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
