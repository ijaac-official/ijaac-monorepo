import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import MuiLink from "@mui/material/Link";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { JUSTIFIED_SX } from "@/lib/text";
import { getApcLabels } from "@/lib/apc-labels";
import GuidelinesShell from "../_components/GuidelinesShell";
import { Bullets, P, Section } from "../_components/prose";

export const metadata = pageMetadata({
  title: "Author Guidelines - APC & Publication",
  description:
    "The IJAAC Article Processing Charge, payable only after acceptance, waivers, and what happens after acceptance: typesetting, publication, certificates and credentials.",
  path: "/author-guidelines/publication",
});

const TOC: [string, string][] = [
  ["fee", "Article Processing Charge (APC)"],
  ["after-acceptance", "After acceptance"],
];

/** Replaces the "Next" link on the last tab: the next step is submission. */
const readyToSubmit = (
  <Paper
    variant="outlined"
    sx={{ p: { xs: 3, md: 4 }, borderLeft: "4px solid", borderLeftColor: "secondary.main" }}
  >
    <Typography variant="h6" component="h2" gutterBottom>
      Ready to submit?
    </Typography>
    <Typography variant="body2" color="text.secondary" sx={{ ...JUSTIFIED_SX, mb: 2 }}>
      Questions not answered here? See the FAQ or email ijaac.official@gmail.com.
    </Typography>
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
      <Button component={Link} href="/submit-paper" variant="contained" size="large">
        Proceed to submission
      </Button>
      <Button component={Link} href="/faq" variant="outlined" size="large">
        Read the FAQ
      </Button>
    </Stack>
  </Paper>
);

export const revalidate = 0;

export default async function AuthorGuidelinesPublicationPage() {
  const apc = await getApcLabels();
  return (
    <GuidelinesShell active="publication" toc={TOC} after={readyToSubmit} next={null}>
      <Section id="fee" title="Article Processing Charge (APC)">
        <P>
          Submission and peer review are <b>free</b>. If your paper is accepted, an Article
          Processing Charge of <b>{apc.inr}</b> (authors at institutions in India) or{" "}
          <b>{apc.usd}</b> (authors at institutions outside India) is payable after acceptance, as
          explained in the acceptance email. There are no charges for readers.
        </P>
        <P>
          Waivers are available for authors in low-income and lower-middle-income economies and
          must be requested in the submission form. See{" "}
          <MuiLink component={Link} href="/apc">
            Article Processing Charges
          </MuiLink>{" "}
          for what the APC covers and the{" "}
          <MuiLink component={Link} href="/refund-policy">
            refund &amp; cancellation policy
          </MuiLink>
          .
        </P>
      </Section>

      <Section id="after-acceptance" title="After acceptance">
        <Bullets
          items={[
            <><b>Typesetting</b> - the editorial office formats the accepted manuscript in the journal layout.</>,
            <><b>Publication</b> - the paper is assigned an article number and published in the next available monthly issue, open access under CC BY 4.0, with its own article page and downloadable PDF.</>,
            <><b>Certificate</b> - every listed author receives a certificate of publication by email.</>,
            <><b>Credential page</b> - each author gets a public, shareable credential page with a unique credential ID, and the article has a verification page, so anyone can confirm the publication.</>,
          ]}
        />
        <P>
          Corrections after publication are handled as described in the{" "}
          <MuiLink component={Link} href="/publication-ethics">
            publication ethics policy
          </MuiLink>
          .
        </P>
      </Section>
    </GuidelinesShell>
  );
}
