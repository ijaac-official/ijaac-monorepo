import Link from "next/link";
import type { Issue, Submission } from "@ijaac/shared";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Chip from "@mui/material/Chip";
import Stack from "@mui/material/Stack";
import Paper from "@mui/material/Paper";
import Divider from "@mui/material/Divider";
import Button from "@mui/material/Button";
import IssueCover from "@/components/IssueCover";
import ProseText from "@/components/ProseText";
import ArticleEntry from "@/components/ArticleEntry";

// Kept local (not imported from IssueCover): IssueCover is a client module, and
// plain functions exported from a client module cannot be called on the server.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function issuePeriodLabel(issue: Issue): string {
  return issue.month && issue.month >= 1 && issue.month <= 12 ? `${MONTHS[issue.month - 1]} ${issue.year}` : String(issue.year);
}

function issueVolumeLabel(issue: Issue): string {
  return `Vol ${issue.volume}, Issue ${issue.number}`;
}

function formatDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? undefined
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Cover beside issue details, followed by the list of papers in the issue. */
export default function IssueDetailView({
  issue,
  papers,
  showArchiveLink = false,
  previousIssue,
  previousCount,
}: {
  issue: Issue;
  papers: Submission[];
  showArchiveLink?: boolean;
  previousIssue?: Issue | null;
  previousCount?: number;
}) {
  const published = formatDate(issue.publishDate);
  // Table of contents runs in article-number order (e001, e002, ...), then by date.
  const sorted = [...papers].sort(
    (a, b) =>
      (a.articleNumber ?? "~").localeCompare(b.articleNumber ?? "~", undefined, { numeric: true }) ||
      (a.publishedAt ?? "").localeCompare(b.publishedAt ?? "")
  );

  return (
    <>
      <Grid container spacing={{ xs: 3, md: 5 }} alignItems="flex-start" sx={{ mb: 5 }}>
        <Grid item xs={12} sm={5} md={4}>
          <Box sx={{ display: "flex", justifyContent: { xs: "center", sm: "flex-start" } }}>
            <IssueCover issue={issue} size="lg" />
          </Box>
        </Grid>
        <Grid item xs={12} sm={7} md={8} sx={{ minWidth: 0 }}>
          <Typography variant="overline" color="secondary.dark">
            {issueVolumeLabel(issue)}
          </Typography>
          <Typography variant="h4" component="h2" gutterBottom>
            {issue.title ?? `Volume ${issue.volume}, Issue ${issue.number}`}
          </Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
            <Chip label={issuePeriodLabel(issue)} size="small" color="primary" />
            {issue.isCurrent && <Chip label="Current Issue" size="small" color="secondary" />}
            {issue.isCurrent && <Chip label="In progress - accepting submissions" size="small" variant="outlined" color="success" />}
            <Chip label={`${papers.length} article${papers.length === 1 ? "" : "s"}`} size="small" variant="outlined" />
          </Stack>
          {published && !issue.isCurrent && (
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Published {published}
            </Typography>
          )}
          {issue.isCurrent && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: "65ch" }}>
              IJAAC publishes continuously: accepted articles are added to the current issue as soon as they are
              ready, and the issue closes at the end of the month.
            </Typography>
          )}
          {issue.description && (
            <ProseText text={issue.description} sx={{ mt: 2 }} />
          )}
          {showArchiveLink && (
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 3 }}>
              <Button component={Link} href="/archives" variant="outlined">
                Browse all issues
              </Button>
              {issue.isCurrent && (
                <Button component={Link} href="/submit-paper" variant="contained">
                  Submit to this issue
                </Button>
              )}
            </Stack>
          )}
        </Grid>
      </Grid>

      <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mb: 0.5 }}>
        <Typography variant="h5" component="h3" fontWeight={700}>
          Table of Contents
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {papers.length} article{papers.length === 1 ? "" : "s"}
        </Typography>
      </Box>
      <Divider sx={{ borderColor: "secondary.main", borderBottomWidth: 2 }} />
      {papers.length === 0 ? (
        <Typography color="text.secondary" sx={{ py: 3 }}>
          {issue.isCurrent
            ? "Articles accepted for this issue will appear here as soon as they are published."
            : "No articles have been published in this issue."}
        </Typography>
      ) : (
        <Box>
          {sorted.map((paper, i) => (
            <ArticleEntry key={paper.id} paper={paper} index={i + 1} issue={issue} />
          ))}
        </Box>
      )}

      {previousIssue && (
        <Paper
          variant="outlined"
          sx={{ mt: 5, p: { xs: 2, md: 2.5 }, display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap", justifyContent: "space-between" }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: "text.secondary" }}>
              Previous issue
            </Typography>
            <Typography fontWeight={600}>
              {previousIssue.title ?? `Volume ${previousIssue.volume}, Issue ${previousIssue.number}`} - Vol. {previousIssue.volume}, Issue{" "}
              {previousIssue.number}
              {previousCount !== undefined ? ` (${previousCount} article${previousCount === 1 ? "" : "s"})` : ""}
            </Typography>
          </Box>
          <Button component={Link} href={`/archives/${encodeURIComponent(previousIssue.id)}`} variant="outlined">
            View previous issue
          </Button>
        </Paper>
      )}
    </>
  );
}
