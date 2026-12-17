"use client";

import * as React from "react";
import Script from "next/script";
import NextLink from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import MuiLink from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import SecurePaymentBadge from "@/components/SecurePaymentBadge";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export default function ApcPayment(props: {
  submissionId: string;
  token: string;
  title: string;
  authors: string[];
  email: string;
  phone?: string;
  status: "DUE" | "PAID" | "WAIVED";
  currency: "INR" | "USD";
  baseLabel: string;
  dueMinor: number;
  dueLabel: string;
  waiverPercent: number;
  /** False while online USD payments are on hold - the office sends instructions instead. */
  onlinePayment: boolean;
}) {
  const [coupon, setCoupon] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState<null | "paid" | "waived">(null);

  const settled = done ?? (props.status === "PAID" ? "paid" : props.status === "WAIVED" ? "waived" : null);

  const pay = async () => {
    setBusy(true);
    setError(null);
    try {
      const orderRes = await fetch(`/api/apc/${props.submissionId}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: props.token, couponCode: coupon.trim() || undefined }),
      });
      const order = await orderRes.json().catch(() => null);
      if (!orderRes.ok) throw new Error(order?.error ?? "Could not start the payment");
      if (order.free) {
        setDone("waived");
        return;
      }
      if (typeof window.Razorpay !== "function") throw new Error("The payment window is still loading. Please try again.");

      await new Promise<void>((resolve, reject) => {
        const checkout = new window.Razorpay({
          key: order.keyId,
          order_id: order.orderId,
          amount: order.amount,
          currency: order.currency,
          name: "IJAAC",
          description: "Article Processing Charge (APC)",
          prefill: { email: props.email, contact: props.phone },
          notes: { submission: props.submissionId },
          theme: { color: "#7a1f2b" },
          handler: async (response: RazorpayResponse) => {
            try {
              const res = await fetch(`/api/apc/${props.submissionId}/confirm`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ t: props.token, ...response }),
              });
              const body = await res.json().catch(() => null);
              if (!res.ok) throw new Error(body?.error ?? "Payment could not be confirmed");
              resolve();
            } catch (err) {
              reject(err);
            }
          },
          modal: { ondismiss: () => reject(new Error("Payment was cancelled.")) },
        });
        checkout.open();
      });
      setDone("paid");
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message}${err.message.includes("cancelled") ? "" : " If money was deducted, do not pay again - write to ijaac.official@gmail.com with your submission ID."}`
          : "Payment failed"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Stack spacing={3}>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />

      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 2 }}>
        <Typography variant="overline" color="secondary.dark" fontWeight={700}>
          Accepted article
        </Typography>
        <Typography variant="h6" component="h2" fontWeight={700} sx={{ lineHeight: 1.35 }}>
          {props.title}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {props.authors.join(", ")}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Submission ID: {props.submissionId}
        </Typography>
      </Paper>

      {settled ? (
        <Paper variant="outlined" sx={{ p: { xs: 3, md: 4 }, borderRadius: 2, textAlign: "center" }}>
          <CheckCircleIcon sx={{ fontSize: 52, color: "success.main", mb: 1 }} />
          <Typography variant="h6" fontWeight={700} gutterBottom>
            {settled === "paid" ? "Payment received - thank you" : "No payment is due"}
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 520, mx: "auto" }}>
            {settled === "paid"
              ? "A receipt has been emailed to the corresponding author. Your article now proceeds to publication, and each author will receive their certificate and the published article by email."
              : "The APC for this article has been waived. Your article proceeds to publication, and each author will receive their certificate and the published article by email."}
          </Typography>
        </Paper>
      ) : (
        <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 3.5 }, borderRadius: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} gutterBottom>
            Payment summary
          </Typography>
          <Stack spacing={1}>
            <Stack direction="row" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">
                Article Processing Charge ({props.currency === "USD" ? "institutions outside India" : "institutions in India"})
              </Typography>
              <Typography variant="body2">{props.baseLabel}</Typography>
            </Stack>
            {props.waiverPercent > 0 && (
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="body2" color="success.main">
                  APC waiver ({props.waiverPercent}%)
                </Typography>
                <Typography variant="body2" color="success.main">
                  applied
                </Typography>
              </Stack>
            )}
            <Stack direction="row" justifyContent="space-between" sx={{ pt: 1, borderTop: 1, borderColor: "divider" }}>
              <Typography fontWeight={700}>Amount due</Typography>
              <Typography fontWeight={700} color="primary.main">
                {props.dueLabel}
              </Typography>
            </Stack>
          </Stack>

          {!props.onlinePayment ? (
            <Alert severity="info" sx={{ mt: 2.5 }}>
              <b>The editorial office will email you payment instructions.</b> Online card payment for authors at
              institutions outside India is not available yet. If you have not heard from us within 2 working days,
              write to ijaac.official@gmail.com with your submission ID.
            </Alert>
          ) : (
          <>
          <TextField
            label="Coupon code (optional)"
            size="small"
            value={coupon}
            onChange={(e) => setCoupon(e.target.value.toUpperCase())}
            sx={{ mt: 2.5, maxWidth: 320 }}
            fullWidth
            helperText="Any discount is applied when you continue."
          />

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          <Box sx={{ mt: 2.5, display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 2, alignItems: { sm: "center" } }}>
            <Button
              variant="contained"
              size="large"
              onClick={pay}
              disabled={busy}
              startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <LockOutlinedIcon />}
            >
              {busy ? "Processing..." : `Pay ${props.dueLabel}`}
            </Button>
            <SecurePaymentBadge />
          </Box>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
            {props.currency === "USD"
              ? "Pay by international credit or debit card. "
              : "Pay by UPI, card, net banking or wallet. "}
            A receipt is emailed after payment. See the{" "}
            <MuiLink component={NextLink} href="/apc" target="_blank">
              APC policy
            </MuiLink>{" "}
            and{" "}
            <MuiLink component={NextLink} href="/refund-policy" target="_blank">
              Refund &amp; Cancellation Policy
            </MuiLink>
            .
          </Typography>
          </>
          )}
        </Paper>
      )}
    </Stack>
  );
}
