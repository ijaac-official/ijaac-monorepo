import type { ApcRegion, ApcStatus, JournalSettings, Submission } from "./types";

export const DEFAULT_APC_INR_PAISE = 299900;
export const DEFAULT_APC_USD_CENTS = 9900;

export interface ApcInfo {
  region?: ApcRegion;
  currency: "INR" | "USD";
  /** Full APC before waivers, in minor units (paise or cents). */
  baseMinor: number;
  waiverPercent: number;
  /** Amount due after the waiver, in minor units. */
  dueMinor: number;
  status: ApcStatus;
  /** Why the paper is settled without a website payment, when that applies. */
  settledReason?: "paid" | "paid-offline" | "waived" | "coupon" | "editor-added" | "legacy";
}

/**
 * APC position of a submission. Papers from before the APC model paid (or
 * used a coupon) at submission, and papers added by an editor carry no APC,
 * so they count as settled.
 */
export function apcInfo(s: Submission, settings: Pick<JournalSettings, "paperFeeInPaise" | "apcUsdCents">): ApcInfo {
  const region = s.apcRegion;
  const currency = region === "INTERNATIONAL" ? "USD" : "INR";
  const baseMinor = currency === "USD" ? settings.apcUsdCents : settings.paperFeeInPaise;
  const waiverPercent = Math.min(100, Math.max(0, s.apcWaiverPercent ?? 0));
  const dueMinor = waiverPercent >= 100 ? 0 : Math.round(baseMinor * (1 - waiverPercent / 100));
  const base = { region, currency, baseMinor, waiverPercent, dueMinor } as const;

  if (s.apcOfflinePayment) return { ...base, status: "PAID", settledReason: "paid-offline" };
  if (s.apcStatus === "PAID" || (s.payment && s.apcStatus !== undefined)) return { ...base, status: "PAID", settledReason: "paid" };
  if (s.apcStatus === "WAIVED" || waiverPercent >= 100) return { ...base, status: "WAIVED", settledReason: "waived" };
  if (s.apcStatus === "DUE") return { ...base, status: "DUE" };
  // No apcStatus: created before the APC model, or by an editor.
  if (s.source === "ADMIN") return { ...base, status: "WAIVED", settledReason: "editor-added" };
  if (s.payment) return { ...base, status: "PAID", settledReason: "legacy" };
  if (s.couponCode) return { ...base, status: "WAIVED", settledReason: "coupon" };
  return { ...base, status: "PAID", settledReason: "legacy" };
}

export function formatApc(minor: number, currency: "INR" | "USD"): string {
  const v = minor / 100;
  return currency === "USD"
    ? `$${v.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} USD`
    : `\u20b9${v.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}
