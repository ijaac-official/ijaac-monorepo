import type { JoinProfileFields } from "./types";

/**
 * One definition of the "Join IJAAC" profile fields, used by the public
 * application form and the admin editor so both always match the admin
 * editorial-board form.
 */
export interface JoinFieldDef {
  key: keyof JoinProfileFields;
  label: string;
  required?: boolean;
  placeholder?: string;
  helper?: string;
  multiline?: number;
  type?: "text" | "email" | "tel" | "url" | "number";
  /** Half-width on wide screens */
  half?: boolean;
}

export interface JoinFieldSection {
  id: string;
  title: string;
  description?: string;
  fields: JoinFieldDef[];
}

export const JOIN_FIELD_SECTIONS: JoinFieldSection[] = [
  {
    id: "personal",
    title: "Personal & Contact Details",
    fields: [
      { key: "name", label: "Full name with title", required: true, placeholder: "e.g. Dr. Anita Sharma", half: true },
      { key: "email", label: "Official email", required: true, type: "email", placeholder: "name@university.edu", half: true },
      { key: "phone", label: "Mobile number", required: true, type: "tel", placeholder: "+91 98765 43210", half: true },
      { key: "country", label: "Country", required: true, placeholder: "e.g. India", half: true },
      { key: "address", label: "Full postal address", required: true, multiline: 2, placeholder: "Department, institution, street, city, state, PIN code" },
    ],
  },
  {
    id: "position",
    title: "Current Position",
    fields: [
      { key: "designation", label: "Designation", required: true, placeholder: "e.g. Professor & Head", half: true },
      { key: "department", label: "Department", placeholder: "e.g. Department of Computer Science and Engineering", half: true },
      { key: "affiliation", label: "Institution / Organisation, City", required: true, placeholder: "e.g. Sage University, Indore", half: true },
      { key: "experienceYears", label: "Years of teaching / research experience", required: true, type: "number", placeholder: "e.g. 12", half: true },
    ],
  },
  {
    id: "qualification",
    title: "Academic Qualification",
    fields: [
      { key: "qualification", label: "Highest qualification", required: true, placeholder: "e.g. Doctor of Philosophy (Ph.D.)", half: true },
      { key: "qualificationInstitution", label: "Awarded by (University, Country)", placeholder: "e.g. IIT Bombay, India", half: true },
      { key: "specialization", label: "Area of specialization", required: true, placeholder: "e.g. Machine Learning" },
    ],
  },
  {
    id: "profiles",
    title: "Academic Profiles",
    description: "Optional, but strongly recommended - editors use these to verify your record.",
    fields: [
      { key: "institutionalProfileUrl", label: "Institutional profile URL", type: "url", placeholder: "https://university.edu/faculty/...", half: true },
      { key: "googleScholarUrl", label: "Google Scholar URL", type: "url", placeholder: "https://scholar.google.com/citations?user=...", half: true },
      { key: "scopusUrl", label: "Scopus URL", type: "url", placeholder: "https://www.scopus.com/authid/detail.uri?authorId=...", half: true },
      { key: "orcid", label: "ORCID iD", placeholder: "0000-0002-1825-0097", half: true },
      { key: "linkedinUrl", label: "LinkedIn URL", type: "url", placeholder: "https://www.linkedin.com/in/..." },
    ],
  },
  {
    id: "research",
    title: "Research Profile",
    fields: [
      { key: "bio", label: "Short professional biography", required: true, multiline: 5, helper: "100-300 words, written in the third person. Shown on your public profile once approved." },
      { key: "researchInterests", label: "Research interests", required: true, multiline: 2, helper: "Separate with commas, e.g. Deep Learning, Computer Vision, IoT" },
      { key: "publications", label: "Selected publications & research", multiline: 4, helper: "Up to 5 key publications or projects, one per line" },
      { key: "awards", label: "Awards & recognition", multiline: 3, helper: "One per line" },
      { key: "memberships", label: "Professional memberships", multiline: 3, helper: "One per line, e.g. Senior Member, IEEE" },
    ],
  },
  {
    id: "statement",
    title: "Statement of Interest",
    fields: [
      { key: "statement", label: "Why would you like to join IJAAC?", required: true, multiline: 4, helper: "Briefly describe the expertise and time you can contribute (seen by the editors only)." },
    ],
  },
];

export const JOIN_FIELD_KEYS = JOIN_FIELD_SECTIONS.flatMap((s) => s.fields.map((f) => f.key));
