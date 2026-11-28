import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { listFollowUpBoard, startFollowUp } from "@/lib/followups";
import { currentTeacher } from "@/lib/teacher";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await currentTeacher();
  if (!teacher) return NextResponse.json({ error: "no teacher" }, { status: 401 });
  return NextResponse.json(await listFollowUpBoard(teacher.groupId));
}

const Body = z.object({ childId: z.string().min(1), resultId: z.string().min(1) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const result = await db.result.findUnique({ where: { id: parsed.data.resultId } });
  if (!result || result.childId !== parsed.data.childId) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(await startFollowUp(parsed.data.childId, parsed.data.resultId));
}
