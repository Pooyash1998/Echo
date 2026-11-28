import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { FollowUpStatusSchema } from "@/lib/followups";

const Body = z.object({ status: FollowUpStatusSchema, note: z.string().max(500).optional() });

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const exists = await db.followUp.findUnique({ where: { id } });
  if (!exists) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(await db.followUp.update({ where: { id }, data: { status: parsed.data.status, ...(parsed.data.note !== undefined ? { note: parsed.data.note } : {}) } }));
}
