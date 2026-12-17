import Box from "@mui/material/Box";
import { pageMetadata } from "@/lib/seo";
import TemplateDownload from "@/components/TemplateDownload";
import GuidelinesShell from "../_components/GuidelinesShell";
import { Bullets, P, Section } from "../_components/prose";

export const metadata = pageMetadata({
  title: "Author Guidelines - Formatting, Template & References",
  description:
    "Formatting an IJAAC paper: download the IJAAC Word template, APA or IEEE references, figures and tables, and PDF/DOC/DOCX files up to 20 MB.",
  path: "/author-guidelines/formatting",
});

const TOC: [string, string][] = [
  ["formatting", "Formatting"],
  ["references", "References"],
  ["figures", "Figures and tables"],
  ["files", "File format and size"],
];

export default function AuthorGuidelinesFormattingPage() {
  return (
    <GuidelinesShell active="formatting" toc={TOC}>
      <Section id="formatting" title="Formatting">
        <P>
          Prepare your paper in the <b>IJAAC Word template</b>. It sets the page size (A4), margins, fonts
          and styles for the title, authors, abstract, keywords, headings, captions, equations and
          references, so your paper keeps its exact layout when it is published.
        </P>
        <Box id="template" sx={{ my: 2, maxWidth: 560, scrollMarginTop: 96 }}>
          <TemplateDownload />
        </Box>
        <Bullets
          items={[
            "Keep the empty space at the top of page 1 - the journal masthead is printed there on publication.",
            "Do not add your own headers, footers or page numbers; IJAAC adds them to every page.",
            "When pasting text into the template, use Paste > Keep Text Only, then apply the template styles.",
            "Write in clear English (British or American spelling, used consistently).",
            "Number sections, equations, figures and tables.",
            "Define abbreviations at first use and use SI units.",
            "Present algorithms as pseudocode and keep long code listings in an appendix or a linked repository.",
          ]}
        />
        <P>Submit the completed template as DOCX, or as a PDF saved from Microsoft Word (File &gt; Save As &gt; PDF).</P>
      </Section>

      <Section id="references" title="References">
        <P>
          Use either <b>APA (7th edition)</b> or <b>IEEE</b> style and apply it consistently
          throughout - both in-text citations and the reference list. Do not mix styles.
        </P>
        <Bullets
          items={[
            "Every in-text citation must appear in the reference list, and vice versa.",
            "Include DOIs or stable URLs where they exist; for web sources, give the access date.",
            "Cite datasets, software and pre-trained models you use, not just papers.",
            "Prefer peer-reviewed sources; cite preprints as preprints.",
            "Check every reference yourself - citations that do not exist are treated as a serious integrity problem.",
          ]}
        />
      </Section>

      <Section id="figures" title="Figures and tables">
        <Bullets
          items={[
            "Embed figures and tables in the manuscript file close to where they are first mentioned.",
            "Number them in order (Figure 1, Table 1) and refer to each one in the text.",
            "Give each a self-explanatory caption; label axes and units.",
            "Use legible text and sufficient resolution; prefer colour schemes that remain readable in greyscale and for colour-blind readers.",
            "Obtain permission to reproduce any figure taken from another source, and cite it.",
          ]}
        />
      </Section>

      <Section id="files" title="File format and size">
        <P>
          Upload one manuscript file in <b>PDF</b>, <b>DOC</b> or <b>DOCX</b> format, no
          larger than <b>20 MB</b>. Supplementary material (large datasets, code) should be
          deposited in a public repository and linked from the manuscript.
        </P>
      </Section>
    </GuidelinesShell>
  );
}
