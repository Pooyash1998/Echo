import { NextResponse } from "next/server";
import { z } from "zod";
import { items } from "@/lib/content/load";
import { TaskSchema } from "@/lib/content/schemas";
import { db } from "@/lib/db";

const Body = z.object({
  administered: z.boolean(),
  teacherScore: z.number().int().min(0).max(2).nullable().optional(),
  aiSuggestion: z.number().int().min(0).max(2).nullable().optional(),
  aiDetail: z.unknown().optional(),
  selectedOption: z.string().nullable().optional(),
});

/** Idempotent per-item upsert (FR-4.8, NFR-9). */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string; task: string; itemId: string }> }) {
  const p = await params;
  const task = TaskSchema.safeParse(p.task);
  if (!task.success || !items[task.data].some((i) => i.id === p.itemId)) return NextResponse.json({ error: "unknown item" }, { status: 400 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const session = await db.session.findUnique({ where: { id: p.id }, select: { status: true } });
  if (!session) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (session.status !== "in_progress") return NextResponse.json({ error: "session closed" }, { status: 409 });

  const b = parsed.data;
  const maxScore = task.data === "sr" ? 2 : 1;
  if (b.teacherScore != null && b.teacherScore > maxScore) return NextResponse.json({ error: "score out of range" }, { status: 400 });
  const data = {
    administered: b.administered,
    teacherScore: b.administered ? (b.teacherScore ?? null) : null,
    aiSuggestion: b.aiSuggestion ?? null,
    // Scoring detail only (phones, alignment); the client never sends audio here.
    aiDetail: b.aiDetail === undefined ? null : JSON.stringify(b.aiDetail),
    selectedOption: b.selectedOption ?? null,
  };
  await db.itemResponse.upsert({
    where: { sessionId_task_itemId: { sessionId: p.id, task: task.data, itemId: p.itemId } },
    create: { sessionId: p.id, task: task.data, itemId: p.itemId, ...data },
    update: data,
  });
  return new NextResponse(null, { status: 204 });
}
