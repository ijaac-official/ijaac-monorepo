import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { Suspense } from "react";
import CardGridSkeleton from "@/components/CardGridSkeleton";
import Container from "@mui/material/Container";
import { countPublicPapersByIssue, listPublicIssues, listPublishedPapersPage, type PublicationSort } from "@ijaac/data-store";
import type { IssueOption } from "@/components/PublicationsList";
import PageHero from "@/components/PageHero";
import PublicationsList from "@/components/PublicationsList";

export const metadata = pageMetadata({
  title: "All Publications",
  description:
    "Search and browse all peer-reviewed, open-access articles published in the International Journal of Applied AI & Computing (IJAAC).",
  path: "/publications",
});
export const revalidate = 0;

type SearchParams = { q?: string; issue?: string; year?: string; sort?: string };

async function PublicationsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = (searchParams.q ?? "").trim().replace(/\s+/g, " ");
  const issueId = searchParams.issue?.trim() || "";
  const yearNum = Number.parseInt(searchParams.year ?? "", 10);
  const year = Number.isFinite(yearNum) && yearNum > 1900 ? yearNum : undefined;
  const sort: PublicationSort = searchParams.sort === "oldest" || searchParams.sort === "title" ? searchParams.sort : "newest";

  const [{ items, total }, issues, counts] = await Promise.all([
    listPublishedPapersPage({ offset: 0, limit: 10, query, issueId: issueId || undefined, year, sort }).catch(() => ({
      items: [],
      total: 0,
    })),
    listPublicIssues().catch(() => []),
    countPublicPapersByIssue().catch(() => ({}) as Record<string, number>),
  ]);
  const issueOptions: IssueOption[] = issues
    .filter((i) => (counts[i.id] ?? 0) > 0)
    .map((i) => ({
      id: i.id,
      volume: i.volume,
      number: i.number,
      month: i.month,
      year: i.year,
      title: i.title,
      isCurrent: i.isCurrent,
      count: counts[i.id] ?? 0,
    }));

  return (
    <>
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <PublicationsList
          key={`${query}|${issueId}|${year ?? ""}|${sort}`}
          initialItems={items}
          total={total}
          initialQuery={query}
          initialIssue={issueId}
          initialYear={year ? String(year) : ""}
          initialSort={sort}
          issues={issueOptions}
        />
      </Container>
    </>
  );
}

/** Banner renders immediately; only the S3-backed content waits behind a skeleton. */
export default function PublicationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Publications", path: "/publications" }])} />
      <PageHero
        title="All Publications"
        subtitle="Every peer-reviewed, open-access article published in IJAAC - search, filter by issue or year, and download."
        icon="publications"
      />
      <Suspense fallback={<CardGridSkeleton bare count={4} mediaHeight={120} />}>
        <PublicationsContent searchParams={searchParams}/>
      </Suspense>
    </>
  );
}
