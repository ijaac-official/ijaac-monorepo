"use client";

import * as React from "react";
import { useFieldArray, useForm, type FieldErrors, type Resolver } from "react-hook-form";
import { useSnackbar } from "notistack";
import { publicSubmissionSchema, type PublicSubmissionInput } from "@ijaac/shared";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Alert from "@mui/material/Alert";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import CircularProgress from "@mui/material/CircularProgress";
import MuiLink from "@mui/material/Link";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import NextLink from "next/link";
import {
  MAX_MANUSCRIPT_MB,
  checkManuscriptBytes,
  checkManuscriptMeta,
  normalizeSubmissionInput,
} from "@/app/submit-paper/manuscript-checks";
import { directUpload, type UploadedRef } from "@/lib/direct-upload";

interface FormValues {
  title: string;
  abstract: string;
  keywordsInput: string;
  correspondingEmail: string;
  correspondingPhone: string;
  apcRegion: "" | "INDIA" | "INTERNATIONAL";
  apcWaiverRequested: boolean;
  apcWaiverCountry: string;
  apcWaiverReason: string;
  consent: boolean;
  authors: { name: string; email: string; affiliation?: string; isCorresponding?: boolean }[];
}

const ACCEPT_ATTR = ".pdf,.doc,.docx";
const ABSTRACT_MIN = 100;
const ABSTRACT_MAX = 5000;
const KEYWORDS_MIN = 3;
const KEYWORDS_MAX = 10;
const FILE_SECTION_ID = "manuscript-file-section";

function splitKeywords(input: string | undefined): string[] {
  return (input ?? "")
    .split(/[,;\n]/)
    .map((k) => k.trim())
    .filter(Boolean);
}

function toPayload(values: FormValues): PublicSubmissionInput {
  const international = values.apcRegion === "INTERNATIONAL";
  const waiver = international && !!values.apcWaiverRequested;
  const base = normalizeSubmissionInput({
    title: values.title ?? "",
    abstract: values.abstract ?? "",
    keywords: splitKeywords(values.keywordsInput),
    authors: (values.authors ?? []).map((a) => ({
      name: a.name ?? "",
      email: a.email ?? "",
      affiliation: a.affiliation || undefined,
      isCorresponding: !!a.isCorresponding,
    })),
    correspondingEmail: values.correspondingEmail ?? "",
    correspondingPhone: values.correspondingPhone ?? "",
  }) as Record<string, unknown>;
  return {
    ...base,
    apcRegion: values.apcRegion || undefined,
    apcWaiverRequested: waiver,
    apcWaiverCountry: waiver ? values.apcWaiverCountry?.trim() : undefined,
    apcWaiverReason: waiver ? values.apcWaiverReason?.trim() : undefined,
  } as PublicSubmissionInput;
}

/** Writes a nested error like "authors.0.email" into a react-hook-form errors object. */
function setNestedError(errors: Record<string, unknown>, path: (string | number)[], message: string) {
  let node: Record<string | number, unknown> = errors;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    const nextIsIndex = typeof path[i + 1] === "number";
    if (node[key] == null) node[key] = nextIsIndex ? [] : {};
    node = node[key] as Record<string | number, unknown>;
  }
  const last = path[path.length - 1];
  if (node[last] == null) node[last] = { type: "validate", message };
}

/** Runs the shared zod schema (the same one the server uses) over the whole form. */
const formResolver: Resolver<FormValues> = async (values) => {
  const errors: Record<string, unknown> = {};
  const parsed = publicSubmissionSchema.safeParse(toPayload(values));
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const [head, ...rest] = issue.path;
      if (head === "keywords") {
        const message =
          rest.length > 0 ? "Each keyword must be at least 2 characters" : issue.message;
        setNestedError(errors, ["keywordsInput"], message);
      } else if (head === "authors" && rest.length >= 2) {
        setNestedError(errors, ["authors", rest[0], rest[1]], issue.message);
      } else if (head === "authors") {
        setNestedError(errors, ["authors", 0, "name"], issue.message);
      } else if (typeof head === "string") {
        setNestedError(errors, [head], issue.message);
      }
    }
  }
  if (!values.consent) {
    setNestedError(errors, ["consent"], "Please confirm the declaration to continue");
  }
  if (Object.keys(errors).length > 0) {
    return { values: {}, errors: errors as FieldErrors<FormValues> };
  }
  return { values, errors: {} };
};

/** DOM order of fields, used to scroll/focus the first invalid one. */
function orderedErrorNames(errors: FieldErrors<FormValues>, authorCount: number): { name: string; message: string }[] {
  const out: { name: string; message: string }[] = [];
  const push = (name: string, message?: string) => message && out.push({ name, message });
  push("title", errors.title?.message);
  push("abstract", errors.abstract?.message);
  push("keywordsInput", errors.keywordsInput?.message);
  for (let i = 0; i < authorCount; i++) {
    push(`authors.${i}.name`, errors.authors?.[i]?.name?.message);
    push(`authors.${i}.email`, errors.authors?.[i]?.email?.message);
  }
  push("correspondingEmail", errors.correspondingEmail?.message);
  push("correspondingPhone", errors.correspondingPhone?.message);
  push("apcRegion", errors.apcRegion?.message);
  push("apcWaiverCountry", errors.apcWaiverCountry?.message);
  push("apcWaiverReason", errors.apcWaiverReason?.message);
  return out;
}

function focusField(name: string) {
  if (typeof document === "undefined") return;
  const el =
    name === "file"
      ? document.getElementById(FILE_SECTION_ID)
      : document.querySelector<HTMLElement>(`[name="${name}"]`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  const focusTarget =
    name === "file" ? el.querySelector<HTMLElement>("label, button, input") ?? el : el;
  window.setTimeout(() => focusTarget.focus({ preventScroll: true }), 250);
}

export default function SubmissionForm() {
  const { enqueueSnackbar } = useSnackbar();
  const [file, setFile] = React.useState<File | null>(null);
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [checkingFile, setCheckingFile] = React.useState(false);
  const [status, setStatus] = React.useState<"idle" | "submitting" | "success" | "error">(
    "idle"
  );
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [prices, setPrices] = React.useState<{ inr: string; usd: string } | null>(null);
  /** The selected file once it has been PUT to S3 (ref null = send it in the body instead). */
  const uploadRef = React.useRef<{ file: File; ref: UploadedRef | null } | null>(null);
  const [uploadPct, setUploadPct] = React.useState<number | null>(null);

  React.useEffect(() => {
    fetch("/api/apc/prices")
      .then((r) => r.json())
      .then((p) => p?.inr && setPrices(p))
      .catch(() => undefined);
  }, []);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitted },
  } = useForm<FormValues>({
    resolver: formResolver,
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldFocusError: false,
    defaultValues: {
      title: "",
      abstract: "",
      keywordsInput: "",
      correspondingEmail: "",
      correspondingPhone: "",
      apcRegion: "",
      apcWaiverRequested: false,
      apcWaiverCountry: "",
      apcWaiverReason: "",
      consent: false,
      authors: [{ name: "", email: "", affiliation: "", isCorresponding: true }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "authors" });

  const abstractLength = (watch("abstract") ?? "").trim().length;
  const keywordCount = splitKeywords(watch("keywordsInput")).length;

  const apcRegion = watch("apcRegion");
  const waiverRequested = watch("apcWaiverRequested");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const f = input.files?.[0] ?? null;
    // allow re-selecting the same file after fixing it
    input.value = "";
    if (!f) return;

    const metaError = checkManuscriptMeta(f);
    if (metaError) {
      setFileError(metaError);
      setFile(null);
      return;
    }
    setCheckingFile(true);
    try {
      const head = new Uint8Array(await f.slice(0, 1024).arrayBuffer());
      const bytesError = checkManuscriptBytes(f.name, head);
      if (bytesError) {
        setFileError(bytesError);
        setFile(null);
        return;
      }
      setFileError(null);
      uploadRef.current = null;
      setFile(f);
    } catch {
      setFileError("Could not read the selected file. Please choose it again.");
      setFile(null);
    } finally {
      setCheckingFile(false);
    }
  };

  const currentFileError = (): string | null => {
    if (!file) return fileError ?? "Please attach your manuscript file.";
    return checkManuscriptMeta(file);
  };

  const reportInvalid = (formErrors: FieldErrors<FormValues>) => {
    const list = orderedErrorNames(formErrors, fields.length);
    const fErr = currentFileError();
    if (fErr) {
      setFileError(fErr);
      list.push({ name: "file", message: fErr });
    }
    if (formErrors.consent?.message) list.push({ name: "consent", message: formErrors.consent.message });
    if (list.length === 0) return;
    focusField(list[0].name);
    enqueueSnackbar(
      list.length === 1
        ? list[0].message
        : `Please fix ${list.length} fields before continuing. ${list[0].message}`,
      { variant: "error" }
    );
  };

  const onValid = async (values: FormValues) => {
    setServerError(null);

    // The manuscript lives outside react-hook-form, so check it here too.
    const fErr = currentFileError();
    if (fErr || !file) {
      reportInvalid({});
      return;
    }

    const payload = toPayload(values);
    const parsed = publicSubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      // Should not happen (the resolver ran the same schema), but never proceed to checkout.
      enqueueSnackbar(parsed.error.issues[0]?.message ?? "Please check the form for errors.", {
        variant: "error",
      });
      return;
    }

    setStatus("submitting");

    const submit = async () => {
      const formData = new FormData();
      formData.append("payload", JSON.stringify(parsed.data));
      const uploaded = uploadRef.current?.file === file ? uploadRef.current.ref : null;
      if (uploaded) {
        formData.append("fileKey", uploaded.key);
        formData.append("fileToken", uploaded.token);
        formData.append("fileName", uploaded.name);
      } else {
        formData.append("file", file);
      }

      const res = await fetch("/api/submissions", { method: "POST", body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(typeof body?.error === "string" ? body.error : "Submission failed");
      }
    };

    try {
      // Upload the manuscript straight to S3 first (presigned PUT). If that fails
      // and the file is small, it is sent in the request body instead.
      if (uploadRef.current?.file !== file) {
        setUploadPct(0);
        try {
          const result = await directUpload("paper-manuscript", file, setUploadPct);
          uploadRef.current = { file, ref: result.mode === "direct" ? result.ref : null };
        } finally {
          setUploadPct(null);
        }
      }
      await submit();
      setStatus("success");
      reset();
      setFile(null);
      enqueueSnackbar("Manuscript submitted successfully", { variant: "success" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setStatus("error");
      // The stored upload may have been consumed or rejected - upload afresh on retry.
      uploadRef.current = null;
      const message = err instanceof Error ? err.message : "Submission failed";
      setServerError(message);
      enqueueSnackbar(message, { variant: "error" });
    }
  };

  if (status === "success") {
    return (
      <Alert severity="success" sx={{ fontSize: "1rem" }}>
        Your manuscript has been submitted successfully. A confirmation email has been sent to
        the corresponding author. Our editorial team will contact you with a decision. No payment is
        due now - if your paper is accepted, the acceptance email explains how to pay the APC.
      </Alert>
    );
  }

  const submitting = status === "submitting";
  const showFileError = fileError ?? (isSubmitted && !file ? "Please attach your manuscript file." : null);

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit(onValid, reportInvalid)}
      sx={{ maxWidth: 820 }}
    >
      <Stack spacing={3}>
        {serverError && <Alert severity="error">{serverError}</Alert>}

        <TextField
          label="Manuscript Title"
          required
          {...register("title")}
          error={!!errors.title}
          helperText={errors.title?.message ?? "Minimum 10 characters"}
          fullWidth
        />

        <TextField
          label="Abstract"
          required
          {...register("abstract")}
          error={!!errors.abstract}
          helperText={
            <Box component="span" sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <span>{errors.abstract?.message ?? `${ABSTRACT_MIN}-${ABSTRACT_MAX} characters`}</span>
              <Box
                component="span"
                sx={{
                  flexShrink: 0,
                  fontVariantNumeric: "tabular-nums",
                  color:
                    abstractLength > ABSTRACT_MAX
                      ? "error.main"
                      : abstractLength >= ABSTRACT_MIN
                        ? "success.main"
                        : "text.secondary",
                }}
              >
                {abstractLength} / {ABSTRACT_MAX}
                {abstractLength < ABSTRACT_MIN ? ` (${ABSTRACT_MIN - abstractLength} more needed)` : ""}
              </Box>
            </Box>
          }
          multiline
          minRows={6}
          fullWidth
        />

        <TextField
          label="Keywords"
          required
          {...register("keywordsInput")}
          error={!!errors.keywordsInput}
          helperText={
            <Box component="span" sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
              <span>
                {errors.keywordsInput?.message ??
                  "Comma-separated, e.g. machine learning, nlp, ethics"}
              </span>
              <Box
                component="span"
                sx={{
                  flexShrink: 0,
                  color:
                    keywordCount > KEYWORDS_MAX
                      ? "error.main"
                      : keywordCount >= KEYWORDS_MIN
                        ? "success.main"
                        : "text.secondary",
                }}
              >
                {keywordCount} / {KEYWORDS_MIN}-{KEYWORDS_MAX}
              </Box>
            </Box>
          }
          fullWidth
        />

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Authors
          </Typography>
          <Stack spacing={2}>
            {fields.map((field, index) => (
              <Stack
                key={field.id}
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                alignItems={{ sm: "flex-start" }}
              >
                <TextField
                  label="Name"
                  size="small"
                  required
                  {...register(`authors.${index}.name`)}
                  error={!!errors.authors?.[index]?.name}
                  helperText={errors.authors?.[index]?.name?.message}
                  sx={{ flex: 1 }}
                />
                <TextField
                  label="Email"
                  size="small"
                  type="email"
                  required
                  {...register(`authors.${index}.email`)}
                  error={!!errors.authors?.[index]?.email}
                  helperText={errors.authors?.[index]?.email?.message}
                  sx={{ flex: 1 }}
                />
                <TextField
                  label="Affiliation"
                  size="small"
                  {...register(`authors.${index}.affiliation`)}
                  sx={{ flex: 1 }}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      defaultChecked={!!field.isCorresponding}
                      {...register(`authors.${index}.isCorresponding`)}
                    />
                  }
                  label="Corresponding"
                  sx={{ whiteSpace: "nowrap", mt: { sm: 0.25 } }}
                />
                <IconButton
                  aria-label="Remove author"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                  sx={{ alignSelf: { xs: "flex-end", sm: "flex-start" } }}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Stack>
            ))}
          </Stack>
          <Button
            startIcon={<AddIcon />}
            onClick={() => append({ name: "", email: "", affiliation: "", isCorresponding: false })}
            sx={{ mt: 2 }}
          >
            Add Author
          </Button>
        </Paper>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="flex-start">
          <TextField
            label="Corresponding Author Email"
            type="email"
            required
            autoComplete="email"
            {...register("correspondingEmail")}
            error={!!errors.correspondingEmail}
            helperText={errors.correspondingEmail?.message ?? "Decision and receipt emails go here"}
            fullWidth
          />
          <TextField
            label="Corresponding Author Mobile"
            type="tel"
            required
            autoComplete="tel"
            inputProps={{ inputMode: "tel" }}
            {...register("correspondingPhone")}
            error={!!errors.correspondingPhone}
            helperText={
              errors.correspondingPhone?.message ??
              "Required. 10-15 digits with country code, e.g. +91 98765 43210"
            }
            fullWidth
          />
        </Stack>

        <Paper
          id={FILE_SECTION_ID}
          variant="outlined"
          sx={{ p: 2.5, borderColor: showFileError ? "error.main" : undefined }}
        >
          <Typography variant="subtitle1" fontWeight={600} gutterBottom>
            Manuscript File *
          </Typography>
          <Button
            component="label"
            variant="outlined"
            color={showFileError ? "error" : "primary"}
            startIcon={
              checkingFile ? (
                <CircularProgress size={16} />
              ) : file ? (
                <InsertDriveFileOutlinedIcon />
              ) : (
                <UploadFileIcon />
              )
            }
            disabled={checkingFile}
            sx={{ maxWidth: "100%", "& .MuiButton-startIcon": { flexShrink: 0 } }}
          >
            <Box
              component="span"
              sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
            >
              {file ? file.name : "Choose PDF or Word file"}
            </Box>
            <input type="file" hidden accept={ACCEPT_ATTR} onChange={handleFileChange} />
          </Button>
          {file && !showFileError && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {(file.size / (1024 * 1024)).toFixed(2)} MB - looks good
            </Typography>
          )}
          {showFileError && (
            <Typography variant="body2" color="error" sx={{ mt: 1 }} role="alert">
              {showFileError}
            </Typography>
          )}
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
            Accepted formats: PDF, DOC, DOCX. Maximum size: {MAX_MANUSCRIPT_MB} MB.
          </Typography>
        </Paper>

        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            flexWrap="wrap"
            alignItems="center"
            justifyContent="space-between"
            sx={{ mb: 1.5 }}
          >
            <Typography variant="subtitle1" fontWeight={600}>
              Article Processing Charge (APC)
            </Typography>
            <Box
              component="span"
              sx={{
                px: 1.25,
                py: 0.4,
                borderRadius: "999px",
                bgcolor: "secondary.main",
                color: "#3a2a00",
                fontSize: "0.75rem",
                fontWeight: 700,
                letterSpacing: 0.3,
                whiteSpace: "nowrap",
              }}
            >
              Payable only after acceptance
            </Box>
          </Stack>
          <Alert severity="success" variant="outlined" sx={{ mb: 2 }}>
            <b>Nothing to pay today.</b> If your paper is accepted, the acceptance email explains how to pay the
            APC.
          </Alert>
          <Typography variant="body2" fontWeight={600} gutterBottom>
            The corresponding author&apos;s institution is located: *
          </Typography>
          <Box
            role="radiogroup"
            aria-label="Institution location"
            sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}
          >
            {[
              { value: "INDIA" as const, title: "In India", price: prices?.inr ?? "\u20b92,999" },
              { value: "INTERNATIONAL" as const, title: "Outside India", price: prices?.usd ?? "$99 USD" },
            ].map((o) => {
              const selected = apcRegion === o.value;
              return (
                <Box
                  key={o.value}
                  component="label"
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.25,
                    p: 1.5,
                    cursor: "pointer",
                    border: "2px solid",
                    borderColor: selected ? "primary.main" : errors.apcRegion ? "error.main" : "divider",
                    borderRadius: "8px",
                    bgcolor: selected ? "rgba(122,31,43,0.04)" : "background.paper",
                  }}
                >
                  <input
                    type="radio"
                    value={o.value}
                    {...register("apcRegion")}
                    style={{ accentColor: "#7a1f2b", width: 18, height: 18 }}
                  />
                  <Box>
                    <Typography variant="body2" fontWeight={700}>
                      {o.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      APC if accepted: <b>{o.price}</b>
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>
          {errors.apcRegion?.message && <FormHelperText error>{errors.apcRegion.message}</FormHelperText>}

          {apcRegion === "INTERNATIONAL" && (
            <Box sx={{ mt: 2 }}>
              <FormControlLabel
                control={<Checkbox {...register("apcWaiverRequested")} checked={!!waiverRequested} />}
                label={
                  <Typography variant="body2">
                    Request an APC waiver (authors in low-income or lower-middle-income economies, as classified by the
                    World Bank)
                  </Typography>
                }
              />
              {waiverRequested && (
                <Stack spacing={2} sx={{ mt: 1 }}>
                  <TextField
                    label="Country of the corresponding author's institution"
                    size="small"
                    {...register("apcWaiverCountry")}
                    error={!!errors.apcWaiverCountry}
                    helperText={errors.apcWaiverCountry?.message}
                    fullWidth
                  />
                  <TextField
                    label="Reason for the waiver request"
                    size="small"
                    multiline
                    minRows={2}
                    {...register("apcWaiverReason")}
                    error={!!errors.apcWaiverReason}
                    helperText={errors.apcWaiverReason?.message ?? "The editors decide waivers independently of the peer review outcome."}
                    fullWidth
                  />
                </Stack>
              )}
            </Box>
          )}

          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
            See{" "}
            <MuiLink component={NextLink} href="/apc" target="_blank">
              Article Processing Charges
            </MuiLink>{" "}
            for what the APC covers, waivers and payment methods.
          </Typography>
        </Paper>

        <Box>
          <FormControlLabel
            control={<Checkbox {...register("consent")} />}
            label={
              <Typography variant="body2">
                I confirm this manuscript is original, is not under review elsewhere, and all
                co-authors approve this submission. I agree to the{" "}
                <MuiLink component={NextLink} href="/terms-and-conditions" target="_blank">
                  Terms and Conditions
                </MuiLink>{" "}
                and understand that the Article Processing Charge is payable only if the paper is
                accepted, under the{" "}
                <MuiLink component={NextLink} href="/refund-policy" target="_blank">
                  Refund &amp; Cancellation Policy
                </MuiLink>
                .
              </Typography>
            }
            sx={{ alignItems: "flex-start", "& .MuiCheckbox-root": { pt: 0.25 } }}
          />
          {errors.consent?.message && (
            <FormHelperText error sx={{ ml: 4 }}>
              {errors.consent.message}
            </FormHelperText>
          )}
        </Box>

        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={submitting || checkingFile}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {uploadPct !== null
            ? `Uploading manuscript... ${uploadPct}%`
            : submitting
              ? "Submitting..."
              : "Submit Manuscript"}
        </Button>
      </Stack>
    </Box>
  );
}
