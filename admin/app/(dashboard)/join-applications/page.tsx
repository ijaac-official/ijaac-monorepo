import Typography from "@mui/material/Typography";
import { listJoinApplications } from "@ijaac/data-store";
import JoinApplicationsBoard from "@/components/JoinApplicationsBoard";

export const revalidate = 0;

export default async function JoinApplicationsPage() {
  const applications = await listJoinApplications().catch(() => []);
  const frontendUrl = (process.env.FRONTEND_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return (
    <>
      <Typography variant="h5" fontWeight={600}>
        Join Applications
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Applications to join the Editorial Board or the Reviewer Panel, from the public &quot;Join IJAAC&quot; page.
        Nothing appears on the website until you approve it.
      </Typography>
      <JoinApplicationsBoard applications={applications} frontendUrl={frontendUrl} />
    </>
  );
}
