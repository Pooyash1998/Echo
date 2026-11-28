import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { completeSession } from "@/lib/sessions";

const Body = z.object({ endedEarly: z.boolean().optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const exists = await db.session.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(await completeSession(id, parsed.data.endedEarly ?? false));
}
