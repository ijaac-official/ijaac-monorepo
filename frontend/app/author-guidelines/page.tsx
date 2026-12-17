import MuiLink from "@mui/material/Link";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { ARTICLE_TYPES } from "@/lib/journal-content";
import GuidelinesShell from "./_components/GuidelinesShell";
import { Bullets, P, Section } from "./_components/prose";

export const metadata = pageMetadata({
  title: "Author Guidelines - Manuscript Preparation",
  description:
    "Preparing a manuscript for IJAAC: submission checklist, article types, manuscript structure, and title, abstract and keyword requirements.",
  path: "/author-guidelines",
});

const TOC: [string, string][] = [
  ["before-you-submit", "Before you submit"],
  ["article-types", "Article types"],
  ["structure", "Manuscript structure"],
  ["title-abstract", "Title, abstract and keywords"],
];

export default function AuthorGuidelinesPage() {
  return (
    <GuidelinesShell active="preparation" toc={TOC}>
      <Section id="before-you-submit" title="Before you submit">
        <P>Please check that your manuscript meets these requirements. Submissions that do not may be returned without review.</P>
        <Bullets
          items={[
            "The work is original and is not published or under consideration by another journal or conference.",
            "The topic falls within the journal's aims and scope.",
            "All co-authors have read and approved the final version and agree to its submission.",
            "The abstract is 100 to 5,000 characters and you have 3 to 10 keywords ready.",
            "References follow APA or IEEE style consistently.",
            "The manuscript is prepared in the IJAAC Word template and submitted as a single DOCX or PDF file of 20 MB or less, with figures and tables embedded.",
            "Declarations on conflicts of interest, funding, data availability and use of AI tools are included.",
            "You have the corresponding author's email address and mobile number for the submission form.",
          ]}
        />
        <P>
          The scope is described on the{" "}
          <MuiLink component={Link} href="/about#scope">
            About page
          </MuiLink>
          , and answers to common questions are in the{" "}
          <MuiLink component={Link} href="/faq">
            FAQ
          </MuiLink>
          .
        </P>
      </Section>

      <Section id="article-types" title="Article types">
        <Bullets
          items={ARTICLE_TYPES.map((t) => (
            <>
              <b>{t.title}.</b> {t.description}
            </>
          ))}
        />
        <P>There is no fixed word limit. Length should match the contribution - concise, well-organised papers are easier to review and to read.</P>
      </Section>

      <Section id="structure" title="Manuscript structure">
        <P>Original research articles should normally follow this structure. Reviews, short communications and case studies may adapt it, but should keep a clear introduction, body and conclusion.</P>
        <Bullets
          items={[
            <><b>Title</b> - specific and informative.</>,
            <><b>Abstract</b> - the problem, approach, main results and their significance, without citations.</>,
            <><b>Keywords</b> - 3 to 10 terms.</>,
            <><b>Introduction</b> - motivation, the gap being addressed, and a summary of contributions.</>,
            <><b>Related work</b> - how the paper relates to existing research.</>,
            <><b>Methodology</b> - data, models, algorithms, system design and experimental setup in enough detail to reproduce the work.</>,
            <><b>Results</b> - findings with appropriate baselines, metrics and, where relevant, statistical tests.</>,
            <><b>Discussion</b> - interpretation, limitations and threats to validity.</>,
            <><b>Conclusion</b> - main takeaways and directions for future work.</>,
            <><b>Declarations</b> - conflicts of interest, funding, data and code availability, AI-tool use and ethics approvals (see{" "}
              <MuiLink component={Link} href="/author-guidelines/ethics#declarations">
                Declarations
              </MuiLink>
              ).</>,
            <><b>References</b>, followed by any <b>appendices</b>.</>,
          ]}
        />
        <P>
          Because review is double-blind, please keep author names, affiliations and
          acknowledgements that identify you out of the manuscript body and the file
          properties, and cite your own earlier work in the third person. Author details are
          collected through the submission form.
        </P>
      </Section>

      <Section id="title-abstract" title="Title, abstract and keywords">
        <Bullets
          items={[
            "Title: at least 10 characters. Avoid unexplained abbreviations.",
            "Abstract: 100 to 5,000 characters (the submission form enforces this range). For most papers a single paragraph of about 150 to 300 words works best.",
            "Keywords: between 3 and 10, each at least 2 characters. Choose terms readers would search for, such as the task, method and application domain.",
          ]}
        />
        <P>The title, abstract and keywords you enter in the form are used for the published article page and search, so make sure they match the manuscript.</P>
      </Section>
    </GuidelinesShell>
  );
}
