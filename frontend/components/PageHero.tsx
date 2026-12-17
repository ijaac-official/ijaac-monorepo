import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Image from "next/image";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import RateReviewOutlinedIcon from "@mui/icons-material/RateReviewOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import RuleOutlinedIcon from "@mui/icons-material/RuleOutlined";
import Groups2OutlinedIcon from "@mui/icons-material/Groups2Outlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";

/**
 * Page banner. Shows a photo that fits the page (from the `image` prop, or the
 * default for the page icon below) under a brand-colour overlay, with a dot grid
 * and a gold accent line. Falls back to the gradient and a large outline icon
 * if no photo is set.
 */
const ICONS = {
  issue: AutoStoriesOutlinedIcon,
  contact: MailOutlineIcon,
  reviewers: FactCheckOutlinedIcon,
  publications: ArticleOutlinedIcon,
  archives: Inventory2OutlinedIcon,
  about: SchoolOutlinedIcon,
  books: MenuBookOutlinedIcon,
  review: RateReviewOutlinedIcon,
  submit: UploadFileOutlinedIcon,
  guidelines: RuleOutlinedIcon,
  board: Groups2OutlinedIcon,
  policy: GavelOutlinedIcon,
  verified: VerifiedOutlinedIcon,
  person: PersonOutlineIcon,
} as const;

export type PageHeroIcon = keyof typeof ICONS;

/** Default banner photo for each page icon (Unsplash licence). The `image` prop wins. */
const HERO_IMAGES: Partial<Record<PageHeroIcon, string>> = {
  issue: "/stock/hero-issue.jpg",
  contact: "/stock/hero-contact.jpg",
  reviewers: "/stock/hero-reviewers.jpg",
  publications: "/stock/hero-publications.jpg",
  archives: "/stock/hero-archives.jpg",
  about: "/stock/hero-about.jpg",
  books: "/stock/hero-books.jpg",
  review: "/stock/hero-peer-review.jpg",
  submit: "/stock/hero-submit.jpg",
  guidelines: "/stock/hero-guidelines.jpg",
  board: "/stock/editorial-review.jpg",
  policy: "/stock/hero-policy.jpg",
  verified: "/stock/hero-payment.jpg",
  person: "/stock/hero-person.jpg",
};

export default function PageHero({
  title,
  subtitle,
  icon = "publications",
  image,
  imageAlt = "",
  action,
}: {
  title: string;
  subtitle?: string;
  icon?: PageHeroIcon;
  /** Optional relevant photo, shown under a brand-colour overlay. */
  image?: string;
  imageAlt?: string;
  /** Optional call-to-action button under the subtitle. */
  action?: { label: string; href: string };
}) {
  const Icon = ICONS[icon];
  const photo = image ?? HERO_IMAGES[icon];
  return (
    <Box
      sx={{
        position: "relative",
        color: "white",
        py: { xs: 6, md: 9 },
        overflow: "hidden",
        background: "linear-gradient(120deg, #4a1017 0%, #7a1f2b 55%, #8f2a37 100%)",
      }}
    >
      {photo && (
        <>
          <Image src={photo} alt={imageAlt} fill priority sizes="100vw" style={{ objectFit: "cover", objectPosition: "center 40%" }} />
          <Box
            aria-hidden
            sx={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(90deg, rgba(58,10,17,0.94) 0%, rgba(122,31,43,0.82) 42%, rgba(122,31,43,0.35) 100%)",
            }}
          />
        </>
      )}
      {/* dot grid */}
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          inset: 0,
          opacity: 0.18,
          backgroundImage: "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1.2px)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(90deg, transparent 0%, black 45%, black 100%)",
          WebkitMaskImage: "linear-gradient(90deg, transparent 0%, black 45%, black 100%)",
        }}
      />
      {/* gold accent line */}
      <Box aria-hidden sx={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, bgcolor: "secondary.main" }} />
      {/* page icon */}
      {!photo && (<Box
        aria-hidden
        sx={{
          position: "absolute",
          right: { xs: -30, md: "6%" },
          top: "50%",
          transform: "translateY(-50%)",
          color: "rgba(255,255,255,0.12)",
          display: "flex",
        }}
      >
        <Icon sx={{ fontSize: { xs: 160, md: 240 } }} />
      </Box>)}
      <Container maxWidth="lg" sx={{ position: "relative" }}>
        <Typography variant="h3" component="h1" fontWeight={700} gutterBottom sx={{ fontSize: { xs: "2rem", md: "3rem" }, maxWidth: 900 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="h6" sx={{ opacity: 0.9, maxWidth: 760, fontWeight: 400 }}>
            {subtitle}
          </Typography>
        )}
        {action && (
          <Box
            component="a"
            href={action.href}
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 1,
              mt: 3,
              px: 2.5,
              py: 1.25,
              bgcolor: "secondary.main",
              color: "#3f0c12",
              fontWeight: 700,
              fontSize: 15,
              textDecoration: "none",
              boxShadow: "0 6px 18px rgba(0,0,0,0.25)",
              transition: "transform 0.15s, box-shadow 0.15s",
              "@media (hover: hover)": { "&:hover": { transform: "translateY(-2px)", boxShadow: "0 10px 24px rgba(0,0,0,0.3)" } },
              "&:focus-visible": { outline: "3px solid #fff", outlineOffset: 3 },
            }}
          >
            {action.label} <span aria-hidden>&rarr;</span>
          </Box>
        )}
      </Container>
    </Box>
  );
}
