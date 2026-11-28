import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { createParentCheck } from "@/lib/parent-checks";

const Body = z.object({ childId: z.string().min(1) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const child = await db.child.findUnique({ where: { id: parsed.data.childId } });
  if (!child || child.isGuest) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(await createParentCheck(child.id, req.headers));
}
