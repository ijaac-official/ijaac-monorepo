import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { cache, type ReactNode } from "react";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import VerifiedIcon from "@mui/icons-material/Verified";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import CardMembershipOutlinedIcon from "@mui/icons-material/CardMembershipOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import { isApprovedReviewer } from "@ijaac/shared";
import type { EditorialBoardMember, Reviewer } from "@ijaac/shared";
import { countCompletedReviews, getEditorialBoardMember, listReviewers } from "@ijaac/data-store";
import AcademicLinkButton from "@/components/AcademicLinkButton";
import { academicLinks, interestTags, lineItems, orcidUrl } from "@/lib/academic";
import JsonLd from "@/components/JsonLd";
import { JUSTIFIED_SX, bioParagraphs, bioText } from "@/lib/text";
import { ORGANIZATION_ID, absoluteUrl, breadcrumbJsonLd, clip, pageMetadata } from "@/lib/seo";

export const revalidate = 0;

const ROLE_LABELS: Record<string, string> = {
  EDITOR_IN_CHIEF: "Editor-in-Chief",
  ASSOCIATE_EDITOR: "Associate Editor",
  MEMBER: "Editorial Board Member",
  ADVISORY_BOARD: "Advisory Board Member",
};

const getPublicMember = cache(async (id: string): Promise<EditorialBoardMember | null> => {
  const m = await getEditorialBoardMember(id).catch(() => null);
  return m && m.isActive ? m : null;
});

/** The member's reviewer profile, if they are also an approved, active reviewer. */
async function linkedReviewer(m: EditorialBoardMember): Promise<Reviewer | null> {
  const reviewers = await listReviewers().catch(() => []);
  const email = m.email?.toLowerCase();
  return (
    reviewers.find(
      (r) =>
        r.isActive &&
        isApprovedReviewer(r) &&
        (r.sourceBoardMemberId === m.id || (!!email && r.email?.toLowerCase() === email))
    ) ?? null
  );
}

const hasRealPhoto = (url?: string) => !!url && !url.includes("placehold.co");

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const m = await getPublicMember(params.id);
  if (!m) return { title: "Editor not found", robots: { index: false } };
  const role = ROLE_LABELS[m.role] ?? "Editorial Board";
  const where = [m.designation, m.affiliation].filter(Boolean).join(", ");
  const meta = pageMetadata({
    title: `${m.name} - ${role}`,
    description: clip(
      `${m.name}${where ? `, ${where}` : ""}, serves as ${role} of the International Journal of Applied AI & Computing (IJAAC).`
    ),
    path: `/editorial-board/${encodeURIComponent(m.id)}`,
    ogType: "profile",
  });
  return hasRealPhoto(m.photoUrl)
    ? { ...meta, openGraph: { ...meta.openGraph, images: [{ url: m.photoUrl, alt: m.name }] } }
    : meta;
}

function personJsonLd(m: EditorialBoardMember, role: string) {
  const url = absoluteUrl(`/editorial-board/${encodeURIComponent(m.id)}`);
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${url}#person`,
    name: m.name,
    url,
    ...(hasRealPhoto(m.photoUrl) ? { image: m.photoUrl } : {}),
    jobTitle: m.designation || role,
    ...(m.affiliation
      ? { affiliation: { "@type": "Organization", name: [m.department, m.affiliation].filter(Boolean).join(", ") } }
      : {}),
    ...(m.qualification
      ? {
          hasCredential: {
            "@type": "EducationalOccupationalCredential",
            name: m.qualification,
            ...(m.qualificationInstitution ? { recognizedBy: { "@type": "CollegeOrUniversity", name: m.qualificationInstitution } } : {}),
          },
        }
      : {}),
    ...((): { knowsAbout?: string[] } => {
      const topics = [...new Set([m.specialization?.trim(), ...interestTags(m.researchInterests)].filter(Boolean) as string[])];
      return topics.length ? { knowsAbout: topics } : {};
    })(),
    ...(m.address ? { workLocation: { "@type": "Place", address: m.address } } : {}),
    ...(m.bio ? { description: clip(m.bio, 300) } : {}),
    ...((): { sameAs?: string[]; identifier?: object } => {
      const links = academicLinks(m).map((l) => l.href);
      const orcid = orcidUrl(m.orcid);
      return {
        ...(links.length ? { sameAs: links } : {}),
        ...(orcid ? { identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: orcid } } : {}),
      };
    })(),
    memberOf: { "@id": ORGANIZATION_ID },
  };
}

type Section = { id: string; title: string; content: ReactNode };

/** Section heading: gold index number + title + hairline rule. */
function SectionHeader({ index, title }: { index: number; title: string }) {
  return (
    <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, mb: 2.5 }}>
      <Typography
        component="span"
        aria-hidden
        sx={{ fontFamily: "var(--font-heading, inherit)", fontWeight: 700, fontSize: 15, color: "secondary.dark", letterSpacing: 1 }}
      >
        {String(index).padStart(2, "0")}
      </Typography>
      <Typography variant="h5" component="h2" sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
        {title}
      </Typography>
      <Box aria-hidden sx={{ flexGrow: 1, height: "1px", bgcolor: "divider", alignSelf: "center" }} />
    </Box>
  );
}

function IconList({ items, icon }: { items: string[]; icon: ReactNode }) {
  return (
    <Box component="ul" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 1.5 }}>
      {items.map((item, i) => (
        <Box component="li" key={i} sx={{ display: "grid", gridTemplateColumns: "34px minmax(0, 1fr)", gap: 1.5, alignItems: "start" }}>
          <Box
            aria-hidden
            sx={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              bgcolor: "rgba(212, 160, 23, 0.14)",
              color: "secondary.dark",
              "& svg": { fontSize: 18 },
            }}
          >
            {icon}
          </Box>
          <Typography variant="body1" sx={{ lineHeight: 1.6, pt: 0.6, overflowWrap: "anywhere" }}>
            {item}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function PublicationList({ items }: { items: string[] }) {
  return (
    <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gap: 0 }}>
      {items.map((item, i) => (
        <Box
          component="li"
          key={i}
          sx={{
            display: "grid",
            gridTemplateColumns: "40px minmax(0, 1fr)",
            gap: 1.5,
            py: 1.75,
            borderTop: i ? "1px solid" : "none",
            borderColor: "divider",
          }}
        >
          <Typography
            component="span"
            aria-hidden
            sx={{ fontWeight: 700, color: "primary.main", fontSize: 14, pt: 0.25, fontVariantNumeric: "tabular-nums" }}
          >
            [{i + 1}]
          </Typography>
          <Typography variant="body1" sx={{ lineHeight: 1.65, overflowWrap: "anywhere" }}>
            {item}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function SideCard({ title, children, accent = false }: { title: string; children: ReactNode; accent?: boolean }) {
  return (
    <Paper
      variant="outlined"
      sx={{ p: 3, borderRadius: 2, ...(accent && { borderTop: "3px solid", borderTopColor: "secondary.main" }) }}
    >
      <Typography
        component="h2"
        sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "text.secondary", mb: 2 }}
      >
        {title}
      </Typography>
      {children}
    </Paper>
  );
}

export default async function EditorProfilePage({ params }: { params: { id: string } }) {
  const member = await getPublicMember(params.id);
  if (!member) notFound();

  const role = ROLE_LABELS[member.role] ?? "Editorial Board";
  const reviewer = await linkedReviewer(member);
  const reviews = reviewer ? (await countCompletedReviews().catch(() => ({} as Record<string, number>)))[reviewer.id] ?? 0 : 0;
  const since = new Date(member.createdAt).getFullYear();
  const path = `/editorial-board/${encodeURIComponent(member.id)}`;
  const name = bioText(member.name) || member.name;
  const position = [member.designation, member.department].map((p) => bioText(p)).filter(Boolean).join(", ");
  const institution = bioText([member.affiliation, member.country].filter(Boolean).join(", "));

  const links = academicLinks(member);
  const interests = interestTags(member.researchInterests);
  const publications = lineItems(member.publications);
  const awards = lineItems(member.awards);
  const memberships = lineItems(member.memberships);
  const paragraphs = bioParagraphs(member.bio);

  const facts = [
    { label: "Role at IJAAC", value: role },
    { label: "On the board since", value: String(since) },
    ...(reviewer ? [{ label: "Reviews completed", value: String(reviews) }] : []),
    ...(member.qualification ? [{ label: "Qualification", value: bioText(member.qualification) }] : []),
  ];

  const details = [
    { label: "Qualification", value: member.qualification },
    { label: "Awarded by", value: member.qualificationInstitution },
    { label: "Specialization", value: member.specialization },
    { label: "Department", value: member.department },
    { label: "Institution", value: member.affiliation },
    { label: "Address", value: member.address },
  ]
    .map((r) => ({ ...r, value: bioText(r.value) }))
    .filter((r) => r.value);

  const sections: Section[] = [
    {
      id: "about",
      title: "About",
      content: (
        <Box lang="en">
          {(paragraphs.length
            ? paragraphs
            : [`${name} serves as ${role} of the International Journal of Applied AI & Computing, helping uphold the journal's editorial and peer-review standards.`]
          ).map((para, i, all) => (
            <Typography
              key={i}
              variant="body1"
              color={paragraphs.length ? "text.primary" : "text.secondary"}
              sx={{ ...JUSTIFIED_SX, maxWidth: "none", lineHeight: 1.75, mb: i < all.length - 1 ? 2 : 0 }}
            >
              {para}
            </Typography>
          ))}
        </Box>
      ),
    },
    ...(interests.length
      ? [
          {
            id: "research-interests",
            title: "Research Interests",
            content: (
              <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
                {interests.map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    variant="outlined"
                    sx={{
                      borderRadius: "999px",
                      borderColor: "rgba(122,31,43,0.35)",
                      bgcolor: "rgba(122,31,43,0.04)",
                      color: "primary.dark",
                      fontWeight: 500,
                      height: "auto",
                      py: 0.75,
                      maxWidth: "100%",
                      "& .MuiChip-label": { whiteSpace: "normal" },
                    }}
                  />
                ))}
              </Stack>
            ),
          },
        ]
      : []),
    ...(publications.length
      ? [{ id: "publications", title: "Publications & Research", content: <PublicationList items={publications} /> }]
      : []),
    ...(awards.length
      ? [{ id: "awards", title: "Awards & Recognition", content: <IconList items={awards} icon={<EmojiEventsOutlinedIcon />} /> }]
      : []),
    ...(memberships.length
      ? [
          {
            id: "memberships",
            title: "Professional Memberships",
            content: <IconList items={memberships} icon={<CardMembershipOutlinedIcon />} />,
          },
        ]
      : []),
  ];

  return (
    <>
      <JsonLd
        data={[
          personJsonLd(member, role),
          breadcrumbJsonLd([
            { name: "Editorial Board", path: "/editorial-board" },
            { name: member.name, path },
          ]),
        ]}
      />

      {/* Header */}
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          color: "white",
          background: "linear-gradient(120deg, #3f0c12 0%, #6e1a26 50%, #8f2a37 100%)",
          pt: { xs: 3, md: 5 },
          pb: { xs: 9, md: 11 },
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            opacity: 0.14,
            backgroundImage: "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1.2px)",
            backgroundSize: "22px 22px",
            maskImage: "linear-gradient(90deg, transparent 10%, black 70%)",
            WebkitMaskImage: "linear-gradient(90deg, transparent 10%, black 70%)",
          }}
        />
        <Box aria-hidden sx={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, bgcolor: "secondary.main" }} />
        <Container maxWidth="lg" sx={{ position: "relative" }}>
          <Button
            component={Link}
            href="/editorial-board"
            startIcon={<ArrowBackIcon />}
            sx={{ color: "rgba(255,255,255,0.85)", mb: { xs: 2.5, md: 3.5 }, px: 0, "&:hover": { boxShadow: "none", color: "#fff" } }}
          >
            Editorial Board
          </Button>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 2.5, sm: 4 }} alignItems={{ sm: "center" }}>
            <Box sx={{ position: "relative", flexShrink: 0, alignSelf: { xs: "flex-start", sm: "center" } }}>
              <Avatar
                src={member.photoUrl}
                alt={name}
                sx={{
                  width: { xs: 116, md: 156 },
                  height: { xs: 116, md: 156 },
                  border: "4px solid",
                  borderColor: "rgba(255,255,255,0.95)",
                  boxShadow: "0 0 0 3px #d4a017, 0 12px 32px rgba(0,0,0,0.35)",
                }}
              />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Chip
                icon={<VerifiedIcon sx={{ color: "inherit !important" }} />}
                label={role}
                size="small"
                sx={{ bgcolor: "secondary.main", color: "secondary.contrastText", fontWeight: 700, mb: 1.5, maxWidth: "100%" }}
              />
              <Typography
                variant="h3"
                component="h1"
                sx={{ fontSize: { xs: 28, md: 40 }, fontWeight: 700, lineHeight: 1.15, overflowWrap: "anywhere" }}
              >
                {name}
              </Typography>
              {position && (
                <Typography sx={{ mt: 1, fontSize: { xs: 16, md: 18 }, opacity: 0.95, lineHeight: 1.45 }}>{position}</Typography>
              )}
              {institution && (
                <Stack direction="row" spacing={0.75} alignItems="flex-start" sx={{ mt: 0.75, opacity: 0.85 }}>
                  <AccountBalanceOutlinedIcon sx={{ fontSize: 18, mt: "2px" }} />
                  <Typography variant="body2" sx={{ fontSize: 15 }}>
                    {institution}
                  </Typography>
                </Stack>
              )}
            </Box>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: { xs: -6, md: -7 }, pb: 8, position: "relative" }}>
        {/* Key facts strip */}
        <Paper
          elevation={3}
          sx={{
            borderRadius: 2,
            mb: 4,
            display: "grid",
            gridTemplateColumns: { xs: "1fr 1fr", md: `repeat(${facts.length}, minmax(0, 1fr))` },
            overflow: "hidden",
          }}
        >
          {facts.map((f, i) => (
            <Box
              key={f.label}
              sx={{
                p: { xs: 2, md: 2.5 },
                minWidth: 0,
                borderLeft: { md: i ? "1px solid" : "none" },
                borderTop: { xs: i >= 2 ? "1px solid" : "none", md: "none" },
                borderRight: { xs: i % 2 === 0 ? "1px solid" : "none", md: "none" },
                borderColor: { xs: "divider", md: "divider" },
                ...(facts.length % 2 === 1 && i === facts.length - 1 && { gridColumn: { xs: "1 / -1", md: "auto" }, borderRight: { xs: "none" } }),
              }}
            >
              <Typography sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: "text.secondary" }}>
                {f.label}
              </Typography>
              <Typography sx={{ mt: 0.5, fontWeight: 700, fontSize: { xs: 15, md: 17 }, color: "primary.main", lineHeight: 1.3, overflowWrap: "anywhere" }}>
                {f.value}
              </Typography>
            </Box>
          ))}
        </Paper>

        <Grid container spacing={4}>
          <Grid item xs={12} md={8} sx={{ minWidth: 0 }}>
            {sections.length > 1 && (
              <Box component="nav" aria-label="Profile sections" sx={{ mb: 3, display: "flex", flexWrap: "wrap", gap: 1 }}>
                {sections.map((sec) => (
                  <Box
                    key={sec.id}
                    component="a"
                    href={`#${sec.id}`}
                    sx={{
                      px: 1.75,
                      py: 0.75,
                      borderRadius: "999px",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "primary.main",
                      textDecoration: "none",
                      border: "1px solid",
                      borderColor: "rgba(122,31,43,0.25)",
                      bgcolor: "background.paper",
                      transition: "background-color 0.15s, color 0.15s",
                      "@media (hover: hover)": { "&:hover": { bgcolor: "primary.main", color: "#fff" } },
                    }}
                  >
                    {sec.title}
                  </Box>
                ))}
              </Box>
            )}
            <Stack spacing={3}>
              {sections.map((sec, i) => (
                <Paper
                  key={sec.id}
                  id={sec.id}
                  component="section"
                  variant="outlined"
                  sx={{ p: { xs: 2.5, sm: 3, md: 4 }, borderRadius: 2, scrollMarginTop: 88 }}
                >
                  <SectionHeader index={i + 1} title={sec.title} />
                  {sec.content}
                </Paper>
              ))}
            </Stack>
          </Grid>

          <Grid item xs={12} md={4} sx={{ minWidth: 0 }}>
            <Stack spacing={3} sx={{ position: { md: "sticky" }, top: { md: 88 } }}>
              {links.length > 0 && (
                <SideCard title="Academic Profiles">
                  <Box sx={{ display: "grid", gap: 1 }}>
                    {links.map((l) => (
                      <AcademicLinkButton key={l.kind} link={l} />
                    ))}
                  </Box>
                </SideCard>
              )}

              {(details.length > 0 || member.email) && (
                <SideCard title="Profile Details">
                  <Box component="dl" sx={{ m: 0, display: "grid", gap: 1.5 }}>
                    {details.map((d) => (
                      <Box key={d.label} sx={{ minWidth: 0 }}>
                        <Typography component="dt" sx={{ fontSize: 12, fontWeight: 700, color: "primary.main" }}>
                          {d.label}
                        </Typography>
                        <Typography component="dd" variant="body2" sx={{ m: 0, lineHeight: 1.55, overflowWrap: "anywhere" }}>
                          {d.value}
                        </Typography>
                      </Box>
                    ))}
                    {member.email && (
                      <Box sx={{ minWidth: 0 }}>
                        <Typography component="dt" sx={{ fontSize: 12, fontWeight: 700, color: "primary.main" }}>
                          Email
                        </Typography>
                        <Typography
                          component="dd"
                          variant="body2"
                          sx={{ m: 0, display: "flex", alignItems: "center", gap: 0.75, overflowWrap: "anywhere" }}
                        >
                          <MailOutlineIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                          <Box component="a" href={`mailto:${member.email}`} sx={{ color: "inherit" }}>
                            {member.email}
                          </Box>
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </SideCard>
              )}

              {reviewer && (
                <SideCard title="Also an IJAAC Reviewer">
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <FactCheckOutlinedIcon sx={{ color: "primary.main" }} />
                    <Button
                      component={Link}
                      href={`/reviewers/${encodeURIComponent(reviewer.id)}`}
                      endIcon={<ArrowForwardIcon />}
                      sx={{ px: 0 }}
                    >
                      View reviewer profile
                    </Button>
                  </Stack>
                </SideCard>
              )}

              <SideCard title="Publish with IJAAC" accent>
                <Typography variant="body2" color="text.secondary" sx={{ ...JUSTIFIED_SX, mb: 2 }}>
                  Submit your research in applied AI and computing for peer review by our editorial board.
                </Typography>
                <Button component={Link} href="/submit-paper" variant="contained" fullWidth>
                  Submit a Paper
                </Button>
              </SideCard>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}
