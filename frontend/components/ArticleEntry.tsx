import Link from "next/link";
import type { Submission } from "@ijaac/shared";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import AuthorNames from "@/components/AuthorNames";
import KeywordChips from "@/components/KeywordChips";
import { JUSTIFIED_SX, bioText } from "@/lib/text";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? undefined
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** "PDF" / "DOCX" from the stored file name, for the download link label. */
function fileLabel(paper: Submission): string {
  // A typeset (or editor-supplied final) PDF is what readers get when present.
  if (paper.publishedFileKey || paper.finalPdfKey) return "PDF";
  const ext = paper.fileName?.split(".").pop()?.toLowerCase();
  if (ext === "pdf" || paper.fileType === "application/pdf") return "PDF";
  if (ext === "docx" || ext === "doc") return ext.toUpperCase();
  return "Full text";
}

/** Standard citation line: "IJAAC, Vol. 1, Issue 1 (Nov 2026), Article e002" */
export function citationLine(paper: Submission, issue?: { month?: number; year: number } | null): string | undefined {
  const parts: string[] = [];
  if (paper.volume) parts.push(`Vol. ${paper.volume}`);
  if (paper.issueNumber) {
    const when =
      issue?.month && issue.month >= 1 && issue.month <= 12 ? ` (${MONTHS_SHORT[issue.month - 1]} ${issue.year})` : "";
    parts.push(`Issue ${paper.issueNumber}${when}`);
  }
  if (paper.articleNumber) parts.push(`Article ${paper.articleNumber}`);
  return parts.length ? `IJAAC, ${parts.join(", ")}` : undefined;
}

const actionSx = {
  display: "inline-flex",
  alignItems: "center",
  gap: 0.5,
  fontSize: 13,
  fontWeight: 600,
  color: "primary.main",
  textDecoration: "none",
  cursor: "pointer",
  "& svg": { fontSize: 17 },
  "&:hover, &:focus-visible": { textDecoration: "underline", textUnderlineOffset: "0.2em" },
} as const;

/**
 * One article in a journal-style listing: access badge, article number and
 * date, title, authors, citation line, keywords, then Abstract / Full text /
 * download actions. The abstract uses native <details> so it works without JS.
 */
export default function ArticleEntry({
  paper,
  index,
  issue,
  showCitation = true,
}: {
  paper: Submission;
  /** 1-based position, shown in tables of contents */
  index?: number;
  issue?: { month?: number; year: number } | null;
  showCitation?: boolean;
}) {
  const published = formatDate(paper.publishedAt);
  const citation = showCitation ? citationLine(paper, issue) : undefined;
  const href = `/publications/${encodeURIComponent(paper.id)}`;

  return (
    <Box
      component="article"
      sx={{
        display: "grid",
        gridTemplateColumns: index ? { xs: "1fr", sm: "44px minmax(0, 1fr)" } : "minmax(0, 1fr)",
        gap: { sm: 1.5 },
        py: 2.5,
        borderBottom: "1px solid",
        borderColor: "divider",
        minWidth: 0,
      }}
    >
      {index !== undefined && (
        <Typography
          aria-hidden
          sx={{
            display: { xs: "none", sm: "block" },
            fontWeight: 700,
            fontSize: 20,
            color: "rgba(122,31,43,0.35)",
            lineHeight: 1.3,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {String(index).padStart(2, "0")}
        </Typography>
      )}
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 1.25, rowGap: 0.5, mb: 0.75 }}>
          <Box
            component="span"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.4,
              px: 0.9,
              py: 0.15,
              borderRadius: "999px",
              bgcolor: "rgba(46, 125, 50, 0.1)",
              color: "#2e7d32",
              fontSize: 11.5,
              fontWeight: 700,
              letterSpacing: 0.2,
            }}
          >
            <LockOpenOutlinedIcon sx={{ fontSize: 13 }} /> Open Access
          </Box>
          {paper.articleNumber && (
            <Typography component="span" sx={{ fontSize: 12.5, fontWeight: 600, color: "text.secondary" }}>
              Article {paper.articleNumber}
            </Typography>
          )}
          {published && (
            <Typography component="span" sx={{ fontSize: 12.5, color: "text.secondary" }}>
              Published {published}
            </Typography>
          )}
        </Box>

        <Typography component="h3" sx={{ fontSize: { xs: 17, md: 18 }, fontWeight: 650, lineHeight: 1.4, mb: 0.5 }}>
          <Box
            component={Link}
            href={href}
            sx={{
              color: "text.primary",
              textDecoration: "none",
              transition: "color 0.15s",
              "&:hover, &:focus-visible": { color: "primary.main", textDecoration: "underline", textUnderlineOffset: "0.18em" },
            }}
          >
            {paper.title}
          </Box>
        </Typography>

        <AuthorNames authors={paper.authors} correspondingEmail={paper.correspondingEmail} />

        {citation && (
          <Typography sx={{ mt: 0.5, fontSize: 13, fontStyle: "italic", color: "text.secondary" }}>{citation}</Typography>
        )}

        {paper.keywords.length > 0 && (
          <Box sx={{ mt: 1.25 }}>
            <KeywordChips keywords={paper.keywords} max={5} />
          </Box>
        )}

        <Box
          component="details"
          sx={{
            mt: 1.25,
            "& > summary": { listStyle: "none" },
            "& > summary::-webkit-details-marker": { display: "none" },
            "&[open] .abstract-chevron": { transform: "rotate(180deg)" },
          }}
        >
          <Box component="summary" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 2.5 }}>
            {paper.abstract && (
              <Box component="span" sx={actionSx}>
                Abstract <ExpandMoreIcon className="abstract-chevron" sx={{ transition: "transform 0.2s" }} />
              </Box>
            )}
            <Box component={Link} href={href} sx={actionSx}>
              <ArticleOutlinedIcon /> Full text
            </Box>
            <Box
              component="a"
              href={`/article/view/${encodeURIComponent(paper.id)}`}
              target="_blank"
              rel="noopener noreferrer"
              sx={actionSx}
            >
              <FileDownloadOutlinedIcon /> {fileLabel(paper)}
            </Box>
          </Box>
          {paper.abstract && (
            <Typography
              variant="body2"
              color="text.secondary"
              lang="en"
              sx={{
                ...JUSTIFIED_SX,
                maxWidth: "none",
                mt: 1.5,
                p: 2,
                bgcolor: "rgba(122,31,43,0.03)",
                borderLeft: "3px solid",
                borderColor: "secondary.main",
                lineHeight: 1.65,
              }}
            >
              {bioText(paper.abstract)}
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
}
