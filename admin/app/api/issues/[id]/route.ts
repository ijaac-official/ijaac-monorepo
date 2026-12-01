import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DuplicateIssueError, syncSubmissionsIssueLabel, updateIssue } from "@ijaac/data-store";
import { requireSession } from "@/lib/requireSession";

const issueUpdateSchema = z.object({
  volume: z.string().min(1).optional(),
  number: z.string().min(1).optional(),
  year: z.number().int().optional(),
  month: z.number().int().min(1).max(12).optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  coverImageUrl: z.string().url().optional().or(z.literal("")),
  publishDate: z.string().optional(),
  isHidden: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await requireSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = issueUpdateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  try {
    const issue = await updateIssue(params.id, parsed.data);
    // Papers store their own copy of volume / issue number - keep them in step.
    let papersUpdated = 0;
    if (parsed.data.volume !== undefined || parsed.data.number !== undefined) {
      papersUpdated = await syncSubmissionsIssueLabel(issue.id, issue.volume, issue.number).catch((err) => {
        console.error("Paper issue label sync failed", err);
        return 0;
      });
    }
    return NextResponse.json({ ...issue, papersUpdated });
  } catch (err) {
    if (err instanceof DuplicateIssueError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    if (err instanceof Error && err.message.startsWith("Issue not found")) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    throw err;
  }
}
