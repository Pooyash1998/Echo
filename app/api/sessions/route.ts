import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { startOrResumeSession } from "@/lib/sessions";
import { currentTeacher } from "@/lib/teacher";

const Body = z.object({ childId: z.string().min(1), consentAudio: z.boolean() });

export async function POST(req: Request) {
  const teacher = await currentTeacher();
  if (!teacher) return NextResponse.json({ error: "no teacher" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const child = await db.child.findUnique({ where: { id: parsed.data.childId } });
  if (!child) return NextResponse.json({ error: "not found" }, { status: 404 });
  // FR-4.1: screening consent must be on file before any session exists.
  if (!child.consentScreening) return NextResponse.json({ error: "consent missing" }, { status: 409 });
  return NextResponse.json(await startOrResumeSession(child.id, teacher.id));
}
