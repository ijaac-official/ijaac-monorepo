"use client";

import * as React from "react";
import Link from "next/link";
import { JOIN_FIELD_SECTIONS, joinApplicationSchema, type JoinApplicationType, type JoinFieldDef } from "@ijaac/shared";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import CircularProgress from "@mui/material/CircularProgress";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Groups2OutlinedIcon from "@mui/icons-material/Groups2Outlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import SendIcon from "@mui/icons-material/Send";

type Values = Record<string, string>;
type Errors = Record<string, string | undefined>;

const ALL_FIELDS: JoinFieldDef[] = JOIN_FIELD_SECTIONS.flatMap((s) => s.fields);
const INITIAL: Values = Object.fromEntries(ALL_FIELDS.map((f) => [f.key, ""]));
const MAX_PHOTO = 2 * 1024 * 1024;

const OPTIONS: { value: JoinApplicationType; title: string; body: string; icon: React.ReactNode }[] = [
  {
    value: "BOARD",
    title: "Editorial Board Member",
    body: "Help shape the journal: evaluate manuscripts in your field, recommend reviewers and uphold editorial standards.",
    icon: <Groups2OutlinedIcon />,
  },
  {
    value: "REVIEWER",
    title: "Reviewer",
    body: "Review manuscripts in your area of expertise under IJAAC's double-blind peer review process.",
    icon: <FactCheckOutlinedIcon />,
  },
];

function SectionCard({ index, title, description, children }: { index: number; title: string; description?: string; children: React.ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 2 }}>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1.5, mb: description ? 0.5 : 2.5 }}>
        <Typography component="span" sx={{ fontWeight: 700, color: "secondary.dark", fontSize: 14, letterSpacing: 1 }}>
          {String(index).padStart(2, "0")}
        </Typography>
        <Typography variant="h6" component="h2" fontWeight={700}>
          {title}
        </Typography>
      </Box>
      {description && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          {description}
        </Typography>
      )}
      {children}
    </Paper>
  );
}

export default function JoinApplicationForm({ initialType }: { initialType?: JoinApplicationType }) {
  const [applyAs, setApplyAs] = React.useState<JoinApplicationType | "">(initialType ?? "");
  const [values, setValues] = React.useState<Values>(INITIAL);
  const [errors, setErrors] = React.useState<Errors>({});
  const [consent, setConsent] = React.useState(false);
  const [photo, setPhoto] = React.useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = React.useState<string>("");
  const [website, setWebsite] = React.useState(""); // honeypot
  const [submitting, setSubmitting] = React.useState(false);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<{ type: JoinApplicationType; name: string; email: string } | null>(null);

  React.useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  const set = (key: string, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const pickPhoto = (file: File | null) => {
    setErrors((e) => ({ ...e, photo: undefined }));
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setErrors((e) => ({ ...e, photo: "Choose a JPG, PNG or WEBP image" }));
      return;
    }
    if (file.size > MAX_PHOTO) {
      setErrors((e) => ({ ...e, photo: "The photo must be 2 MB or smaller" }));
      return;
    }
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const payload = { ...values, applyAs: applyAs || undefined, consent };
    const parsed = joinApplicationSchema.safeParse(payload);
    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
      const next: Errors = {};
      for (const [k, v] of Object.entries(fe)) if (v?.[0]) next[k] = v[0];
      setErrors(next);
      setServerError("Please complete the highlighted fields.");
      const first = ["applyAs", ...ALL_FIELDS.map((f) => f.key), "consent"].find((k) => next[k]);
      if (first) document.getElementById(`join-${first}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("payload", JSON.stringify(payload));
      if (photo) fd.append("photo", photo);
      fd.append("website", website);
      const res = await fetch("/api/join", { method: "POST", body: fd });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const fe = (body?.fieldErrors ?? {}) as Record<string, string[] | undefined>;
        const next: Errors = {};
        for (const [k, v] of Object.entries(fe)) if (v?.[0]) next[k] = v[0];
        setErrors(next);
        throw new Error(typeof body?.error === "string" ? body.error : "Could not submit your application");
      }
      setDone({ type: parsed.data.applyAs, name: parsed.data.name, email: parsed.data.email });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Could not submit your application");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <Paper variant="outlined" sx={{ p: { xs: 3, md: 5 }, borderRadius: 2, textAlign: "center" }}>
        <CheckCircleIcon sx={{ fontSize: 56, color: "success.main", mb: 1.5 }} />
        <Typography variant="h5" component="h2" fontWeight={700} gutterBottom>
          Thank you, your application has been submitted
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 560, mx: "auto", mb: 1 }}>
          Your application to join the {done.type === "BOARD" ? "IJAAC Editorial Board" : "IJAAC Reviewer Panel"} is
          now with the editorial office. A confirmation has been sent to <b>{done.email}</b>.
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 560, mx: "auto", mb: 3 }}>
          We usually respond within 7 working days. Your profile appears on the website only after the editors approve it.
        </Typography>
        <Button component={Link} href="/editorial-board" variant="contained">
          Back to the Editorial Board
        </Button>
      </Paper>
    );
  }

  const field = (f: JoinFieldDef) => (
    <TextField
      key={f.key}
      id={`join-${f.key}`}
      label={f.label}
      required={f.required}
      type={f.type === "number" ? "number" : f.type ?? "text"}
      value={values[f.key]}
      onChange={(e) => set(f.key, e.target.value)}
      placeholder={f.placeholder}
      error={!!errors[f.key]}
      helperText={errors[f.key] ?? f.helper}
      multiline={!!f.multiline}
      minRows={f.multiline}
      inputProps={f.type === "number" ? { min: 0, max: 70 } : undefined}
      fullWidth
      sx={{ gridColumn: { xs: "1 / -1", sm: f.half ? "auto" : "1 / -1" } }}
    />
  );

  return (
    <Box component="form" onSubmit={submit} noValidate sx={{ display: "grid", gap: 3 }}>
      {/* 01 - choice */}
      <SectionCard index={1} title="I would like to join IJAAC as">
        <Box
          id="join-applyAs"
          role="radiogroup"
          aria-label="Join as"
          sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}
        >
          {OPTIONS.map((o) => {
            const selected = applyAs === o.value;
            return (
              <Box
                key={o.value}
                component="label"
                sx={{
                  display: "flex",
                  gap: 1.5,
                  p: 2,
                  cursor: "pointer",
                  border: "2px solid",
                  borderColor: selected ? "primary.main" : "divider",
                  borderRadius: 2,
                  bgcolor: selected ? "rgba(122,31,43,0.04)" : "background.paper",
                  transition: "border-color 0.15s, background-color 0.15s",
                  "&:hover": { borderColor: "primary.main" },
                  "&:focus-within": { outline: "2px solid", outlineColor: "secondary.main", outlineOffset: 2 },
                }}
              >
                <input
                  type="radio"
                  name="applyAs"
                  value={o.value}
                  checked={selected}
                  onChange={() => {
                    setApplyAs(o.value);
                    setErrors((e) => ({ ...e, applyAs: undefined }));
                  }}
                  style={{ marginTop: 4, accentColor: "#7a1f2b", width: 18, height: 18, flexShrink: 0 }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "primary.main", mb: 0.5 }}>
                    {o.icon}
                    <Typography fontWeight={700} color="text.primary">
                      {o.title}
                    </Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary">
                    {o.body}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
        {errors.applyAs && <FormHelperText error sx={{ mt: 1 }}>{errors.applyAs}</FormHelperText>}
      </SectionCard>

      {JOIN_FIELD_SECTIONS.map((section, i) => (
        <SectionCard key={section.id} index={i + 2} title={section.title} description={section.description}>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2.5 }}>
            {section.fields.map(field)}
            {section.id === "personal" && (
              <Box sx={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 2.5, flexWrap: "wrap" }}>
                <Avatar src={photoPreview || undefined} sx={{ width: 84, height: 84, bgcolor: "grey.200", color: "grey.500" }}>
                  <PhotoCameraOutlinedIcon />
                </Avatar>
                <Box>
                  <Button component="label" variant="outlined" startIcon={<PhotoCameraOutlinedIcon />}>
                    {photo ? "Change photo" : "Upload profile photo"}
                    <input hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => pickPhoto(e.target.files?.[0] ?? null)} />
                  </Button>
                  <FormHelperText error={!!errors.photo}>
                    {errors.photo ?? "Recommended: a recent, professional, square photo. JPG, PNG or WEBP, up to 2 MB."}
                  </FormHelperText>
                </Box>
              </Box>
            )}
          </Box>
        </SectionCard>
      ))}

      <SectionCard index={JOIN_FIELD_SECTIONS.length + 2} title="Declaration">
        <FormControlLabel
          id="join-consent"
          sx={{ alignItems: "flex-start", m: 0 }}
          control={
            <Checkbox
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                setErrors((x) => ({ ...x, consent: undefined }));
              }}
              sx={{ mt: -0.75 }}
            />
          }
          label={
            <Typography variant="body2" color="text.secondary">
              I confirm that the information I have provided is accurate and complete. I agree that, if my application
              is approved, my name, photo, position, qualification and academic profile may be published on the IJAAC
              website, and that the editorial office may contact me about journal work.
            </Typography>
          }
        />
        {errors.consent && <FormHelperText error>{errors.consent}</FormHelperText>}
      </SectionCard>

      {/* honeypot - hidden from people, filled only by bots */}
      <Box aria-hidden sx={{ position: "absolute", left: -10000, width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </Box>

      {serverError && <Alert severity="error">{serverError}</Alert>}

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : <SendIcon />}
        >
          {submitting ? "Submitting..." : "Submit application"}
        </Button>
        <Typography variant="body2" color="text.secondary">
          Fields marked * are required. You will receive a confirmation email.
        </Typography>
      </Stack>
    </Box>
  );
}
