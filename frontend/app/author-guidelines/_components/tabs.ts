export type GuidelinesTabKey = "preparation" | "formatting" | "ethics" | "publication";

export type GuidelinesTab = {
  key: GuidelinesTabKey;
  label: string;
  href: string;
  /** Short line shown under the hero. */
  subtitle: string;
};

/** The four Author Guidelines sub-pages, in reading order. */
export const GUIDELINES_TABS: GuidelinesTab[] = [
  {
    key: "preparation",
    label: "Preparation",
    href: "/author-guidelines",
    subtitle: "Check eligibility, choose an article type and structure your manuscript.",
  },
  {
    key: "formatting",
    label: "Formatting",
    href: "/author-guidelines/formatting",
    subtitle: "Use the IJAAC Word template and prepare references, figures and files.",
  },
  {
    key: "ethics",
    label: "Originality & AI Tools",
    href: "/author-guidelines/ethics",
    subtitle: "Originality, plagiarism, AI-tool disclosure and the declarations every paper needs.",
  },
  {
    key: "publication",
    label: "APC & Publication",
    href: "/author-guidelines/publication",
    subtitle: "The Article Processing Charge, payable only after acceptance, and what happens next.",
  },
];
