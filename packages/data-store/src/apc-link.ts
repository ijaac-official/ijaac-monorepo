import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Secret for APC payment links. Both apps (website + admin) must derive the
 * same token, so it falls back to the shared AWS secret both already have.
 */
function secret(): string {
  const s = process.env.APC_LINK_SECRET || process.env.AWS_SECRET_ACCESS_KEY;
  if (!s) throw new Error("APC link secret is not configured");
  return s;
}

/** Unguessable token binding a payment link to one submission. */
export function apcPayToken(submissionId: string): string {
  return createHmac("sha256", secret()).update(`ijaac-apc-v1|${submissionId}`).digest("base64url").slice(0, 32);
}

export function verifyApcPayToken(submissionId: string, token: unknown): boolean {
  if (typeof token !== "string" || token.length !== 32) return false;
  const a = Buffer.from(apcPayToken(submissionId));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function apcPayUrl(submissionId: string): string {
  const base = (process.env.FRONTEND_URL ?? "https://www.ijaac.in").replace(/\/$/, "");
  return `${base}/pay/apc/${encodeURIComponent(submissionId)}?t=${apcPayToken(submissionId)}`;
}
