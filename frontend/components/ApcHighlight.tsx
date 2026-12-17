import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import PublicOutlinedIcon from "@mui/icons-material/PublicOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";

type Props = {
  /** Formatted INR APC, e.g. "₹2,999". */
  inr: string;
  /** Formatted USD APC, e.g. "$99 USD". */
  usd: string;
};

const MAROON = "#7a1f2b";
const GOLD = "#d4a017";

type Step = {
  label: string;
  note: string;
  icon: ReactNode;
  highlight?: boolean;
};

/**
 * Banner for the Submit Paper page: submission and review are free, the APC is
 * charged only once a paper is accepted.
 */
export default function ApcHighlight({ inr, usd }: Props) {
  const steps: Step[] = [
    { label: "Submit", note: "Free", icon: <UploadFileOutlinedIcon fontSize="small" /> },
    { label: "Peer review", note: "Free", icon: <RateReviewOutlinedIcon fontSize="small" /> },
    {
      label: "Accepted: pay the APC",
      note: "Payment details in the acceptance email",
      icon: <VerifiedOutlinedIcon fontSize="small" />,
      highlight: true,
    },
    { label: "Published", note: "Open access, certificates issued", icon: <PublicOutlinedIcon fontSize="small" /> },
  ];

  return (
    <Paper
      component="section"
      aria-label="Article Processing Charge: payable only after acceptance"
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        mb: 4,
        borderRadius: "10px",
        borderColor: "rgba(122,31,43,0.25)",
        borderLeft: `5px solid ${GOLD}`,
        background: "linear-gradient(135deg, rgba(122,31,43,0.05) 0%, rgba(212,160,23,0.08) 100%)",
        overflow: "hidden",
      }}
    >
      <Stack
        direction={{ xs: "column", md: "row" }}
        spacing={{ xs: 1, md: 2 }}
        alignItems={{ xs: "flex-start", md: "center" }}
        justifyContent="space-between"
        sx={{ mb: 2.5 }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            component="h2"
            sx={{ fontWeight: 700, color: "primary.main", fontSize: { xs: "1.15rem", sm: "1.35rem" }, lineHeight: 1.3 }}
          >
            Free to submit - pay only if your paper is accepted
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            No fee is charged for submission or peer review. The Article Processing Charge (APC) is requested only
            after acceptance.
          </Typography>
        </Box>
        <Stack direction="row" spacing={2} sx={{ flexShrink: 0 }}>
          <Link href="/apc" style={{ color: MAROON, fontSize: "0.875rem", fontWeight: 600 }}>
            What the APC covers
          </Link>
          <Link href="/apc#waivers" style={{ color: MAROON, fontSize: "0.875rem", fontWeight: 600 }}>
            Waivers
          </Link>
        </Stack>
      </Stack>

      <Box
        component="ol"
        sx={{
          listStyle: "none",
          m: 0,
          p: 0,
          display: "grid",
          gap: { xs: 1.25, md: 0 },
          gridTemplateColumns: { xs: "1fr", md: "1fr auto 1fr auto 1.5fr auto 1fr" },
          alignItems: "stretch",
        }}
      >
        {steps.flatMap((s, i) => {
          const item = (
            <Box
              component="li"
              key={s.label}
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: 1.25,
                p: 1.5,
                minWidth: 0,
                borderRadius: "8px",
                border: "1px solid",
                borderColor: s.highlight ? MAROON : "divider",
                bgcolor: s.highlight ? MAROON : "background.paper",
                color: s.highlight ? "#fff" : "text.primary",
                boxShadow: s.highlight ? "0 6px 18px rgba(122,31,43,0.22)" : "none",
              }}
            >
              <Box
                aria-hidden
                sx={{
                  flexShrink: 0,
                  width: 32,
                  height: 32,
                  borderRadius: "999px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: s.highlight ? GOLD : "rgba(122,31,43,0.08)",
                  color: s.highlight ? MAROON : "primary.main",
                }}
              >
                {s.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="caption" sx={{ display: "block", opacity: 0.75, fontWeight: 600, letterSpacing: 0.4 }}>
                  STEP {i + 1}
                </Typography>
                <Typography variant="body2" fontWeight={700} sx={{ lineHeight: 1.35 }}>
                  {s.label}
                </Typography>
                {s.highlight ? (
                  <>
                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mt: 0.75 }}>
                      <PricePill amount={inr} where="Institutions in India" />
                      <PricePill amount={usd} where="Outside India" />
                    </Stack>
                    <Typography variant="caption" sx={{ display: "block", mt: 0.75, opacity: 0.85 }}>
                      {s.note}
                    </Typography>
                  </>
                ) : (
                  <Typography
                    variant="caption"
                    sx={{ display: "block", color: s.note === "Free" ? "success.dark" : "text.secondary", fontWeight: s.note === "Free" ? 700 : 400 }}
                  >
                    {s.note}
                  </Typography>
                )}
              </Box>
            </Box>
          );
          if (i === steps.length - 1) return [item];
          return [
            item,
            <Box
              key={`arrow-${i}`}
              aria-hidden
              sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", px: 0.5, color: "text.disabled" }}
            >
              <ChevronRightIcon />
            </Box>,
          ];
        })}
      </Box>
    </Paper>
  );
}

function PricePill({ amount, where }: { amount: string; where: string }) {
  return (
    <Box
      sx={{
        px: 1,
        py: 0.4,
        borderRadius: "6px",
        bgcolor: "rgba(255,255,255,0.12)",
        border: "1px solid rgba(255,255,255,0.3)",
        lineHeight: 1.2,
      }}
    >
      <Typography component="span" sx={{ display: "block", fontWeight: 700, fontSize: "0.95rem", color: GOLD }}>
        {amount}
      </Typography>
      <Typography component="span" sx={{ display: "block", fontSize: "0.7rem", opacity: 0.9 }}>
        {where}
      </Typography>
    </Box>
  );
}
