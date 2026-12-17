import { NextResponse } from "next/server";
import { formatApc } from "@ijaac/shared";
import { getSettingsSafe } from "@ijaac/data-store";

export const dynamic = "force-dynamic";

/** Current APC amounts for display on the submission form and policy pages. */
export async function GET() {
  const s = await getSettingsSafe();
  return NextResponse.json({ inr: formatApc(s.paperFeeInPaise, "INR"), usd: formatApc(s.apcUsdCents, "USD") });
}
