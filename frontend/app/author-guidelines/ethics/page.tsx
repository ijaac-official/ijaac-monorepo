import MuiLink from "@mui/material/Link";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import GuidelinesShell from "../_components/GuidelinesShell";
import { Bullets, P, Section } from "../_components/prose";

export const metadata = pageMetadata({
  title: "Author Guidelines - Originality, AI Tools & Declarations",
  description:
    "IJAAC requirements on originality and plagiarism, disclosure of generative AI tools, and the declarations on conflicts of interest, funding, data and ethics.",
  path: "/author-guidelines/ethics",
});

const TOC: [string, string][] = [
  ["originality", "Originality and plagiarism"],
  ["ai-tools", "Use of AI tools"],
  ["declarations", "Declarations"],
];

export default function AuthorGuidelinesEthicsPage() {
  return (
    <GuidelinesShell active="ethics" toc={TOC}>
      <Section id="originality" title="Originality and plagiarism">
        <P>
          Submitted work must be the authors' own and must properly cite the work of others,
          including the authors' own previous publications. Manuscripts may be checked for text
          overlap with published sources. Plagiarism, self-plagiarism without disclosure,
          fabricated or manipulated data, and duplicate submission lead to rejection; if they
          are found after publication, the article is retracted with a public notice.
        </P>
        <P>
          If the paper extends your own earlier conference paper or thesis, disclose this in
          the manuscript (without breaking anonymity, for example by citing it in the third
          person) and explain clearly what is new.
        </P>
      </Section>

      <Section id="ai-tools" title="Use of AI tools">
        <Bullets
          items={[
            "Generative AI tools (for example ChatGPT, Gemini, Claude or Copilot) cannot be listed as authors, because they cannot take responsibility for the work.",
            "If you used such tools to write, edit, translate, analyse data or generate code or images, state which tool was used and for what purpose, in the Methods or Declarations section.",
            "Routine spelling and grammar checking does not need to be disclosed.",
            "Authors are fully responsible for the accuracy of all content, including any produced with AI assistance. AI tools must not be used to fabricate data, results, images or references.",
            "Reviewers must not upload manuscripts under review to public AI services, as this breaks confidentiality.",
          ]}
        />
        <P>
          See the full{" "}
          <MuiLink component={Link} href="/ai-policy">
            IJAAC AI Policy
          </MuiLink>{" "}
          for permitted and prohibited uses, a sample disclosure statement and the rules on AI-generated images.
        </P>
      </Section>

      <Section id="declarations" title="Declarations">
        <P>Include a short declarations section before the references covering:</P>
        <Bullets
          items={[
            <><b>Conflict of interest</b> - any financial or personal relationship that could be seen as influencing the work, or a statement that there is none.</>,
            <><b>Funding</b> - funding bodies and grant numbers, or a statement that the work received no specific funding.</>,
            <><b>Data and code availability</b> - where the data and code can be accessed (repository link), or why they cannot be shared (for example privacy or licensing).</>,
            <><b>Ethics approval and consent</b> - for research involving human participants, patient data or animals, the approving body and consent procedures.</>,
            <><b>Use of AI tools</b> - as described above.</>,
            <><b>Author contributions</b> (recommended) - who did what.</>,
          ]}
        />
        <P>
          The corresponding author handles all communication with the journal and must provide
          a valid email address and mobile number. Changes to the author list after submission
          need the written agreement of all authors.
        </P>
      </Section>
    </GuidelinesShell>
  );
}
