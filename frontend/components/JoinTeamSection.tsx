import Link from "next/link";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Avatar from "@mui/material/Avatar";
import Groups2OutlinedIcon from "@mui/icons-material/Groups2Outlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CheckIcon from "@mui/icons-material/Check";
import type { EditorialBoardMember } from "@ijaac/shared";

const hasPhoto = (url?: string) => !!url && !url.includes("placehold.co");

const PATHS = [
  {
    key: "board",
    href: "/editorial-board/join?as=board",
    icon: <Groups2OutlinedIcon />,
    eyebrow: "For senior academics",
    title: "Editorial Board",
    points: [
      "Evaluate manuscripts in your field and recommend reviewers",
      "Help set the journal's academic standards",
      "A published editorial profile on www.ijaac.in",
    ],
    cta: "Apply as Board Member",
  },
  {
    key: "reviewer",
    href: "/editorial-board/join?as=reviewer",
    icon: <FactCheckOutlinedIcon />,
    eyebrow: "For active researchers",
    title: "Reviewer Panel",
    points: [
      "Review papers that match your expertise",
      "Double-blind, confidential and flexible",
      "A public reviewer profile with your completed reviews",
    ],
    cta: "Apply as Reviewer",
  },
];

const STEPS = ["Apply online", "Editorial review", "Welcome email & published profile"];

/** "Join the IJAAC team" band shown at the end of the Editorial Board page. */
export default function JoinTeamSection({
  members,
  reviewerCount,
}: {
  members: EditorialBoardMember[];
  reviewerCount: number;
}) {
  const faces = members.filter((m) => hasPhoto(m.photoUrl)).slice(0, 7);
  const extra = Math.max(0, members.length - faces.length);

  return (
    <Box
      component="section"
      id="join-ijaac"
      aria-labelledby="join-heading"
      sx={{
        position: "relative",
        overflow: "hidden",
        color: "#fff",
        background: "linear-gradient(125deg, #3f0c12 0%, #6e1a26 55%, #8f2a37 100%)",
        py: { xs: 7, md: 9 },
        scrollMarginTop: 64,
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
          maskImage: "linear-gradient(90deg, transparent 0%, black 60%)",
          WebkitMaskImage: "linear-gradient(90deg, transparent 0%, black 60%)",
        }}
      />
      <Box aria-hidden sx={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, bgcolor: "secondary.main" }} />

      <Container maxWidth="lg" sx={{ position: "relative" }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "0.9fr 1.1fr" },
            gap: { xs: 5, md: 6 },
            alignItems: "center",
          }}
        >
          {/* Invitation */}
          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{ color: "secondary.main", fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase", fontSize: 13 }}
            >
              Join the IJAAC team
            </Typography>
            <Typography
              id="join-heading"
              component="h2"
              sx={{ fontWeight: 700, fontSize: { xs: 30, md: 40 }, lineHeight: 1.15, mt: 1, mb: 2 }}
            >
              Help shape applied AI research
            </Typography>
            <Typography sx={{ opacity: 0.9, fontSize: { xs: 16, md: 17 }, lineHeight: 1.65, maxWidth: "48ch" }}>
              We invite academics and researchers to share their expertise with authors worldwide - as members of the
              Editorial Board or as reviewers on our peer review panel.
            </Typography>

            {/* Social proof: the people already serving */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 4, flexWrap: "wrap" }}>
              <Box sx={{ display: "flex", pl: 1.25 }}>
                {faces.map((m) => (
                  <Avatar
                    key={m.id}
                    src={m.photoUrl}
                    alt=""
                    sx={{ width: 44, height: 44, ml: -1.25, border: "2px solid #fff", boxShadow: "0 2px 6px rgba(0,0,0,0.25)" }}
                  />
                ))}
                {extra > 0 && (
                  <Avatar sx={{ width: 44, height: 44, ml: -1.25, border: "2px solid #fff", bgcolor: "secondary.main", color: "#3f0c12", fontSize: 14, fontWeight: 700 }}>
                    +{extra}
                  </Avatar>
                )}
              </Box>
              <Typography sx={{ fontSize: 14, opacity: 0.9, maxWidth: "34ch" }}>
                <b>{members.length} editors</b> and <b>{reviewerCount} reviewers</b> from leading institutions already serve
                IJAAC.
              </Typography>
            </Box>
          </Box>

          {/* Two paths */}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5, minWidth: 0 }}>
            {PATHS.map((p) => (
              <Box
                key={p.key}
                component={Link}
                href={p.href}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  p: 3,
                  borderRadius: 2,
                  bgcolor: "#fff",
                  color: "text.primary",
                  textDecoration: "none",
                  boxShadow: "0 12px 30px rgba(0,0,0,0.22)",
                  borderTop: "4px solid",
                  borderTopColor: "secondary.main",
                  transition: "transform 0.2s, box-shadow 0.2s",
                  "@media (hover: hover)": {
                    "&:hover": { transform: "translateY(-4px)", boxShadow: "0 18px 40px rgba(0,0,0,0.3)" },
                    "&:hover .join-cta": { gap: 1.25 },
                  },
                  "&:focus-visible": { outline: "3px solid", outlineColor: "secondary.main", outlineOffset: 3 },
                }}
              >
                <Box
                  aria-hidden
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    bgcolor: "rgba(122,31,43,0.08)",
                    color: "primary.main",
                    mb: 2,
                  }}
                >
                  {p.icon}
                </Box>
                <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 0.8, textTransform: "uppercase", color: "secondary.dark" }}>
                  {p.eyebrow}
                </Typography>
                <Typography component="h3" sx={{ fontWeight: 700, fontSize: 21, mb: 1.5 }}>
                  {p.title}
                </Typography>
                <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 1, mb: 2.5 }}>
                  {p.points.map((pt) => (
                    <Box component="li" key={pt} sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
                      <CheckIcon sx={{ fontSize: 18, color: "primary.main", mt: "2px", flexShrink: 0 }} />
                      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                        {pt}
                      </Typography>
                    </Box>
                  ))}
                </Box>
                <Box
                  className="join-cta"
                  sx={{
                    mt: "auto",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.75,
                    fontWeight: 700,
                    color: "primary.main",
                    transition: "gap 0.15s",
                  }}
                >
                  {p.cta} <ArrowForwardIcon sx={{ fontSize: 18 }} />
                </Box>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Process */}
        <Box
          component="ol"
          sx={{
            listStyle: "none",
            m: 0,
            mt: { xs: 5, md: 6 },
            p: 0,
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
            gap: { xs: 1.5, sm: 2 },
            borderTop: "1px solid rgba(255,255,255,0.2)",
            pt: 3,
          }}
        >
          {STEPS.map((s, i) => (
            <Box component="li" key={s} sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box
                aria-hidden
                sx={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: "2px solid",
                  borderColor: "secondary.main",
                  color: "secondary.main",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 700,
                  fontSize: 14,
                  flexShrink: 0,
                }}
              >
                {i + 1}
              </Box>
              <Typography sx={{ fontSize: 15, opacity: 0.92 }}>{s}</Typography>
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
