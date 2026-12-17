import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { JUSTIFIED_SX } from "@/lib/text";
import JsonLd from "@/components/JsonLd";
import Container from "@mui/material/Container";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import TemplateDownload from "@/components/TemplateDownload";
import Stack from "@mui/material/Stack";
import Divider from "@mui/material/Divider";
import Link from "next/link";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import PageHero from "@/components/PageHero";
import SubmissionForm from "@/components/SubmissionForm";
import ApcHighlight from "@/components/ApcHighlight";
import Box from "@mui/material/Box";
import { formatApc } from "@ijaac/shared";
import { getSettingsSafe } from "@ijaac/data-store";

export const revalidate = 0;

export const metadata = pageMetadata({
  title: "Submit a Paper",
  description:
    "Submit your manuscript to IJAAC online: PDF, DOC or DOCX up to 20 MB, 3-10 keywords. Free to submit and free peer review - the APC is payable only after acceptance.",
  path: "/submit-paper",
});

const CHECKLIST = [
  "Manuscript is original and not under review elsewhere",
  "Abstract is 100-5000 characters, with 3-10 keywords",
  "All co-authors have reviewed and approved the submission",
  "File is PDF, DOC, or DOCX, under 20 MB",
];

const NEXT_STEPS: { text: string; apc?: boolean }[] = [
  { text: "Editorial screening within a few days of submission" },
  { text: "Double-blind peer review by subject-matter reviewers" },
  { text: "Editorial decision emailed to the corresponding author" },
  { text: "If accepted, pay the APC - the acceptance email explains how", apc: true },
  { text: "Publication, with a certificate for every author" },
];

export default async function SubmitPaperPage() {
  const settings = await getSettingsSafe();
  const inr = formatApc(settings.paperFeeInPaise, "INR");
  const usd = formatApc(settings.apcUsdCents, "USD");

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Submit Paper", path: "/submit-paper" }])} />
      <PageHero
        title="Submit Your Manuscript"
        subtitle="Please complete all fields accurately. See our Author Guidelines before submitting."
        icon="submit"
      />
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <ApcHighlight inr={inr} usd={usd} />
        <Grid container spacing={5}>
          <Grid item xs={12} md={8}>
            <SubmissionForm />
          </Grid>
          <Grid item xs={12} md={4}>
            <Stack spacing={3} sx={{ position: { md: "sticky" }, top: { md: 100 } }}>
              <TemplateDownload compact />
              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  Before You Submit
                </Typography>
                <Stack spacing={1.5} sx={{ mt: 1 }}>
                  {CHECKLIST.map((item) => (
                    <Stack key={item} direction="row" spacing={1} alignItems="flex-start">
                      <CheckCircleOutlineIcon fontSize="small" color="primary" sx={{ mt: 0.2 }} />
                      <Typography variant="body2" color="text.secondary">
                        {item}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
                <Divider sx={{ my: 2 }} />
                <Link href="/author-guidelines" style={{ color: "inherit" }}>
                  <Typography variant="body2" fontWeight={600} color="primary.main">
                    Read Full Author Guidelines -&gt;
                  </Typography>
                </Link>
              </Paper>

              <Paper variant="outlined" sx={{ p: 3 }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  What Happens Next
                </Typography>
                <Stack component="ol" spacing={1.5} sx={{ mt: 1, mb: 0, p: 0, listStyle: "none" }}>
                  {NEXT_STEPS.map((step, i) => (
                    <Stack
                      key={step.text}
                      component="li"
                      direction="row"
                      spacing={1.25}
                      alignItems="flex-start"
                      sx={
                        step.apc
                          ? {
                              p: 1.25,
                              mx: -1.25,
                              borderRadius: "8px",
                              bgcolor: "rgba(212,160,23,0.12)",
                              borderLeft: "3px solid #d4a017",
                            }
                          : undefined
                      }
                    >
                      <Box
                        aria-hidden
                        sx={{
                          flexShrink: 0,
                          width: 22,
                          height: 22,
                          mt: 0.1,
                          borderRadius: "999px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          bgcolor: step.apc ? "secondary.main" : "rgba(122,31,43,0.08)",
                          color: step.apc ? "#3a2a00" : "primary.main",
                        }}
                      >
                        {i + 1}
                      </Box>
                      <Typography
                        variant="body2"
                        color={step.apc ? "text.primary" : "text.secondary"}
                        fontWeight={step.apc ? 600 : 400}
                        sx={JUSTIFIED_SX}
                      >
                        {step.text}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              </Paper>

              <Paper variant="outlined" sx={{ p: 3, bgcolor: "primary.main", color: "white" }}>
                <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                  Need Help?
                </Typography>
                <Typography variant="body2" sx={{ ...JUSTIFIED_SX, opacity: 0.9, mb: 1.5 }}>
                  Questions about formatting, scope, or the review process?
                </Typography>
                <Link href="/contact" style={{ color: "inherit" }}>
                  <Typography variant="body2" fontWeight={600}>
                    Contact the Editorial Office -&gt;
                  </Typography>
                </Link>
              </Paper>
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </>
  );
}
