"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSnackbar } from "notistack";
import Box from "@mui/material/Box";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";

/**
 * Upload the final (camera-ready) PDF for a paper. Required when the author
 * sent a Word file: only a PDF can be typeset with the journal header/footer.
 * Uploads straight to S3 with a signed URL, then the server verifies it and
 * re-typesets immediately if the paper is already published.
 */
export default function FinalPdfPanel({
  submissionId,
  manuscriptIsPdf,
  finalPdfName,
  finalPdfUploadedAt,
  status,
  usesIjaacTemplate = false,
}: {
  submissionId: string;
  manuscriptIsPdf: boolean;
  finalPdfName?: string;
  finalPdfUploadedAt?: string;
  status: string;
  usesIjaacTemplate?: boolean;
}) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const [busy, setBusy] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      enqueueSnackbar("Choose a PDF file", { variant: "error" });
      return;
    }
    setBusy(true);
    try {
      const urlRes = await fetch(`/api/submissions/${submissionId}/final-pdf/upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, fileSize: file.size }),
      });
      const urlBody = await urlRes.json().catch(() => null);
      if (!urlRes.ok) throw new Error(urlBody?.error ?? "Could not prepare the upload");

      const put = await fetch(urlBody.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "application/pdf" },
        body: file,
      });
      if (!put.ok) throw new Error("Upload to storage failed - please try again");

      const confirmRes = await fetch(`/api/submissions/${submissionId}/final-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: urlBody.key, fileName: file.name }),
      });
      const body = await confirmRes.json().catch(() => null);
      if (!confirmRes.ok) throw new Error(body?.error ?? "The PDF could not be saved");

      const ts = body?.typesetting;
      if (ts?.result === "typeset") {
        enqueueSnackbar("Final PDF saved and the published paper re-typeset with the journal header and footer", {
          variant: "success",
        });
      } else if (ts?.result === "original") {
        enqueueSnackbar(`Final PDF saved, but typesetting failed: ${ts.reason ?? "unknown error"}`, { variant: "warning" });
      } else {
        enqueueSnackbar("Final PDF saved - it will be typeset when you publish", { variant: "success" });
      }
      router.refresh();
    } catch (err) {
      enqueueSnackbar(err instanceof Error ? err.message : "Upload failed", { variant: "error" });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const needsPdf = !manuscriptIsPdf && !finalPdfName;
  const [templateBusy, setTemplateBusy] = React.useState(false);

  const setTemplate = async (value: boolean) => {
    setTemplateBusy(true);
    try {
      const res = await fetch(`/api/submissions/${submissionId}/layout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usesIjaacTemplate: value }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? "Could not save");
      const ts = body?.typesetting;
      enqueueSnackbar(
        ts?.result === "typeset"
          ? "Saved - the published PDF was re-typeset"
          : ts?.result === "original"
            ? `Saved, but typesetting failed: ${ts.reason ?? "unknown error"}`
            : "Saved",
        { variant: ts?.result === "original" ? "warning" : "success" }
      );
      router.refresh();
    } catch (err) {
      enqueueSnackbar(err instanceof Error ? err.message : "Could not save", { variant: "error" });
    } finally {
      setTemplateBusy(false);
    }
  };

  return (
    <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid", borderColor: "divider" }}>
      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
        Final PDF for publishing
      </Typography>
      {needsPdf && (
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          The author sent a Word file. Upload the final PDF{status === "PUBLISHED" ? " - the published paper currently has no journal header or footer" : " before publishing"}.
        </Alert>
      )}
      {finalPdfName ? (
        <Box sx={{ mb: 1.5 }}>
          <Typography variant="body2" sx={{ wordBreak: "break-all" }}>
            {finalPdfName}
          </Typography>
          {finalPdfUploadedAt && (
            <Typography variant="caption" color="text.secondary">
              Uploaded {new Date(finalPdfUploadedAt).toLocaleString()}
            </Typography>
          )}
          <Box>
            <Button
              size="small"
              href={`/api/submissions/${submissionId}/file?version=final`}
              target="_blank"
              rel="noopener noreferrer"
              sx={{ px: 0 }}
            >
              View final PDF
            </Button>
          </Box>
        </Box>
      ) : (
        !needsPdf && (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            The manuscript is already a PDF. Upload a corrected PDF here only if needed.
          </Typography>
        )
      )}
      <FormControlLabel
        sx={{ mb: 1, alignItems: "flex-start", ml: 0 }}
        control={
          <Switch
            size="small"
            checked={usesIjaacTemplate}
            disabled={templateBusy}
            onChange={(e) => void setTemplate(e.target.checked)}
          />
        }
        label={
          <Box sx={{ pt: 0.25 }}>
            <Typography variant="body2" fontWeight={600}>
              Written in the IJAAC template
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Page 1 is published at full size (the template already leaves room for the masthead). Leave off for
              papers in other formats - page 1 is then scaled slightly to fit the masthead.
            </Typography>
          </Box>
        }
      />
      <Button
        variant={needsPdf ? "contained" : "outlined"}
        fullWidth
        component="label"
        disabled={busy}
        startIcon={busy ? <CircularProgress size={16} /> : <PictureAsPdfOutlinedIcon />}
      >
        {busy ? "Uploading..." : finalPdfName ? "Replace final PDF" : "Upload final PDF"}
        <input
          ref={inputRef}
          hidden
          type="file"
          accept=".pdf,application/pdf"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
      </Button>
    </Box>
  );
}
