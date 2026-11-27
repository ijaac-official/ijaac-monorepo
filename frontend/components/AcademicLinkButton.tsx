import Box from "@mui/material/Box";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import AccountBalanceOutlinedIcon from "@mui/icons-material/AccountBalanceOutlined";
import SchoolIcon from "@mui/icons-material/School";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import type { AcademicLink, AcademicLinkKind } from "@/lib/academic";

const COLORS: Record<AcademicLinkKind, string> = {
  institution: "#7a1f2b",
  scholar: "#4285f4",
  scopus: "#e9711c",
  orcid: "#a6ce39",
  linkedin: "#0a66c2",
};

/** Small round badge per service (generic glyphs, not trademark logos). */
function Badge({ kind }: { kind: AcademicLinkKind }) {
  const common = {
    width: 30,
    height: 30,
    borderRadius: "50%",
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
    color: "#fff",
    bgcolor: COLORS[kind],
    "& svg": { fontSize: 17 },
  } as const;
  if (kind === "institution") return <Box sx={common}><AccountBalanceOutlinedIcon /></Box>;
  if (kind === "scholar") return <Box sx={common}><SchoolIcon /></Box>;
  if (kind === "linkedin") return <Box sx={common}><LinkedInIcon /></Box>;
  return (
    <Box sx={{ ...common, fontSize: 12, fontWeight: 800, letterSpacing: 0.2, fontFamily: "Arial, sans-serif" }}>
      {kind === "orcid" ? "iD" : "Sc"}
    </Box>
  );
}

export default function AcademicLinkButton({ link }: { link: AcademicLink }) {
  return (
    <Box
      component="a"
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${link.label} (opens in a new tab)`}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        px: 1.25,
        py: 1,
        minWidth: 0,
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        bgcolor: "background.paper",
        color: "text.primary",
        textDecoration: "none",
        fontWeight: 600,
        fontSize: "0.875rem",
        transition: "border-color 0.15s, box-shadow 0.15s, transform 0.15s",
        "& .ext": { ml: "auto", fontSize: 15, color: "text.disabled", transition: "color 0.15s" },
        "@media (hover: hover)": {
          "&:hover": {
            borderColor: COLORS[link.kind],
            boxShadow: `0 4px 14px ${COLORS[link.kind]}26`,
            transform: "translateY(-1px)",
          },
          "&:hover .ext": { color: COLORS[link.kind] },
        },
        "&:focus-visible": { outline: "2px solid", outlineColor: "secondary.main", outlineOffset: 2 },
      }}
    >
      <Badge kind={link.kind} />
      <Box component="span" sx={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {link.label}
      </Box>
      <OpenInNewIcon className="ext" />
    </Box>
  );
}
