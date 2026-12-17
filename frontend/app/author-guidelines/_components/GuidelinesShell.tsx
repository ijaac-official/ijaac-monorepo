import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import MuiLink from "@mui/material/Link";
import Link from "next/link";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PageHero from "@/components/PageHero";
import JsonLd from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";
import { PROSE_SX } from "@/lib/text";
import { GUIDELINES_TABS, type GuidelinesTabKey } from "./tabs";

/** Horizontal tab bar linking the four guideline sub-pages. Scrolls sideways on narrow screens. */
function GuidelinesTabBar({ active }: { active: GuidelinesTabKey }) {
  return (
    <Box sx={{ borderBottom: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
      <Container maxWidth="lg" sx={{ px: { xs: 0, sm: 3 } }}>
        <Box
          component="nav"
          aria-label="Author guidelines sections"
          sx={{
            maxWidth: "100%",
            overflowX: "auto",
            overscrollBehaviorX: "contain",
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          <Box component="ol" sx={{ display: "flex", listStyle: "none", m: 0, p: 0, px: { xs: 1, sm: 0 }, width: "max-content", minWidth: "100%" }}>
            {GUIDELINES_TABS.map((tab, i) => {
              const current = tab.key === active;
              return (
                <Box component="li" key={tab.key} sx={{ flexShrink: 0 }}>
                  <Box
                    component={Link}
                    href={tab.href}
                    aria-current={current ? "page" : undefined}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      px: { xs: 1.5, sm: 2.5 },
                      py: 1.75,
                      textDecoration: "none",
                      whiteSpace: "nowrap",
                      fontFamily: "var(--font-heading)",
                      fontWeight: 600,
                      fontSize: 15,
                      color: current ? "primary.main" : "text.secondary",
                      borderBottom: "3px solid",
                      borderBottomColor: current ? "secondary.main" : "transparent",
                      transition: "color 0.15s ease, border-color 0.15s ease, background-color 0.15s ease",
                      "&:hover": { color: "primary.main", bgcolor: "action.hover" },
                      "&:focus-visible": { outline: "2px solid", outlineColor: "secondary.main", outlineOffset: -2 },
                    }}
                  >
                    <Box
                      component="span"
                      aria-hidden
                      sx={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: 22,
                        height: 22,
                        borderRadius: "999px",
                        fontSize: 12,
                        fontWeight: 700,
                        bgcolor: current ? "primary.main" : "action.selected",
                        color: current ? "common.white" : "text.secondary",
                      }}
                    >
                      {i + 1}
                    </Box>
                    {tab.label}
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

function NextLink({ label, href }: { label: string; href: string }) {
  return (
    <Box
      component={Link}
      href={href}
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        mt: 2,
        p: { xs: 2.5, md: 3 },
        border: "1px solid",
        borderColor: "divider",
        borderLeft: "4px solid",
        borderLeftColor: "primary.main",
        textDecoration: "none",
        color: "text.primary",
        transition: "border-color 0.15s ease, background-color 0.15s ease",
        "&:hover": { bgcolor: "action.hover", borderLeftColor: "secondary.main" },
        "&:hover .next-arrow": { transform: "translateX(4px)" },
      }}
    >
      <Box>
        <Typography variant="overline" color="text.secondary" sx={{ display: "block", lineHeight: 1.6 }}>
          Next
        </Typography>
        <Typography variant="h6" component="span" color="primary.main">
          {label}
        </Typography>
      </Box>
      <ArrowForwardIcon className="next-arrow" color="primary" sx={{ transition: "transform 0.15s ease" }} />
    </Box>
  );
}

export default function GuidelinesShell({
  active,
  toc,
  children,
  next,
  after,
}: {
  active: GuidelinesTabKey;
  /** [anchor id, label] for the sections on this page. */
  toc: [string, string][];
  children: React.ReactNode;
  /** Overrides the default "next tab" link; pass null to hide it. */
  next?: { label: string; href: string } | null;
  /** Rendered after the prose, before the next link (for example a call to action). */
  after?: React.ReactNode;
}) {
  const index = GUIDELINES_TABS.findIndex((t) => t.key === active);
  const tab = GUIDELINES_TABS[index];
  const nextTab = GUIDELINES_TABS[index + 1];
  const nextLink =
    next !== undefined ? next : nextTab ? { label: nextTab.label, href: nextTab.href } : null;

  const crumbs = [{ name: "Author Guidelines", path: "/author-guidelines" }];
  if (tab.href !== "/author-guidelines") crumbs.push({ name: tab.label, path: tab.href });

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageHero title="Author Guidelines" subtitle={tab.subtitle} icon="guidelines" />
      <GuidelinesTabBar active={active} />
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Grid container spacing={{ xs: 4, md: 6 }}>
          <Grid item xs={12} md={3} sx={{ display: { xs: "none", md: "block" } }}>
            <Box component="nav" aria-label="On this page" sx={{ position: "sticky", top: 96 }}>
              <Typography variant="overline" color="text.secondary">
                On this page
              </Typography>
              <Stack spacing={0.75} sx={{ mt: 1, pl: 1.5, borderLeft: "2px solid", borderColor: "divider" }}>
                {toc.map(([id, label]) => (
                  <MuiLink key={id} href={`#${id}`} variant="body2" color="text.primary">
                    {label}
                  </MuiLink>
                ))}
              </Stack>
            </Box>
          </Grid>

          <Grid item xs={12} md={9} sx={{ minWidth: 0 }}>
            <Typography variant="overline" color="secondary.dark" sx={{ display: "block", mb: 1 }}>
              Step {index + 1} of {GUIDELINES_TABS.length} - {tab.label}
            </Typography>
            <Box lang="en" sx={PROSE_SX}>
              {children}
            </Box>
            {after}
            {nextLink && <NextLink label={nextLink.label} href={nextLink.href} />}
          </Grid>
        </Grid>
      </Container>
    </>
  );
}
