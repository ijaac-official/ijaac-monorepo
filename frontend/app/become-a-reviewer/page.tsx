import { redirect } from "next/navigation";

/** Reviewer applications now use the combined "Join IJAAC" form, with Reviewer pre-selected. */
export default function BecomeAReviewerPage() {
  redirect("/editorial-board/join?as=reviewer");
}
