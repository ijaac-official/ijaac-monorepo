"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useSnackbar } from "notistack";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import SendIcon from "@mui/icons-material/Send";

export interface ApcPanelProps {
  submissionId: string;
  submissionStatus: string;
  status: "DUE" | "PAID" | "WAIVED";
  settledReason?: string;
  region?: "INDIA" | "INTERNATIONAL";
  baseLabel: string;
  dueLabel: string;
  waiverPercent: number;
  waiverRequest?: { country: string; reason: string; requestedAt: string };
  payment?: { amountLabel: string; paymentId: string; receiptNumber?: string; paidAt: string };
  offline?: { note: string; recordedBy?: string; recordedAt: string };
  linkSentAt?: string;
  payUrl: string;
  /** False when the author pays in USD and international online payments are on hold. */
  onlinePayment: boolean;
}

const STATUS = {
  DUE: { label: "APC due", color: "warning" as const },
  PAID: { label: "APC paid", color: "success" as const },
  WAIVED: { label: "APC waived", color: "info" as const },
};

const REASON: Record<string, string> = {
  "editor-added": "Added by an editor - no APC applies.",
  legacy: "Submitted before the APC model - the fee was paid at submission.",
  coupon: "Settled by a 100% coupon.",
  waived: "Waived by the editors.",
};

const fmt = (iso?: string) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "");

export default function ApcPanel(p: ApcPanelProps) {
  const router = useRouter();
  const { enqueueSnackbar } = useSnackbar();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [offlineOpen, setOfflineOpen] = React.useState(false);
  const [note, setNote] = React.useState("");

  const act = async (body: Record<string, unknown>, success: string) => {
    setBusy(String(body.action));
    try {
      const res = await fetch(`/api/submissions/${p.submissionId}/apc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? "Could not update the APC");
      enqueueSnackbar(success, { variant: "success" });
      router.refresh();
      return true;
    } catch (err) {
      enqueueSnackbar(err instanceof Error ? err.message : "Could not update the APC", { variant: "error" });
      return false;
    } finally {
      setBusy(null);
    }
  };

  const accepted = p.submissionStatus === "APPROVED" || p.submissionStatus === "PUBLISHED";
  const editable = p.status !== "PAID" && !["editor-added", "legacy"].includes(p.settledReason ?? "");

  return (
    <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
        <Typography variant="subtitle1" fontWeight={600}>
          Article Processing Charge
        </Typography>
        <Chip size="small" label={STATUS[p.status].label} color={STATUS[p.status].color} />
      </Stack>

      {p.settledReason && REASON[p.settledReason] && p.status !== "DUE" && (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
          {REASON[p.settledReason]}
        </Typography>
      )}

      <Stack spacing={0.75}>
        <Row label="Institution">{p.region === "INTERNATIONAL" ? "Outside India" : p.region === "INDIA" ? "India" : "-"}</Row>
        <Row label="APC">{p.baseLabel}</Row>
        {p.waiverPercent > 0 && <Row label="Waiver">{p.waiverPercent}%</Row>}
        {p.status === "DUE" && <Row label="Amount due">{p.dueLabel}</Row>}
      </Stack>

      {p.waiverRequest && (
        <Alert severity={p.waiverPercent > 0 ? "success" : "warning"} sx={{ mt: 2 }}>
          <b>Waiver requested</b> - {p.waiverRequest.country}
          <Box sx={{ mt: 0.5, whiteSpace: "pre-line" }}>{p.waiverRequest.reason}</Box>
        </Alert>
      )}

      {p.payment && (
        <Box sx={{ mt: 2 }}>
          <Divider sx={{ mb: 1.5 }} />
          <Row label="Paid">{p.payment.amountLabel}</Row>
          <Row label="Date">{fmt(p.payment.paidAt)}</Row>
          {p.payment.receiptNumber && <Row label="Receipt">{p.payment.receiptNumber}</Row>}
          <Row label="Razorpay ID">{p.payment.paymentId}</Row>
        </Box>
      )}
      {p.offline && (
        <Alert severity="success" sx={{ mt: 2 }}>
          Marked paid offline on {fmt(p.offline.recordedAt)}
          {p.offline.recordedBy ? ` by ${p.offline.recordedBy}` : ""}: {p.offline.note}
        </Alert>
      )}

      {p.status === "DUE" && (
        <Box sx={{ mt: 2 }}>
          {!accepted && (
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
              The payment link is emailed automatically when you accept (approve) the paper.
            </Typography>
          )}
          {accepted && !p.onlinePayment && (
            <Alert severity="warning" sx={{ mb: 1.5 }}>
              International online payments are on hold (Fees &amp; Charges). Email the author payment instructions
              for {p.dueLabel}, then use <b>Mark as paid offline</b> once the money arrives.
            </Alert>
          )}
          {accepted && p.onlinePayment && (
            <>
              <Typography variant="caption" color="text.secondary" display="block">
                {p.linkSentAt ? `Payment link last emailed ${fmt(p.linkSentAt)}` : "Payment link not emailed yet"}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1, mb: 1.5 }} flexWrap="wrap" useFlexGap>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={<SendIcon />}
                  disabled={!!busy}
                  onClick={() => act({ action: "send-link" }, "Payment link emailed to the corresponding author")}
                >
                  {p.linkSentAt ? "Resend payment link" : "Email payment link"}
                </Button>
                <Button
                  size="small"
                  startIcon={<ContentCopyIcon />}
                  onClick={() => {
                    void navigator.clipboard.writeText(p.payUrl);
                    enqueueSnackbar("Payment link copied", { variant: "success" });
                  }}
                >
                  Copy link
                </Button>
              </Stack>
            </>
          )}
        </Box>
      )}

      {editable && (
        <>
          <Divider sx={{ my: 1.5 }} />
          <Stack spacing={1.5}>
            <TextField
              select
              size="small"
              label="Institution location"
              value={p.region ?? ""}
              onChange={(e) => act({ action: "region", region: e.target.value }, "Region updated")}
              disabled={!!busy}
            >
              <MenuItem value="INDIA">India (INR)</MenuItem>
              <MenuItem value="INTERNATIONAL">Outside India (USD)</MenuItem>
            </TextField>
            <TextField
              select
              size="small"
              label="APC waiver"
              value={String(p.waiverPercent)}
              onChange={(e) => {
                const percent = Number(e.target.value);
                void act(
                  { action: "waive", percent },
                  percent === 0 ? "Waiver removed" : `${percent}% waiver granted${percent === 100 ? " - no payment needed" : ""}`
                );
              }}
              disabled={!!busy}
              helperText="Low-income economies: 100%. Lower-middle-income (outside India): 50%."
            >
              <MenuItem value="0">No waiver</MenuItem>
              <MenuItem value="50">Partial waiver (50%)</MenuItem>
              <MenuItem value="100">Full waiver (100%)</MenuItem>
            </TextField>
            {p.status === "DUE" && (
              <Button size="small" onClick={() => setOfflineOpen(true)} disabled={!!busy} sx={{ alignSelf: "flex-start" }}>
                Mark as paid offline...
              </Button>
            )}
          </Stack>
        </>
      )}

      <Dialog open={offlineOpen} onClose={() => setOfflineOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Record an offline APC payment</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Use this when the author paid outside the website, for example by bank transfer or an admin payment link.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            label="Note (amount, method, reference)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            multiline
            minRows={2}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOfflineOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={note.trim().length < 3 || !!busy}
            onClick={async () => {
              if (await act({ action: "mark-paid", note: note.trim() }, "APC recorded as paid")) {
                setOfflineOpen(false);
                setNote("");
              }
            }}
          >
            Mark as paid
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ textAlign: "right", overflowWrap: "anywhere" }}>
        {children}
      </Typography>
    </Stack>
  );
}
