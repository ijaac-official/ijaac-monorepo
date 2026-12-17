import type { BoardRole, EditorialBoardMember, JoinApplication } from "@ijaac/shared";
import { getFromAddress, getTransporter } from "./transporter";
import { emailLayout } from "./templates/layout";

const BOX = "background:#f7f5f2;border-left:3px solid #d4a017;padding:12px 16px;margin:14px 0;";
const BUTTON =
  "background:#7a1f2b;color:#ffffff;padding:11px 22px;text-decoration:none;display:inline-block;font-weight:bold;";

const ROLE_TITLES: Record<BoardRole, string> = {
  EDITOR_IN_CHIEF: "Editor-in-Chief",
  ASSOCIATE_EDITOR: "Associate Editor",
  MEMBER: "Editorial Board Member",
  ADVISORY_BOARD: "Advisory Board Member",
};

export function boardRoleTitle(role: BoardRole): string {
  return ROLE_TITLES[role] ?? "Editorial Board Member";
}

function esc(input: string): string {
  return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function frontendUrl(): string {
  return (process.env.FRONTEND_URL ?? "https://www.ijaac.in").replace(/\/$/, "");
}

function adminUrl(): string {
  return (process.env.ADMIN_URL ?? "https://admin.ijaac.in").replace(/\/$/, "");
}

function editorialAddress(): string | undefined {
  return process.env.EDITOR_NOTIFICATION_EMAIL || process.env.GMAIL_USER || undefined;
}

/** Salutation keeps the person's title: "Dr. Anita Sharma" -> "Dear Dr. Anita Sharma". */
function salutation(name: string): string {
  return `Dear ${esc(name.trim())},`;
}

function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|h2|li)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, "$2 ($1)")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function send(to: string, subject: string, title: string, body: string, replyTo?: string): Promise<void> {
  await getTransporter().sendMail({
    from: getFromAddress(),
    to,
    subject,
    html: emailLayout(title, body),
    // A plain-text part keeps formal mail out of spam folders.
    text: `${title}\n\n${htmlToText(body)}\n\nInternational Journal of Applied AI & Computing (IJAAC) - ${frontendUrl()}`,
    ...(replyTo ? { replyTo } : {}),
  });
}

const kindLabel = (a: Pick<JoinApplication, "applyAs">) =>
  a.applyAs === "BOARD" ? "the IJAAC Editorial Board" : "the IJAAC Reviewer Panel";

/** Acknowledgement to the applicant. */
export async function sendJoinApplicationReceivedEmail(a: JoinApplication): Promise<void> {
  await send(
    a.email,
    `Application received - ${a.applyAs === "BOARD" ? "IJAAC Editorial Board" : "IJAAC Reviewer Panel"}`,
    "Application Received",
    `<p>${salutation(a.name)}</p>
     <p>Thank you for your interest in joining ${kindLabel(a)}. We have received your application and it is now
     <b>under review by the editorial office</b>.</p>
     <div style="${BOX}">
       <b>${esc(a.name)}</b><br/>
       ${esc([a.designation, a.department].filter(Boolean).join(", "))}<br/>
       ${esc(a.affiliation)}, ${esc(a.country)}<br/>
       <span style="color:#666;">Specialization: ${esc(a.specialization)}</span>
     </div>
     <p>The editors assess every application against the journal's scope and the applicant's academic record.
     We usually respond within 7 working days. If we need any further information, we will write to you at this address.</p>
     <p>Kind regards,<br/>Editorial Office<br/>International Journal of Applied AI &amp; Computing (IJAAC)</p>`,
    editorialAddress()
  );
}

/** Heads-up to the editors (EDITOR_NOTIFICATION_EMAIL) - skipped when not configured. */
export async function sendJoinApplicationEditorNotification(a: JoinApplication): Promise<void> {
  const to = process.env.EDITOR_NOTIFICATION_EMAIL;
  if (!to) return;
  await send(
    to,
    `New ${a.applyAs === "BOARD" ? "editorial board" : "reviewer"} application: ${a.name}`,
    "New Join Application",
    `<p>A new application to join ${kindLabel(a)} has been submitted.</p>
     <div style="${BOX}">
       <b>${esc(a.name)}</b> - ${esc(a.designation)}, ${esc(a.affiliation)}, ${esc(a.country)}<br/>
       Qualification: ${esc(a.qualification)}${a.qualificationInstitution ? ` (${esc(a.qualificationInstitution)})` : ""}<br/>
       Specialization: ${esc(a.specialization)}<br/>
       Email: ${esc(a.email)} | Phone: ${esc(a.phone)}
     </div>
     <p><a href="${adminUrl()}/join-applications" style="${BUTTON}">Review in the admin panel</a></p>`,
    a.email
  );
}

/**
 * Formal welcome and appointment email, sent when an editorial board
 * application is approved (or a member is appointed).
 */
export async function sendBoardWelcomeEmail(member: EditorialBoardMember, role: BoardRole): Promise<void> {
  if (!member.email) return;
  const title = boardRoleTitle(role);
  const profileUrl = `${frontendUrl()}/editorial-board/${encodeURIComponent(member.id)}`;
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const duties =
    role === "ADVISORY_BOARD"
      ? [
          "advise the journal on its scope, editorial policy and strategic direction;",
          "help us reach researchers and institutions in your field;",
          "occasionally review or recommend reviewers for manuscripts in your area of expertise.",
        ]
      : [
          "evaluate manuscripts in your area of expertise and recommend reviewers;",
          "uphold IJAAC's double-blind peer review and publication ethics;",
          "help maintain the academic quality and timeliness of each issue;",
          "encourage high-quality submissions from your research network.",
        ];
  await send(
    member.email,
    `Welcome to IJAAC - Appointment as ${title}`,
    "Welcome to the IJAAC Editorial Board",
    `<p>${salutation(member.name)}</p>
     <p>On behalf of the Editor-in-Chief and the Editorial Office, it is our pleasure to welcome you to the
     <b>International Journal of Applied AI &amp; Computing (IJAAC)</b> and to confirm your appointment as
     <b>${esc(title)}</b>, with effect from ${esc(today)}.</p>
     <p>Your academic standing and expertise in <b>${esc(member.specialization ?? "your field")}</b> will be a valuable
     strength to the journal, and we are delighted to have you on our team.</p>
     <div style="${BOX}">
       <b>Your appointment</b><br/>
       Position: ${esc(title)}<br/>
       Journal: International Journal of Applied AI &amp; Computing (IJAAC)<br/>
       Publication: open access, double-blind peer reviewed, monthly
     </div>
     <p>As ${/^[AEIOU]/i.test(title) ? "an" : "a"} ${esc(title)}, you will:</p>
     <ul style="margin:0 0 12px 18px;padding:0;">${duties.map((d) => `<li style="margin-bottom:4px;">${esc(d)}</li>`).join("")}</ul>
     <p>Your profile has been published on the journal's Editorial Board page:</p>
     <p><a href="${profileUrl}" style="${BUTTON}">View your editorial profile</a></p>
     <p style="font-size:13px;color:#555;">Please review your profile. If anything needs correcting or updating - your
     photograph, designation, academic profiles or biography - simply reply to this email.</p>
     <p>The Editorial Office will contact you when manuscripts in your area are received. We look forward to working
     with you and to your contribution to the growth of IJAAC.</p>
     <p>With warm regards,<br/><b>Editorial Office</b><br/>International Journal of Applied AI &amp; Computing (IJAAC)<br/>
     <a href="${frontendUrl()}" style="color:#7a1f2b;">www.ijaac.in</a></p>`,
    editorialAddress()
  );
}

/** Courteous decline (optional - the admin chooses whether to send it). */
export async function sendJoinApplicationDeclinedEmail(a: JoinApplication, note?: string): Promise<void> {
  await send(
    a.email,
    `Your application to ${a.applyAs === "BOARD" ? "the IJAAC Editorial Board" : "the IJAAC Reviewer Panel"}`,
    "Application Update",
    `<p>${salutation(a.name)}</p>
     <p>Thank you for your interest in joining ${kindLabel(a)} and for the time you took to apply.</p>
     <p>After careful consideration, the editors are unable to offer you a position at this time. This decision
     reflects the journal's current needs and the balance of expertise on the ${a.applyAs === "BOARD" ? "board" : "panel"},
     and is not a judgement of your academic work.</p>
     ${note ? `<div style="${BOX}">${esc(note)}</div>` : ""}
     <p>We would be glad to receive your research as an author, and you are welcome to apply again in future.</p>
     <p>Kind regards,<br/>Editorial Office<br/>International Journal of Applied AI &amp; Computing (IJAAC)</p>`,
    editorialAddress()
  );
}
