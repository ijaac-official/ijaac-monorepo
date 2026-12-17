import { formatApc } from "@ijaac/shared";
import { getSettingsSafe } from "@ijaac/data-store";

export interface ApcLabels {
  /** e.g. "₹2,999" - authors at institutions in India */
  inr: string;
  /** e.g. "$99 USD" - authors at institutions outside India */
  usd: string;
  /** Whether authors outside India can pay online (admin switch). */
  internationalOnline: boolean;
}

/**
 * The one source for APC amounts shown anywhere on the site: the admin
 * "Fees & Charges" settings, so every page shows the same, current price.
 */
export async function getApcLabels(): Promise<ApcLabels> {
  const s = await getSettingsSafe();
  return {
    inr: formatApc(s.paperFeeInPaise, "INR"),
    usd: formatApc(s.apcUsdCents, "USD"),
    internationalOnline: s.internationalPaymentsEnabled,
  };
}

/** Replaces {APC_INR} / {APC_USD} placeholders in static copy. */
export function fillApc(text: string, labels: ApcLabels): string {
  return text.replace(/\{APC_INR\}/g, labels.inr).replace(/\{APC_USD\}/g, labels.usd);
}
