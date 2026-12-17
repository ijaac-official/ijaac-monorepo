import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import PolicyPage from "@/components/PolicyPage";

export const metadata = pageMetadata({
  title: "Peer Review Policy",
  description:
    "How IJAAC reviews manuscripts: editorial screening, double-blind peer review by at least two experts, reviewer selection and conflicts of interest, decisions, revisions, appeals and confidentiality.",
  path: "/peer-review-policy",
});

export default function PeerReviewPolicyPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Peer Review Policy", path: "/peer-review-policy" }])} />
      <PolicyPage
        title="Peer Review Policy"
        image="/stock/hero-peer-review.jpg"
        lastUpdated="17 December 2026"
        sections={[
          {
            heading: "1. Our Commitment",
            body: [
              "The International Journal of Applied AI & Computing (IJAAC) publishes only articles that have passed independent peer review. Peer review helps authors improve their work and assures readers that published research is original, sound and clearly reported. Editorial decisions are based solely on the quality of the work and its relevance to the journal's scope.",
            ],
          },
          {
            heading: "2. Type of Review: Double-Blind",
            body: [
              "IJAAC uses double-blind peer review: reviewers do not know the identities of the authors, and authors do not know the identities of the reviewers. Authors must remove names, affiliations, acknowledgements and other identifying details from the manuscript file; these are collected separately in the submission form.",
            ],
          },
          {
            heading: "3. Initial Editorial Screening",
            body: [
              "Each new submission is first checked by an editor for fit with the journal's aims and scope, completeness, compliance with the author guidelines, language quality, and originality, including a check for text overlap with published sources. Manuscripts that do not pass screening are returned to the authors with the reasons, usually within about one week, without being sent for review.",
            ],
          },
          {
            heading: "4. Selection of Reviewers",
            body: [
              "Manuscripts that pass screening are sent to at least two reviewers with relevant expertise, chosen from the IJAAC reviewer panel and, where needed, from other qualified researchers. Reviewers are selected for their subject knowledge and publication record.",
              "Reviewers must decline, or tell the editor, if they have a conflict of interest - for example a recent collaboration, shared institution, personal relationship or competing work with any of the authors. Authors may suggest reviewers or ask that specific people are not approached, giving reasons; the editors are not obliged to follow these suggestions.",
            ],
          },
          {
            heading: "5. What Reviewers Assess",
            body: [
              "Reviewers evaluate the originality and significance of the work, the soundness of the methods and analysis, whether the conclusions are supported by the results, the clarity of presentation, the adequacy of the references, and compliance with research and publication ethics. Reviewers provide comments for the authors and a confidential recommendation to the editor.",
            ],
          },
          {
            heading: "6. Editorial Decisions",
            body: [
              "The handling editor makes the decision based on the reviewers' reports and their own assessment. The possible decisions are: accept; minor revision; major revision; or reject. Where reviewers disagree, the editor may seek an additional review. Authors receive the decision by email together with the reviewers' comments. Our target is to complete peer review within three to five weeks, although the time depends on reviewer availability.",
            ],
          },
          {
            heading: "7. Revisions",
            body: [
              "Authors asked to revise should submit the revised manuscript together with a point-by-point response explaining how each comment was addressed, or why it was not. Revised manuscripts may be returned to the original reviewers. A manuscript may go through more than one round of revision. Revisions not received within the time given in the decision letter may be treated as a new submission.",
            ],
          },
          {
            heading: "8. Appeals",
            body: [
              "Authors who believe a decision was based on a factual error or a misunderstanding may appeal once by writing to the editorial office with a clear explanation. Appeals are considered by an editor who was not involved in the original decision. The outcome of the appeal is final.",
            ],
          },
          {
            heading: "9. Confidentiality",
            body: [
              "Manuscripts under review are confidential documents. Reviewers and editors must not share, cite or use unpublished material from a manuscript, and must not upload manuscripts or review reports to public AI services (see the IJAAC AI Policy). Review reports are shared only with the authors and, where relevant, other reviewers of the same manuscript, without revealing reviewer identities.",
            ],
          },
          {
            heading: "10. Editorial Independence",
            body: [
              "Peer review and editorial decisions are entirely independent of the Article Processing Charge. The APC is requested only after a paper has been accepted, and whether an author requests or receives a waiver has no influence on the review or the decision. Manuscripts submitted by editors or editorial board members are handled by another editor, and the submitting editor takes no part in their review or decision.",
            ],
          },
          {
            heading: "11. Reviewer Recognition",
            body: [
              "IJAAC thanks its reviewers for their contribution. Approved reviewers have a public profile on the journal website showing their areas of expertise and the number of reviews they have completed, without linking them to any specific manuscript.",
            ],
          },
          {
            heading: "12. Post-Publication Concerns",
            body: [
              "Readers who have concerns about a published article - for example a possible error, data problem or ethical issue - should write to the editorial office at ijaac.official@gmail.com. Concerns are investigated in line with the journal's publication ethics procedures and may lead to a correction, an expression of concern or a retraction.",
            ],
          },
        ]}
      />
    </>
  );
}
