import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import PageHero from "@/components/PageHero";
import JsonLd from "@/components/JsonLd";
import JoinApplicationForm from "@/components/JoinApplicationForm";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Join IJAAC - Editorial Board & Reviewer Applications",
  description:
    "Apply to join the Editorial Board or the Reviewer Panel of the International Journal of Applied AI & Computing (IJAAC).",
  path: "/editorial-board/join",
});

const STEPS = [
  "Submit the application with your academic details.",
  "The editors review your record against the journal's scope.",
  "You receive the decision by email, usually within 7 working days.",
  "On approval, your profile is published on the IJAAC website.",
];

const LOOK_FOR = [
  "A doctorate or equivalent research experience in AI, computing or a related field",
  "A record of peer-reviewed publications",
  "Commitment to timely, ethical and confidential peer review",
  "An active institutional or academic profile",
];

export default function JoinPage({ searchParams }: { searchParams: { as?: string } }) {
  const initialType = searchParams.as === "reviewer" ? "REVIEWER" : searchParams.as === "board" ? "BOARD" : undefined;
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Editorial Board", path: "/editorial-board" },
          { name: "Join IJAAC", path: "/editorial-board/join" },
        ])}
      />
      <PageHero
        title="Join IJAAC"
        subtitle="Apply to the Editorial Board or the Reviewer Panel of the International Journal of Applied AI & Computing."
        icon="board"
        image="/stock/editorial-review.jpg"
      />
      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
        <Grid container spacing={4}>
          <Grid item xs={12} md={8} sx={{ minWidth: 0 }}>
            <JoinApplicationForm initialType={initialType} />
          </Grid>
          <Grid item xs={12} md={4} sx={{ minWidth: 0 }}>
            <Stack spacing={3} sx={{ position: { md: "sticky" }, top: { md: 96 } }}>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 2, borderTop: "3px solid", borderTopColor: "secondary.main" }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  What we look for
                </Typography>
                <Stack spacing={1.25} sx={{ mt: 1 }}>
                  {LOOK_FOR.map((t) => (
                    <Stack key={t} direction="row" spacing={1} alignItems="flex-start">
                      <CheckCircleOutlineIcon fontSize="small" color="primary" sx={{ mt: 0.2 }} />
                      <Typography variant="body2" color="text.secondary">
                        {t}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Paper>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                  How it works
                </Typography>
                <Box component="ol" sx={{ m: 0, pl: 2.5, display: "grid", gap: 1 }}>
                  {STEPS.map((s) => (
                    <Typography component="li" key={s} variant="body2" color="text.secondary">
                      {s}
                    </Typography>
                  ))}
                </Box>
              </Paper>
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                  <MailOutlineIcon color="primary" fontSize="small" />
                  <Typography variant="subtitle1" fontWeight={700}>
                    Questions?
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Write to the editorial office at{" "}
                  <Box component="a" href="mailto:ijaac.official@gmail.com" sx={{ color: "primary.main" }}>
                    ijaac.official@gmail.com
                  </Box>
                  .
                </Typography>
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}
