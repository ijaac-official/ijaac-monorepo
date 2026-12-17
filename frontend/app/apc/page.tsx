import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import MuiLink from "@mui/material/Link";
import Link from "next/link";
import CheckIcon from "@mui/icons-material/Check";
import { formatApc } from "@ijaac/shared";
import { getSettingsSafe } from "@ijaac/data-store";
import PageHero from "@/components/PageHero";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { JUSTIFIED_SX } from "@/lib/text";

export const revalidate = 0;

export async function generateMetadata() {
  const settings = await getSettingsSafe();
  return pageMetadata({
    title: "Article Processing Charges (APC) & Open Access",
    description: `IJAAC Article Processing Charges: payable only after acceptance - ${formatApc(settings.paperFeeInPaise, "INR")} for authors at institutions in India and ${formatApc(settings.apcUsdCents, "USD")} outside India. What the APC covers, waivers, payment methods, revenue and advertising policy.`,
    path: "/apc",
  });
}

const WORLD_BANK_URL =
  "https://datahelpdesk.worldbank.org/knowledgebase/articles/906519-world-bank-country-and-lending-groups";

const COVERS = [
  "Editorial administration",
  "Manuscript handling and peer-review management",
  "Plagiarism screening",
  "Copyediting and production preparation (where applicable)",
  "Online publication and hosting",
  "Metadata dissemination",
];

function H({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <Typography id={id} variant="h6" component="h2" fontWeight={700} sx={{ mt: 5, mb: 1.5, scrollMarginTop: 88 }}>
      {children}
    </Typography>
  );
}

function P({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="body1" color="text.secondary" sx={{ ...JUSTIFIED_SX, lineHeight: 1.75, mb: 1.5 }}>
      {children}
    </Typography>
  );
}

function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <Box component="ul" sx={{ listStyle: "none", m: 0, mb: 1.5, p: 0, display: "grid", gap: 0.75 }}>
      {items.map((it, i) => (
        <Box component="li" key={i} sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
          <CheckIcon sx={{ fontSize: 18, color: "primary.main", mt: "4px", flexShrink: 0 }} />
          <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
            {it}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

export default async function ApcPage() {
  const settings = await getSettingsSafe();
  const inr = formatApc(settings.paperFeeInPaise, "INR");
  const usd = formatApc(settings.apcUsdCents, "USD");

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Article Processing Charges", path: "/apc" }])} />
      <PageHero
        title="Article Processing Charges"
        subtitle="Open access publishing with a single charge, payable only after your article is accepted."
        icon="policy"
        image="/stock/hero-apc.jpg"
      />
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 3 }}>
          Last updated: 17 December 2026
        </Typography>

        {/* Price cards */}
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5 }}>
          {[
            { where: "Authors affiliated with institutions in India", price: inr },
            { where: "Authors affiliated with institutions outside India", price: usd },
          ].map((c) => (
            <Paper
              key={c.where}
              variant="outlined"
              sx={{ p: 3, borderRadius: 2, borderTop: "4px solid", borderTopColor: "secondary.main", textAlign: "center" }}
            >
              <Typography variant="body2" color="text.secondary" sx={{ minHeight: { sm: 40 } }}>
                {c.where}
              </Typography>
              <Typography sx={{ fontSize: 34, fontWeight: 800, color: "primary.main", mt: 1 }}>{c.price}</Typography>
              <Typography variant="body2" color="text.secondary">
                per accepted article
              </Typography>
            </Paper>
          ))}
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2, textAlign: "center" }}>
          Submission and peer review are free. No charge is made for papers that are not accepted. The applicable rate
          is based on the institution of the corresponding author.
        </Typography>

        <H>APC Coverage</H>
        <P>The APC is a single charge per accepted article. It supports:</P>
        <Bullets items={COVERS} />
        <P>
          There are no additional charges for the number of pages, figures, colour or supplementary material. Every
          author also receives a certificate of publication and a verifiable online credential.
        </P>

        <H>Open Access Model</H>
        <P>
          IJAAC is a fully open-access journal. Every article is free to read, download and share from the day it is
          published, with no subscription or reader charges. Articles are published under the Creative Commons
          Attribution 4.0 International licence (CC BY 4.0), and authors retain the copyright of their work. Because
          readers never pay, the cost of publication is covered by the APC.
        </P>

        <H>When the APC Is Charged</H>
        <Bullets
          items={[
            "Submitting a manuscript is free, and no payment is taken during peer review.",
            "If your paper is accepted, the acceptance email gives the APC amount and how to pay - a secure, personal payment link for authors in India.",
            "Your article is published in the next available issue once the APC is paid or a waiver is confirmed.",
            "The ability to pay plays no part in the editorial decision: the APC is requested only after acceptance.",
          ]}
        />

        <H>Payment Methods</H>
        <P>Payments are processed securely by Razorpay, our payment gateway. You can pay by:</P>
        <Bullets
          items={[
            <>
              <b>Authors in India ({inr}):</b> UPI, debit or credit card, net banking or wallet.
            </>,
            <>
              <b>Authors outside India ({usd}):</b>{" "}
              {settings.internationalPaymentsEnabled
                ? "international credit or debit card (Visa, Mastercard and other supported cards)."
                : "after acceptance, the editorial office emails you payment instructions (online card payment for authors outside India will be available soon)."}
            </>,
            "On request, the editorial office can issue a payment link or invoice in the name of your institution.",
          ]}
        />
        <P>A payment receipt is emailed to the corresponding author as soon as the payment is confirmed.</P>

        <H>Refund &amp; Cancellation Policy</H>
        <P>
          Because the APC is charged only after acceptance, nothing is payable if a manuscript is withdrawn or rejected
          before acceptance. Once paid, the APC is non-refundable, except for duplicate or erroneous payments and the
          other cases described in our{" "}
          <MuiLink component={Link} href="/refund-policy">
            Refund &amp; Cancellation Policy
          </MuiLink>
          .
        </P>

        <H id="waivers">APC Waivers and Discounts</H>
        <P>
          IJAAC supports authors who cannot afford the APC. Waivers are based on the World Bank classification of the
          country of the corresponding author&apos;s institution:
        </P>
        <Bullets
          items={[
            <>
              <b>Full APC waiver (100%):</b> authors at institutions in low-income economies.
            </>,
            <>
              <b>Partial APC waiver (50%):</b> authors at institutions in lower-middle-income economies outside India.
              Authors in India are offered the reduced rate of {inr}.
            </>,
            "Authors in other circumstances of genuine hardship may also apply; the editors consider each request individually.",
          ]}
        />
        <P>
          The current World Bank country classifications are available at{" "}
          <MuiLink href={WORLD_BANK_URL} target="_blank" rel="noopener noreferrer">
            World Bank Country and Lending Groups
          </MuiLink>
          . Waivers must be requested at the time of submission, using the option in the submission form. Waiver
          decisions are made by the editorial office independently of, and without influence on, peer review and the
          editorial decision. Discount coupons announced by the journal can be applied on the payment page.
        </P>

        <H>Revenue Sources</H>
        <P>
          Article Processing Charges are the journal&apos;s source of revenue and fund its editorial, publishing and
          hosting costs. IJAAC does not charge readers or subscribers, does not charge submission or review fees, and
          does not receive sponsorship or advertising income. Any future change to the journal&apos;s funding will be
          disclosed on this page.
        </P>

        <H>Advertising Policy</H>
        <P>
          The Journal does not accept or display commercial advertising. Advertising considerations have no influence
          on editorial decisions.
        </P>

        <H>Contact</H>
        <P>
          For questions about the APC, waivers, invoices or payments, write to the editorial office at{" "}
          <MuiLink href="mailto:ijaac.official@gmail.com">ijaac.official@gmail.com</MuiLink> and include your submission
          ID. You can also reach us through the{" "}
          <MuiLink component={Link} href="/contact">
            Contact
          </MuiLink>{" "}
          page.
        </P>
      </Container>
    </>
  );
}
