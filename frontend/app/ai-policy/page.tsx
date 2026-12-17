import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import PolicyPage from "@/components/PolicyPage";

export const metadata = pageMetadata({
  title: "AI Policy - Use of Artificial Intelligence Tools",
  description:
    "How authors, reviewers and editors may use generative AI tools at IJAAC: authorship, permitted and prohibited uses, disclosure, AI-generated images, peer review confidentiality and editorial use.",
  path: "/ai-policy",
});

export default function AiPolicyPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "AI Policy", path: "/ai-policy" }])} />
      <PolicyPage
        title="AI Policy"
        image="/stock/hero-ai.jpg"
        lastUpdated="17 December 2026"
        sections={[
          {
            heading: "1. Purpose and Scope",
            body: [
              "Generative artificial intelligence (AI) tools - such as large language models, chatbots, coding assistants and image generators - are now widely used in research and writing. This policy explains how authors, reviewers and editors of the International Journal of Applied AI & Computing (IJAAC) may use these tools, so that everything we publish remains accurate, original, transparent and accountable.",
              "The policy covers the preparation of manuscripts, peer review and editorial work. It does not restrict AI as a subject of research: papers that develop, apply or evaluate AI methods describe those methods in the usual way in the Methods section.",
            ],
          },
          {
            heading: "2. AI and Authorship",
            body: [
              "AI tools cannot be listed as authors or co-authors, and cannot be cited as an author. Authorship carries responsibilities that only people can meet: approving the final manuscript, being accountable for every part of the work, answering questions about it and agreeing to its publication under an open licence.",
              "The human authors are fully responsible for the content of their manuscript, including any text, code, data analysis, figures or references produced with the help of an AI tool. Authors must check all such output carefully for accuracy, bias, plagiarism and correct attribution.",
            ],
          },
          {
            heading: "3. Permitted Uses (with Disclosure)",
            body: [
              "Authors may use AI tools to support their work, for example to improve the language and readability of their own text, to translate their own writing, to help write or debug code, to summarise literature they have read themselves, or to assist with data analysis that they design, verify and can explain.",
              "Any such use must be disclosed (see Section 5). Routine spelling and grammar checking, and standard reference-management software, do not need to be disclosed.",
            ],
          },
          {
            heading: "4. Uses That Are Not Permitted",
            body: [
              "AI tools must not be used to fabricate or falsify data, results, images, quotations or references; to generate the main scientific content, interpretation or conclusions of a paper without the authors' own intellectual contribution; to disguise plagiarism by paraphrasing other people's work; or to produce citations that the authors have not read and verified.",
              "References suggested by AI tools are often wrong or do not exist. Every reference in a manuscript must be checked by the authors against the original source. Citations that do not exist are treated as a serious research integrity problem.",
            ],
          },
          {
            heading: "5. How to Disclose AI Use",
            body: [
              "Describe the use of AI tools in the Declarations section of the manuscript (or in the Methods section when the tool was part of the research process), giving the name and version of the tool, what it was used for and how its output was checked.",
              "Example statement: \"During the preparation of this work the authors used [tool name and version] to [purpose, e.g. improve the language of the Introduction]. After using this tool, the authors reviewed and edited the content as needed and take full responsibility for the content of the publication.\"",
              "If no AI tools were used beyond routine spelling and grammar checking, no statement is required.",
            ],
          },
          {
            heading: "6. AI-Generated Images and Figures",
            body: [
              "Images, figures and graphical abstracts created or altered with generative AI are not accepted, except where producing or analysing such images is the subject of the research. In that case the tool, version and settings must be described in the Methods so the work can be reproduced, and the images must be clearly labelled as AI-generated.",
              "Normal adjustments to brightness, contrast or colour balance are acceptable if they apply to the whole image and do not hide, remove or add information.",
            ],
          },
          {
            heading: "7. Reviewers",
            body: [
              "Manuscripts under review are confidential. Reviewers must not upload a manuscript, any part of it, or their review report to a public AI service, because this can expose unpublished work and personal data to third parties.",
              "Peer review requires the reviewer's own expert judgement. Reviewers may use AI tools only to improve the language of a report they have written themselves, and remain fully responsible for its content. Reviewers who suspect inappropriate or undisclosed AI use in a manuscript should tell the handling editor rather than run the text through detection tools themselves.",
            ],
          },
          {
            heading: "8. Editors and the Editorial Office",
            body: [
              "Editors are bound by the same confidentiality rules as reviewers and must not upload manuscripts, review reports or decision letters to public AI services. All editorial decisions - including screening, choice of reviewers, acceptance and rejection - are made by people, not by AI.",
              "The editorial office may use software, such as similarity-checking tools, to support its checks on submissions. Results from automated tools, including AI-text detectors, are never used on their own as the basis for a decision, because such tools can be unreliable.",
            ],
          },
          {
            heading: "9. Breaches of This Policy",
            body: [
              "If undisclosed or inappropriate use of AI is suspected, the editors will contact the authors and ask for an explanation and, where relevant, the underlying data or files. Depending on the outcome, the editors may ask for a corrected disclosure, reject the manuscript or, after publication, publish a correction or retract the article, following the journal's publication ethics procedures.",
            ],
          },
          {
            heading: "10. Questions and Updates",
            body: [
              "AI tools and community standards are changing quickly, and this policy will be reviewed and updated as needed. The version on this page is the one that applies. If you are unsure whether a particular use of AI is acceptable, write to the editorial office at ijaac.official@gmail.com before you submit.",
            ],
          },
        ]}
      />
    </>
  );
}
