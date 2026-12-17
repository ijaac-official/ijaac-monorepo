import type { Metadata } from "next";
import Container from "@mui/material/Container";
import Alert from "@mui/material/Alert";
import { formatApc } from "@ijaac/shared";
import PageHero from "@/components/PageHero";
import ApcPayment from "@/components/ApcPayment";
import { loadPayable } from "@/lib/apc-pay";
import { getSettingsSafe } from "@ijaac/data-store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pay Article Processing Charge", robots: { index: false, follow: false } };

export default async function ApcPayPage({ params, searchParams }: { params: { id: string }; searchParams: { t?: string } }) {
  const [loaded, settings] = await Promise.all([loadPayable(params.id, searchParams.t), getSettingsSafe()]);
  return (
    <>
      <PageHero title="Article Processing Charge" subtitle="Secure payment for your accepted article" icon="verified" />
      <Container maxWidth="md" sx={{ py: { xs: 5, md: 7 } }}>
        {!loaded.ok ? (
          <Alert severity="error">
            {loaded.error} If you need help, write to ijaac.official@gmail.com with your submission ID.
          </Alert>
        ) : (
          <ApcPayment
            submissionId={loaded.submission.id}
            token={searchParams.t ?? ""}
            title={loaded.submission.title}
            authors={loaded.submission.authors.map((a) => a.name)}
            email={loaded.submission.correspondingEmail}
            phone={loaded.submission.correspondingPhone}
            status={loaded.info.status}
            currency={loaded.info.currency}
            baseLabel={formatApc(loaded.info.baseMinor, loaded.info.currency)}
            dueMinor={loaded.info.dueMinor}
            dueLabel={formatApc(loaded.info.dueMinor, loaded.info.currency)}
            waiverPercent={loaded.info.waiverPercent}
            onlinePayment={loaded.info.currency === "INR" || settings.internationalPaymentsEnabled}
          />
        )}
      </Container>
    </>
  );
}
