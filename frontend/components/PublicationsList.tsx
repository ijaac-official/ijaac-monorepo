"use client";

import * as React from "react";
import type { Submission } from "@ijaac/shared";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import CircularProgress from "@mui/material/CircularProgress";
import ArticleEntry from "@/components/ArticleEntry";

const PAGE_SIZE = 10;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export interface IssueOption {
  id: string;
  volume: string;
  number: string;
  month?: number;
  year: number;
  title?: string;
  isCurrent: boolean;
  count: number;
}

type Filters = { q: string; issue: string; year: string; sort: string };

function issueOptionLabel(i: IssueOption): string {
  const when = i.month && i.month >= 1 && i.month <= 12 ? `${MONTHS[i.month - 1]} ${i.year}` : String(i.year);
  return `Vol. ${i.volume}, Issue ${i.number} - ${when}${i.isCurrent ? " (current)" : ""}`;
}

function buildQuery(f: Filters, offset: number): string {
  const p = new URLSearchParams({ offset: String(offset), limit: String(PAGE_SIZE) });
  if (f.q) p.set("q", f.q);
  if (f.issue) p.set("issue", f.issue);
  if (f.year) p.set("year", f.year);
  if (f.sort && f.sort !== "newest") p.set("sort", f.sort);
  return p.toString();
}

/** Keep the address bar shareable without a server round-trip. */
function syncUrl(f: Filters) {
  try {
    const url = new URL(window.location.href);
    for (const [key, value] of [
      ["q", f.q],
      ["issue", f.issue],
      ["year", f.year],
      ["sort", f.sort === "newest" ? "" : f.sort],
    ] as const) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url.toString());
  } catch {
    // ignore
  }
}

export default function PublicationsList({
  initialItems,
  total,
  initialQuery = "",
  initialIssue = "",
  initialYear = "",
  initialSort = "newest",
  issues = [],
}: {
  initialItems: Submission[];
  total: number;
  initialQuery?: string;
  initialIssue?: string;
  initialYear?: string;
  initialSort?: string;
  issues?: IssueOption[];
}) {
  const [items, setItems] = React.useState(initialItems);
  const [currentTotal, setCurrentTotal] = React.useState(total);
  const [query, setQuery] = React.useState(initialQuery);
  const [filters, setFilters] = React.useState<Filters>({
    q: initialQuery.trim(),
    issue: initialIssue,
    year: initialYear,
    sort: initialSort,
  });
  const [loading, setLoading] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const issueById = React.useMemo(() => new Map(issues.map((i) => [i.id, i])), [issues]);
  const years = React.useMemo(() => [...new Set(issues.map((i) => i.year))].sort((a, b) => b - a), [issues]);

  const apply = async (next: Filters) => {
    setSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/publications?${buildQuery(next, 0)}`);
      if (!res.ok) throw new Error("Could not load publications");
      const body = await res.json();
      setItems(body.items);
      setCurrentTotal(body.total);
      setFilters(next);
      syncUrl(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load publications");
    } finally {
      setSearching(false);
    }
  };

  const loadMore = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/publications?${buildQuery(filters, items.length)}`);
      if (!res.ok) throw new Error("Could not load more publications");
      const body = await res.json();
      setItems((prev) => [...prev, ...body.items]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load more publications");
    } finally {
      setLoading(false);
    }
  };

  const runSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    void apply({ ...filters, q: query.trim() });
  };

  const hasFilters = !!(filters.q || filters.issue || filters.year || filters.sort !== "newest");
  const activeIssue = filters.issue ? issueById.get(filters.issue) : undefined;
  const summary = [
    filters.q && `matching "${filters.q}"`,
    activeIssue && `in ${issueOptionLabel(activeIssue).replace(" (current)", "")}`,
    filters.year && !activeIssue && `published in ${filters.year}`,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "280px minmax(0, 1fr)" },
        gap: { xs: 3, md: 5 },
        alignItems: "start",
      }}
    >
      {/* Refine panel */}
      <Paper
        component="aside"
        aria-label="Refine results"
        variant="outlined"
        sx={{ p: 2.5, position: { md: "sticky" }, top: { md: 88 }, display: "grid", gap: 2 }}
      >
        <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "text.secondary" }}>
          Refine results
        </Typography>
        <Box component="form" onSubmit={runSearch}>
          <TextField
            fullWidth
            size="small"
            label="Search"
            placeholder="Title, keyword or author"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton type="submit" aria-label="Search" size="small" disabled={searching}>
                    {searching ? <CircularProgress size={16} /> : <SearchIcon fontSize="small" />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />
        </Box>
        <TextField
          select
          size="small"
          label="Issue"
          InputLabelProps={{ shrink: true }}
          SelectProps={{ displayEmpty: true }}
          value={filters.issue}
          onChange={(e) => void apply({ ...filters, issue: e.target.value, year: e.target.value ? "" : filters.year })}
          fullWidth
        >
          <MenuItem value="">All issues</MenuItem>
          {issues.map((i) => (
            <MenuItem key={i.id} value={i.id}>
              {issueOptionLabel(i)} ({i.count})
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Year"
          InputLabelProps={{ shrink: true }}
          SelectProps={{ displayEmpty: true }}
          value={filters.year}
          onChange={(e) => void apply({ ...filters, year: e.target.value, issue: e.target.value ? "" : filters.issue })}
          fullWidth
        >
          <MenuItem value="">All years</MenuItem>
          {years.map((y) => (
            <MenuItem key={y} value={String(y)}>
              {y}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Sort by"
          value={filters.sort}
          onChange={(e) => void apply({ ...filters, sort: e.target.value })}
          fullWidth
        >
          <MenuItem value="newest">Newest first</MenuItem>
          <MenuItem value="oldest">Oldest first</MenuItem>
          <MenuItem value="title">Title (A-Z)</MenuItem>
        </TextField>
        {hasFilters && (
          <Button
            size="small"
            startIcon={<CloseIcon />}
            onClick={() => {
              setQuery("");
              void apply({ q: "", issue: "", year: "", sort: "newest" });
            }}
            sx={{ justifySelf: "start", px: 0.5 }}
          >
            Clear all filters
          </Button>
        )}
      </Paper>

      {/* Results */}
      <Box sx={{ minWidth: 0, opacity: searching ? 0.55 : 1, transition: "opacity 0.15s" }} aria-busy={searching}>
        <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
          <Typography variant="h5" component="h2" fontWeight={700}>
            {hasFilters && (filters.q || filters.issue || filters.year) ? "Search results" : "All articles"}
          </Typography>
          <Typography variant="body2" color="text.secondary" role="status">
            {currentTotal} article{currentTotal === 1 ? "" : "s"}
            {summary ? ` ${summary}` : ""}
          </Typography>
        </Box>
        <Box sx={{ height: 2, bgcolor: "secondary.main", mt: 1 }} />

        {items.map((paper) => (
          <ArticleEntry key={paper.id} paper={paper} issue={paper.issueId ? issueById.get(paper.issueId) : undefined} />
        ))}

        {items.length === 0 && !searching && (
          <Typography color="text.secondary" sx={{ py: 4 }}>
            {hasFilters ? "No articles match these filters." : "No publications yet."}
          </Typography>
        )}

        {error && (
          <Typography color="error" variant="body2" sx={{ mt: 2 }}>
            {error}
          </Typography>
        )}

        {items.length < currentTotal && (
          <Box sx={{ textAlign: "center", mt: 4 }}>
            <Button
              variant="outlined"
              onClick={loadMore}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={16} /> : undefined}
            >
              {loading ? "Loading..." : `Load more (${currentTotal - items.length} remaining)`}
            </Button>
          </Box>
        )}
      </Box>
    </Box>
  );
}
