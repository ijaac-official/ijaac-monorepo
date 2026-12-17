import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import PolicyPage from "@/components/PolicyPage";
import { getApcLabels } from "@/lib/apc-labels";

export const metadata = pageMetadata({
  title: "Refund & Cancellation Policy",
  description:
    "IJAAC charges an Article Processing Charge (APC) only after acceptance. Read when the APC is refundable, how withdrawals are handled and how duplicate or erroneous payments are refunded.",
  path: "/refund-policy",
});

export const revalidate = 0;

export default async function RefundPolicyPage() {
  const apc = await getApcLabels();
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Refund Policy", path: "/refund-policy" }])} />
      <PolicyPage
        title="Refund & Cancellation Policy"
        image="/stock/hero-refund.jpg"
        lastUpdated="17 December 2026"
        sections={[
          {
            heading: "1. Article Processing Charge",
            body: [
              `IJAAC charges a single Article Processing Charge (APC) per accepted article: ${apc.inr} for authors at institutions in India and ${apc.usd} for authors at institutions outside India. Submission and peer review are free, and the APC becomes payable only after a manuscript has been accepted for publication. Readers are never charged. Full details are on the Article Processing Charges page (www.ijaac.in/apc).`,
            ],
          },
          {
            heading: "2. Before Acceptance",
            body: [
              "No payment is requested before acceptance, so nothing is charged if a manuscript is withdrawn by the authors, returned at screening or rejected after peer review.",
            ],
          },
          {
            heading: "3. After Payment",
            body: [
              "Once paid, the APC is non-refundable, because the editorial, peer-review and production work it covers has already been carried out. Authors who wish to withdraw an accepted article must write to the editorial office before publication; the APC is not refunded in that case.",
              "If IJAAC is unable to publish an accepted article for reasons on the journal's side, the APC is refunded in full. If an article is retracted after publication because of misconduct by the authors, the APC is not refunded.",
            ],
          },
          {
            heading: "4. Duplicate or Erroneous Payments",
            body: [
              "If you are charged more than once for the same article, or charged an incorrect amount because of a technical error, write to ijaac.official@gmail.com with your submission ID and the payment reference (shown on your receipt). Verified duplicate or excess payments are refunded in full to the original payment method. The time for the refund to reach your account depends on your bank or card issuer and on Razorpay.",
            ],
          },
          {
            heading: "5. Waivers",
            body: [
              "APC waivers must be requested at the time of submission. A waiver granted after payment does not create a right to a refund, unless the editorial office agrees otherwise in writing.",
            ],
          },
          {
            heading: "6. Contact",
            body: [
              "For any question about payments or refunds, write to the editorial office at ijaac.official@gmail.com, quoting your submission ID and payment reference.",
            ],
          },
        ]}
      />
    </>
  );
}
