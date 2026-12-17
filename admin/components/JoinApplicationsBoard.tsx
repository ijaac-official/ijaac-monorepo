"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSnackbar } from "notistack";
import {
  JOIN_FIELD_SECTIONS,
  type BoardRole,
  type JoinApplication,
  type JoinApplicationStatus,
  type JoinApplicationType,
} from "@ijaac/shared";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import EditIcon from "@mui/icons-material/Edit";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";

const ROLE_OPTIONS: { value: BoardRole; label: string }[] = [
  { value: "MEMBER", label: "Editorial Board Member" },
  { value: "ASSOCIATE_EDITOR", label: "Associate Editor" },
  { value: "ADVISORY_BOARD", label: "Advisory Board Member" },
  { value: "EDITOR_IN_CHIEF", label: "Editor-in-Chief" },
];
const roleLabel = (r?: BoardRole) => ROLE_OPTIONS.find((o) => o.value === r)?.label ?? "";
const TYPE_LABEL: Record<JoinApplicationType, string> = { BOARD: "Editorial Board", REVIEWER: "Reviewer" };
const STATUS_COLOR: Record<JoinApplicationStatus, "warning" | "success" | "default"> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "default",
};
const STATUS_LABEL: Record<JoinApplicationStatus, string> = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Declined" };

const fmt = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

const photoSrc = (a: JoinApplication) => (a.photoKey ? `/api/join-applications/${a.id}/photo` : undefined);

async function readError(res: Response, fallback: string) {
  const body = await res.json().catch(() => null);
  return { message: typeof body?.error === "string" ? body.error : fallback, fieldErrors: body?.fieldErrors };
}

export default function JoinApplicationsBoard({
  applications,
  frontendUrl,
}: {
  applications: JoinApplication[];
  frontendUrl: string;
}) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const [tab, setTab] = React.useState<JoinApplicationStatus>("PENDING");
  const [type, setType] = React.useState<"ALL" | JoinApplicationType>("ALL");
  const [viewId, setViewId] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState<JoinApplication | null>(null);
  const [approving, setApproving] = React.useState<JoinApplication | null>(null);
  const [declining, setDeclining] = React.useState<JoinApplication | null>(null);

  const counts = React.useMemo(() => {
    const c: Record<JoinApplicationStatus, number> = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
    for (const a of applications) c[a.status]++;
    return c;
  }, [applications]);

  const shown = applications.filter((a) => a.status === tab && (type === "ALL" || a.applyAs === type));
  const viewing = applications.find((a) => a.id === viewId) ?? null;

  return (
    <>
      <Paper variant="outlined" sx={{ mb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, pr: 2 }}>
          <Tabs value={tab} onChange={(_e, v) => setTab(v)} variant="scrollable" allowScrollButtonsMobile>
            {(["PENDING", "APPROVED", "REJECTED"] as JoinApplicationStatus[]).map((s) => (
              <Tab key={s} value={s} label={`${STATUS_LABEL[s]} (${counts[s]})`} />
            ))}
          </Tabs>
          <ToggleButtonGroup size="small" exclusive value={type} onChange={(_e, v) => v && setType(v)} sx={{ py: 1 }}>
            <ToggleButton value="ALL">All</ToggleButton>
            <ToggleButton value="BOARD">Editorial Board</ToggleButton>
            <ToggleButton value="REVIEWER">Reviewer</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Paper>

      {shown.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: "center" }}>
          <Typography color="text.secondary">No {STATUS_LABEL[tab].toLowerCase()} applications.</Typography>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {shown.map((a) => (
            <Paper key={a.id} variant="outlined" sx={{ p: 2, display: "flex", gap: 2, alignItems: "center", flexWrap: { xs: "wrap", sm: "nowrap" } }}>
              <Avatar src={photoSrc(a)} alt={a.name} sx={{ width: 52, height: 52 }}>
                {a.name.charAt(0)}
              </Avatar>
              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                  <Typography fontWeight={700}>{a.name}</Typography>
                  <Chip size="small" label={TYPE_LABEL[a.applyAs]} color={a.applyAs === "BOARD" ? "primary" : "secondary"} variant="outlined" />
                  {a.status === "APPROVED" && a.approvedRole && <Chip size="small" label={roleLabel(a.approvedRole)} />}
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                  {[a.designation, a.department, a.affiliation].filter(Boolean).join(", ")}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {a.specialization} - {a.qualification} - applied {fmt(a.submittedAt)}
                  {a.decidedAt ? ` - ${STATUS_LABEL[a.status].toLowerCase()} ${fmt(a.decidedAt)}` : ""}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                <Button size="small" startIcon={<VisibilityOutlinedIcon />} onClick={() => setViewId(a.id)}>
                  View
                </Button>
                {a.status !== "APPROVED" && (
                  <Button size="small" variant="contained" startIcon={<CheckIcon />} onClick={() => setApproving(a)}>
                    Approve
                  </Button>
                )}
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}

      {viewing && (
        <DetailDialog
          app={viewing}
          frontendUrl={frontendUrl}
          onClose={() => setViewId(null)}
          onEdit={() => setEditing(viewing)}
          onApprove={() => setApproving(viewing)}
          onDecline={() => setDeclining(viewing)}
        />
      )}
      {editing && (
        <EditDialog
          app={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            enqueueSnackbar("Application updated", { variant: "success" });
            router.refresh();
          }}
        />
      )}
      {approving && (
        <ApproveDialog
          app={approving}
          onClose={() => setApproving(null)}
          onDone={(msg, variant) => {
            setApproving(null);
            setViewId(null);
            enqueueSnackbar(msg, { variant });
            router.refresh();
          }}
        />
      )}
      {declining && (
        <DeclineDialog
          app={declining}
          onClose={() => setDeclining(null)}
          onDone={(msg) => {
            setDeclining(null);
            setViewId(null);
            enqueueSnackbar(msg, { variant: "success" });
            router.refresh();
          }}
        />
      )}
    </>
  );
}

function DetailDialog({
  app,
  frontendUrl,
  onClose,
  onEdit,
  onApprove,
  onDecline,
}: {
  app: JoinApplication;
  frontendUrl: string;
  onClose: () => void;
  onEdit: () => void;
  onApprove: () => void;
  onDecline: () => void;
}) {
  const publicUrl = app.editorialBoardMemberId
    ? `${frontendUrl}/editorial-board/${app.editorialBoardMemberId}`
    : app.reviewerId
      ? `${frontendUrl}/reviewers/${app.reviewerId}`
      : undefined;
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle sx={{ display: "flex", gap: 2, alignItems: "center" }}>
        <Avatar src={photoSrc(app)} alt={app.name} sx={{ width: 64, height: 64 }}>
          {app.name.charAt(0)}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h6" fontWeight={700}>
            {app.name}
          </Typography>
          <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
            <Chip size="small" label={`Applying as: ${TYPE_LABEL[app.applyAs]}`} color="primary" variant="outlined" />
            <Chip size="small" label={STATUS_LABEL[app.status]} color={STATUS_COLOR[app.status]} />
            {app.approvedRole && <Chip size="small" label={roleLabel(app.approvedRole)} />}
          </Stack>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="caption" color="text.secondary">
          Applied {fmt(app.submittedAt)}
          {app.decidedAt ? ` - ${STATUS_LABEL[app.status]} ${fmt(app.decidedAt)}${app.decidedBy ? ` by ${app.decidedBy}` : ""}` : ""}
        </Typography>
        {app.status === "REJECTED" && app.decisionNote && (
          <Alert severity="info" sx={{ mt: 1 }}>
            Decision note: {app.decisionNote}
          </Alert>
        )}
        {JOIN_FIELD_SECTIONS.map((section) => {
          const rows = section.fields
            .map((f) => ({ label: f.label, value: app[f.key] }))
            .filter((r) => r.value !== undefined && r.value !== null && String(r.value).trim() !== "");
          if (!rows.length) return null;
          return (
            <Box key={section.id} sx={{ mt: 2.5 }}>
              <Typography variant="overline" color="primary" fontWeight={700}>
                {section.title}
              </Typography>
              <Divider sx={{ mb: 1 }} />
              <Box
                component="dl"
                sx={{ m: 0, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "220px minmax(0,1fr)" }, columnGap: 2, rowGap: 1 }}
              >
                {rows.map((r) => (
                  <Box key={r.label} sx={{ display: "contents" }}>
                    <Typography component="dt" variant="body2" color="text.secondary">
                      {r.label}
                    </Typography>
                    <Typography component="dd" variant="body2" sx={{ m: 0, whiteSpace: "pre-line", overflowWrap: "anywhere" }}>
                      {/^https?:\/\//.test(String(r.value)) ? (
                        <a href={String(r.value)} target="_blank" rel="noopener noreferrer">
                          {String(r.value)}
                        </a>
                      ) : (
                        String(r.value)
                      )}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          );
        })}
      </DialogContent>
      <DialogActions sx={{ flexWrap: "wrap", gap: 1 }}>
        {publicUrl && (
          <Button href={publicUrl} target="_blank" rel="noopener noreferrer" startIcon={<OpenInNewIcon />} sx={{ mr: "auto" }}>
            View public profile
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
        {app.status !== "APPROVED" && (
          <>
            <Button startIcon={<EditIcon />} onClick={onEdit}>
              Edit
            </Button>
            {app.status === "PENDING" && (
              <Button color="error" startIcon={<CloseIcon />} onClick={onDecline}>
                Decline
              </Button>
            )}
            <Button variant="contained" startIcon={<CheckIcon />} onClick={onApprove}>
              Approve
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

function EditDialog({ app, onClose, onSaved }: { app: JoinApplication; onClose: () => void; onSaved: () => void }) {
  const [applyAs, setApplyAs] = React.useState<JoinApplicationType>(app.applyAs);
  const [values, setValues] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(
      JOIN_FIELD_SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, app[f.key] === undefined ? "" : String(app[f.key])])
    )
  );
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/join-applications/${app.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, applyAs }),
      });
      if (!res.ok) {
        const e = await readError(res, "Could not save");
        const fe: Record<string, string> = {};
        for (const [k, v] of Object.entries((e.fieldErrors ?? {}) as Record<string, string[]>)) if (v?.[0]) fe[k] = v[0];
        setErrors(fe);
        throw new Error(e.message);
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" scroll="paper">
      <DialogTitle>Edit application - {app.name}</DialogTitle>
      <DialogContent dividers>
        <TextField
          select
          label="Applying as"
          value={applyAs}
          onChange={(e) => setApplyAs(e.target.value as JoinApplicationType)}
          sx={{ mt: 1, mb: 1, minWidth: 260 }}
        >
          <MenuItem value="BOARD">Editorial Board Member</MenuItem>
          <MenuItem value="REVIEWER">Reviewer</MenuItem>
        </TextField>
        {JOIN_FIELD_SECTIONS.map((section) => (
          <Box key={section.id} sx={{ mt: 2 }}>
            <Typography variant="overline" color="text.secondary">
              {section.title}
            </Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, mt: 1 }}>
              {section.fields.map((f) => (
                <TextField
                  key={f.key}
                  label={f.label}
                  required={f.required}
                  type={f.type === "number" ? "number" : "text"}
                  value={values[f.key]}
                  onChange={(e) => {
                    setValues((v) => ({ ...v, [f.key]: e.target.value }));
                    setErrors((x) => ({ ...x, [f.key]: "" }));
                  }}
                  error={!!errors[f.key]}
                  helperText={errors[f.key] || f.helper}
                  multiline={!!f.multiline}
                  minRows={f.multiline}
                  fullWidth
                  sx={{ gridColumn: { xs: "1 / -1", sm: f.half ? "auto" : "1 / -1" } }}
                />
              ))}
            </Box>
          </Box>
        ))}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={saving} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : undefined}>
          Save changes
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function ApproveDialog({
  app,
  onClose,
  onDone,
}: {
  app: JoinApplication;
  onClose: () => void;
  onDone: (msg: string, variant: "success" | "warning") => void;
}) {
  const [role, setRole] = React.useState<BoardRole>("MEMBER");
  const [sendEmail, setSendEmail] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const board = app.applyAs === "BOARD";

  const approve = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/join-applications/${app.id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: board ? role : undefined, sendEmail }),
      });
      if (!res.ok) throw new Error((await readError(res, "Approval failed")).message);
      const body = await res.json();
      const where = board ? `on the Editorial Board as ${roleLabel(role)}` : "on the Reviewer Panel";
      if (sendEmail && !body.emailSent) {
        onDone(`${app.name} is now published ${where}, but the email could not be sent: ${body.emailError ?? "unknown error"}`, "warning");
      } else {
        onDone(`${app.name} is now published ${where}${sendEmail ? " - welcome email sent" : ""}`, "success");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Approval failed");
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Approve {app.name}?</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {board
            ? "This publishes their profile on the Editorial Board page of the website."
            : "This publishes their profile on the Reviewers page and makes them available for review assignments."}
        </Typography>
        {board && (
          <TextField select fullWidth label="Board position" value={role} onChange={(e) => setRole(e.target.value as BoardRole)} sx={{ mb: 2 }}>
            {ROLE_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </TextField>
        )}
        <FormControlLabel
          control={<Checkbox checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />}
          label={
            board
              ? `Send the welcome and appointment email to ${app.email}`
              : `Send the reviewer approval email to ${app.email}`
          }
        />
        {error && (
          <Alert severity="error" sx={{ mt: 1 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant="contained" onClick={approve} disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <CheckIcon />}>
          Approve &amp; publish
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function DeclineDialog({ app, onClose, onDone }: { app: JoinApplication; onClose: () => void; onDone: (msg: string) => void }) {
  const [note, setNote] = React.useState("");
  const [notify, setNotify] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const decline = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/join-applications/${app.id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: note.trim() || undefined, notify }),
      });
      if (!res.ok) throw new Error((await readError(res, "Could not decline")).message);
      const body = await res.json();
      onDone(`Application declined${notify ? (body.emailSent ? " - applicant notified" : " (email failed to send)") : ""}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not decline");
      setBusy(false);
    }
  };

  return (
    <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Decline {app.name}&apos;s application?</DialogTitle>
      <DialogContent>
        <TextField
          label="Note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          multiline
          minRows={3}
          fullWidth
          helperText={notify ? "Included in the email to the applicant" : "Kept for the editors only"}
          sx={{ mt: 1 }}
        />
        <FormControlLabel
          control={<Checkbox checked={notify} onChange={(e) => setNotify(e.target.checked)} />}
          label={`Send a courteous decline email to ${app.email}`}
        />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button color="error" variant="contained" onClick={decline} disabled={busy}>
          Decline
        </Button>
      </DialogActions>
    </Dialog>
  );
}
