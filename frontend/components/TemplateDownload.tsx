import Paper from "@mui/material/Paper";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";

export const TEMPLATE_URL = "/templates/IJAAC_Paper_Template.docx";

/** Download card for the IJAAC Word paper template. */
export default function TemplateDownload({ compact = false }: { compact?: boolean }) {
  return (
    <Paper
      variant="outlined"
      sx={{ p: compact ? 2.5 : 3, borderTop: "3px solid", borderTopColor: "secondary.main", display: "grid", gap: 1.5 }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
        <DescriptionOutlinedIcon sx={{ color: "#2b579a" }} />
        <Typography variant="subtitle1" fontWeight={700}>
          IJAAC Paper Template (Word)
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary">
        Write your paper in the official template so it keeps its exact layout when published. The journal
        header and footer are added automatically - keep the empty space at the top of page 1.
      </Typography>
      <Button
        component="a"
        href={TEMPLATE_URL}
        download
        variant="contained"
        startIcon={<FileDownloadOutlinedIcon />}
        sx={{ justifySelf: "start" }}
      >
        Download template (.docx)
      </Button>
    </Paper>
  );
}
