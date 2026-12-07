import {
  PDFDocument,
  PDFFont,
  PDFImage,
  PDFPage,
  StandardFonts,
  concatTransformationMatrix,
  degrees,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  type Color,
} from "pdf-lib";
import {
  monthName,
  toWinAnsiLine,
  truncateToWidth,
} from "./text";
import { hasPdfHeader, inspectPdf } from "./validate";
import { isPng } from "./logo";

export interface TypesetAuthor {
  name: string;
  affiliation?: string;
  email?: string;
  isCorresponding?: boolean;
}

export interface TypesetCoverInput {
  title: string;
  authors: TypesetAuthor[];
  abstract: string;
  keywords: string[];
  volume?: string;
  issueNumber?: string;
  year?: number;
  /** 1-12; with `year` it prints "November 2026" in the masthead */
  month?: number;
  articleNumber?: string;
  journalName?: string;
  publisherName?: string;
  receivedDate?: Date;
  acceptedDate?: Date;
  publishedDate?: Date;
  /** Optional PNG bytes for the masthead logo. Omitted or invalid = no logo. */
  logoPng?: Uint8Array;
  /**
   * The paper was written in the IJAAC Word template, which already leaves
   * the masthead area empty on page 1 - so page 1 is not scaled down.
   */
  usesTemplate?: boolean;
}

export type TypesetFailureCode = "not-pdf" | "encrypted" | "unreadable" | "invalid-output" | "error";

export type TypesetResult =
  | { ok: true; pdf: Uint8Array; pageCount: number }
  | { ok: false; code: TypesetFailureCode; reason: string };

export class TypesetError extends Error {
  constructor(public code: TypesetFailureCode, message: string) {
    super(message);
    this.name = "TypesetError";
  }
}

const JOURNAL_NAME_DEFAULT = "International Journal of Applied AI & Computing";
const JOURNAL_ABBR = "IJAAC";
/** ISSN (India): publisher name + place of publication on every page, full address on the cover. */
const PUBLISHER_DEFAULT = "Vijay K Malviya";
const PLACE_OF_PUBLICATION = "Indore, India";

const MARGIN_X = 62;
const FOOTER_BAND = 30;
const HEADER_BAND = 32;
const COPYRIGHT = String.fromCharCode(0xa9); // WinAnsi-safe copyright sign

const crimson = rgb(0.478, 0.122, 0.169); // #7a1f2b
const gold = rgb(0.831, 0.627, 0.09); // #d4a017
const gray = rgb(0.38, 0.38, 0.38);

/**
 * Never-throwing typesetter. Builds the journal front matter, appends the
 * author's original pages, stamps a footer on every page and validates the
 * result. On any problem it returns `{ ok: false }` so the caller publishes
 * the original file unchanged instead of a corrupt one.
 *
 * Deliberately omitted: a DOI or ISSN line. Both require real registration
 * (Crossref, a national ISSN agency) - fabricating either would be
 * misleading, so only the internal article number is printed.
 */
export async function tryTypesetPdf(original: Uint8Array, input: TypesetCoverInput): Promise<TypesetResult> {
  try {
    return { ok: true, ...(await typeset(original, input)) };
  } catch (err) {
    if (err instanceof TypesetError) return { ok: false, code: err.code, reason: err.message };
    return { ok: false, code: "error", reason: (err as Error)?.message ?? String(err) };
  }
}

/** Throwing variant (kept for existing callers). Throws `TypesetError`. */
export async function buildTypesetPdf(original: Uint8Array, input: TypesetCoverInput): Promise<Uint8Array> {
  const result = await tryTypesetPdf(original, input);
  if (!result.ok) throw new TypesetError(result.code, result.reason);
  return result.pdf;
}

async function typeset(originalBytes: Uint8Array, input: TypesetCoverInput) {
  if (!hasPdfHeader(originalBytes)) {
    throw new TypesetError("not-pdf", "Source file is not a PDF (no %PDF header) - DOC/DOCX cannot be typeset");
  }

  let original: PDFDocument;
  try {
    original = await PDFDocument.load(originalBytes, { ignoreEncryption: true, updateMetadata: false });
  } catch (err) {
    throw new TypesetError("unreadable", `Source PDF could not be parsed: ${(err as Error).message}`);
  }
  // pdf-lib cannot decrypt. Copying pages out of an encrypted file yields
  // still-encrypted streams without the /Encrypt key = blank or garbled pages.
  if (original.isEncrypted) {
    throw new TypesetError("encrypted", "Source PDF is encrypted/password-protected; pages cannot be re-used");
  }
  if (original.getPageCount() < 1) throw new TypesetError("unreadable", "Source PDF has no pages");

  const output = await PDFDocument.create();
  output.setTitle(toWinAnsiLine(input.title) || "Article", { showInWindowTitleBar: true });
  output.setAuthor(input.authors.map((a) => toWinAnsiLine(a.name)).filter(Boolean).join(", "));
  output.setSubject(input.journalName ?? JOURNAL_NAME_DEFAULT);
  output.setKeywords(input.keywords.map(toWinAnsiLine).filter(Boolean));
  output.setProducer("IJAAC typesetting");
  output.setCreator("IJAAC");

  const fonts: Fonts = {
    sans: await output.embedFont(StandardFonts.Helvetica),
    sansBold: await output.embedFont(StandardFonts.HelveticaBold),
    sansItalic: await output.embedFont(StandardFonts.HelveticaOblique),
    serif: await output.embedFont(StandardFonts.TimesRoman),
    serifBold: await output.embedFont(StandardFonts.TimesRomanBold),
    serifItalic: await output.embedFont(StandardFonts.TimesRomanItalic),
  };

  const meta = buildMeta(input);

  let logo: PDFImage | undefined;
  if (isPng(input.logoPng)) {
    try {
      logo = await output.embedPng(input.logoPng);
    } catch {
      logo = undefined; // a bad logo must never block publishing
    }
  }

  let copied: PDFPage[];
  try {
    copied = await output.copyPages(original, original.getPageIndices());
  } catch (err) {
    throw new TypesetError("unreadable", `Could not copy pages from source PDF: ${(err as Error).message}`);
  }
  for (const page of copied) {
    output.addPage(page);
    isolateExistingContent(output, page);
  }

  // No added cover page: the author's own pages are the article.
  // Page 1: journal masthead (logo, full name, article/volume/issue line) with
  // the author's content scaled slightly to sit below it.
  // Pages 2+: running header (full name + abbreviation, then a rule).
  // Every page: citation / licence footer.
  const total = output.getPageCount();
  for (let i = 0; i < total; i++) {
    const page = output.getPage(i);
    if (i === 0 && (input.usesTemplate || fitBelowMasthead(output, page))) drawMasthead(page, fonts, meta, logo);
    else drawHeader(page, fonts, meta);
    drawFooter(page, fonts, meta, i + 1, total);
  }

  const pdf = await output.save({ useObjectStreams: false });
  const check = await inspectPdf(pdf);
  if (!check.ok || check.pageCount !== total) {
    throw new TypesetError("invalid-output", `Typeset output failed validation: ${check.reason ?? "page count mismatch"}`);
  }
  return { pdf, pageCount: total };
}

interface Fonts {
  sans: PDFFont;
  sansBold: PDFFont;
  sansItalic: PDFFont;
  serif: PDFFont;
  serifBold: PDFFont;
  serifItalic: PDFFont;
}

interface Meta {
  journalName: string;
  publisherName: string;
  year: number;
  monthYear?: string;
  articleLabel?: string;
  volumeIssue?: string;
  citation: string;
  shortCitation: string;
}

function buildMeta(input: TypesetCoverInput): Meta {
  const journalName = toWinAnsiLine(input.journalName) || JOURNAL_NAME_DEFAULT;
  const publisherName = toWinAnsiLine(input.publisherName) || PUBLISHER_DEFAULT;
  const ref = input.publishedDate ?? input.acceptedDate ?? new Date();
  const year = input.year ?? ref.getUTCFullYear();
  const month = input.month ?? (input.year ? undefined : ref.getUTCMonth() + 1);
  const monthYear = month ? `${monthName(month)} ${year}` : String(year);
  const article = toWinAnsiLine(input.articleNumber);
  const volume = toWinAnsiLine(input.volume);
  const issue = toWinAnsiLine(input.issueNumber);
  const volumeIssue = volume && issue ? `Volume ${volume}, Issue ${issue}` : volume ? `Volume ${volume}` : undefined;

  const names = input.authors.map((a) => toWinAnsiLine(a.name)).filter(Boolean);
  const title = toWinAnsiLine(input.title);
  const venue = [
    `${journalName} (${JOURNAL_ABBR})`,
    volume && issue ? `${volume}(${issue})` : volume,
    article ? `Article ${article}` : undefined,
    monthYear,
  ]
    .filter(Boolean)
    .join(", ");
  const citation = `${names.join(", ")}. ${title}. ${venue}.`;
  const shortAuthors = names.length > 2 ? `${names[0]} et al.` : names.join(" and ");
  const shortCitation = `${shortAuthors} (${year}). ${title}. ${JOURNAL_ABBR}${
    volume && issue ? ` ${volume}(${issue})` : ""
  }${article ? `, ${article}` : ""}.`;

  return {
    journalName,
    publisherName,
    year,
    monthYear,
    articleLabel: article ? `Article - ${article}` : undefined,
    volumeIssue,
    citation,
    shortCitation,
  };
}

// ---------------------------------------------------------------------------
// Original pages + footer
// ---------------------------------------------------------------------------

/**
 * Wraps the author's existing content streams in q ... Q so a transformation
 * matrix left dangling by the source PDF cannot move or scale our footer.
 */
function isolateExistingContent(doc: PDFDocument, page: PDFPage) {
  try {
    page.node.normalize();
    const start = doc.context.register(doc.context.contentStream([pushGraphicsState()]));
    const end = doc.context.register(doc.context.contentStream([popGraphicsState()]));
    page.node.wrapContentStreams(start, end);
  } catch {
    // page without a Contents entry - nothing to isolate
  }
}

/**
 * Draws in "visual" coordinates (what the reader sees, after /Rotate and
 * relative to the CropBox), so landscape/rotated author pages get an upright
 * footer along their visible bottom edge.
 */
function visualPainter(page: PDFPage) {
  const box = page.getCropBox();
  const r = (((page.getRotation().angle ?? 0) % 360) + 360) % 360;
  const { x: x0, y: y0, width: w, height: h } = box;
  const W = r === 90 || r === 270 ? h : w;
  const H = r === 90 || r === 270 ? w : h;
  const map = (u: number, v: number): { x: number; y: number } => {
    switch (r) {
      case 90:
        return { x: x0 + w - v, y: y0 + u };
      case 180:
        return { x: x0 + w - u, y: y0 + h - v };
      case 270:
        return { x: x0 + v, y: y0 + h - u };
      default:
        return { x: x0 + u, y: y0 + v };
    }
  };
  const rotate = degrees(r === 90 || r === 180 || r === 270 ? r : 0);
  return {
    width: W,
    height: H,
    text(text: string, u: number, v: number, font: PDFFont, size: number, color: Color) {
      const p = map(u, v);
      page.drawText(text, { x: p.x, y: p.y, size, font, color, rotate });
    },
    rect(u: number, v: number, rw: number, rh: number, color: Color) {
      const p = map(u, v);
      page.drawRectangle({ x: p.x, y: p.y, width: rw, height: rh, color, rotate });
    },
    line(u1: number, v1: number, u2: number, v2: number, thickness: number, color: Color) {
      page.drawLine({ start: map(u1, v1), end: map(u2, v2), thickness, color });
    },
  };
}

/** Height reserved at the top of page 1 for the masthead. */
const MASTHEAD = 118;
/** How far the (blank) top margin of the author's page 1 may tuck under the masthead. */
const MASTHEAD_OVERLAP = 28;

/**
 * Shrinks the first page's content uniformly (centred horizontally, anchored
 * at the bottom) so the masthead fits above it without covering anything.
 * Only for unrotated pages; returns false otherwise (caller falls back to
 * the running header).
 */
function fitBelowMasthead(doc: PDFDocument, page: PDFPage): boolean {
  const r = (((page.getRotation().angle ?? 0) % 360) + 360) % 360;
  if (r !== 0) return false;
  const { x: x0, y: y0, width: w, height: h } = page.getCropBox();
  if (h < MASTHEAD * 3) return false;
  // Author pages keep a blank top margin (usually ~72pt), so the content can
  // overlap the masthead area by MASTHEAD_OVERLAP without anything colliding;
  // this avoids a large empty gap under the masthead.
  const scale = (h - MASTHEAD + MASTHEAD_OVERLAP) / h;
  const e = x0 * (1 - scale) + (w - w * scale) / 2;
  const f = y0 * (1 - scale);
  try {
    page.node.normalize();
    const start = doc.context.register(
      doc.context.contentStream([pushGraphicsState(), concatTransformationMatrix(scale, 0, 0, scale, e, f)])
    );
    const end = doc.context.register(doc.context.contentStream([popGraphicsState()]));
    page.node.wrapContentStreams(start, end);
    return true;
  } catch {
    return false;
  }
}

/** Page-1 masthead: centred logo, journal name, "Article - e009 | Volume 1, Issue 2 | December 2026", rule. */
function drawMasthead(page: PDFPage, f: Fonts, meta: Meta, logo: PDFImage | undefined) {
  const v = visualPainter(page);
  const H = v.height;
  const cx = v.width / 2;
  const margin = Math.min(MARGIN_X, v.width * 0.08);
  // White band behind the masthead: hides any running header the author's
  // own page 1 carries near its top edge (same as the band on later pages).
  v.rect(0, H - 114, v.width, 114, rgb(1, 1, 1));
  let y = H - 16;

  if (logo) {
    const lh = 46;
    const lw = (logo.width / logo.height) * lh;
    y -= lh;
    page.drawImage(logo, { x: page.getCropBox().x + cx - lw / 2, y: page.getCropBox().y + y, width: lw, height: lh });
    y -= 8;
  } else {
    y -= 10;
  }

  const name = truncateToWidth(meta.journalName, f.sansBold, 16, v.width - margin * 2);
  y -= 16;
  v.text(name, cx - f.sansBold.widthOfTextAtSize(name, 16) / 2, y, f.sansBold, 16, crimson);

  const metaLine = [meta.articleLabel, meta.volumeIssue, meta.monthYear].filter(Boolean).join(" | ");
  if (metaLine) {
    y -= 15;
    v.text(metaLine, cx - f.sans.widthOfTextAtSize(metaLine, 9.5) / 2, y, f.sans, 9.5, gray);
  }
  y -= 9;
  v.line(margin, y, v.width - margin, y, 0.8, crimson);
}

/**
 * Running header on every page: "International Journal of Applied AI &
 * Computing (IJAAC)" with a rule underneath. A white band keeps it legible if
 * author content sits unusually high on the page.
 */
function drawHeader(page: PDFPage, f: Fonts, meta: Meta) {
  const v = visualPainter(page);
  const H = v.height;
  const margin = Math.min(MARGIN_X, v.width * 0.08);
  const right = v.width - margin;

  v.rect(0, H - HEADER_BAND, v.width, HEADER_BAND, rgb(1, 1, 1));
  const label = `${meta.journalName} (${JOURNAL_ABBR})`;
  const size = 9.5;
  const fitted = truncateToWidth(label, f.sansBold, size, right - margin);
  const w = f.sansBold.widthOfTextAtSize(fitted, size);
  v.text(fitted, (v.width - w) / 2, H - 22, f.sansBold, size, crimson);
  v.line(margin, H - HEADER_BAND + 2, right, H - HEADER_BAND + 2, 0.8, crimson);
}

function drawFooter(page: PDFPage, f: Fonts, meta: Meta, pageNum: number, total: number) {
  const v = visualPainter(page);
  const margin = Math.min(MARGIN_X, v.width * 0.08);
  const right = v.width - margin;

  // White band so the footer stays legible over author content that runs low.
  v.rect(0, 0, v.width, FOOTER_BAND, rgb(1, 1, 1));
  v.line(margin, FOOTER_BAND, right, FOOTER_BAND, 0.5, crimson);

  const pageLabel = `Page ${pageNum} of ${total}`;
  const pageLabelWidth = f.sansBold.widthOfTextAtSize(pageLabel, 7);
  v.text(pageLabel, right - pageLabelWidth, 19, f.sansBold, 7, crimson);

  const citation = truncateToWidth(meta.shortCitation, f.sans, 7, right - margin - pageLabelWidth - 14);
  v.text(citation, margin, 19, f.sans, 7, gray);

  const license = `${COPYRIGHT} ${meta.year} The Author(s). Open access under CC BY 4.0. Published by ${meta.publisherName}, ${PLACE_OF_PUBLICATION}.`;
  v.text(truncateToWidth(license, f.sansItalic, 6.5, right - margin - 70), margin, 9.5, f.sansItalic, 6.5, gold);
  const site = "www.ijaac.in";
  v.text(site, right - f.sans.widthOfTextAtSize(site, 6.5), 9.5, f.sans, 6.5, gray);
}
