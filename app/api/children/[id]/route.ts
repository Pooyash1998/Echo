import { NextResponse } from "next/server";
import { z } from "zod";
import { getChildDetail } from "@/lib/child-detail";
import { db } from "@/lib/db";
import { toJson } from "@/lib/json";
import { reevaluate } from "@/lib/reevaluate";

export const dynamic = "force-dynamic";

const YearMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const PatchSchema = z
  .object({
    languages: z.array(z.string().regex(/^[a-z]{2}$/)).min(1),
    homeLanguage: z.string().regex(/^[a-z]{2}$/),
    strongestLanguage: z.string().regex(/^[a-z]{2}$/),
    germanExposureStart: YearMonth,
    inSpeechTherapy: z.boolean(),
  })
  .partial();

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const detail = await getChildDetail((await params).id);
  if (!detail) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(detail);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  const { languages, ...rest } = parsed.data;
  const exists = await db.child.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "not found" }, { status: 404 });
  await db.child.update({ where: { id }, data: { ...rest, ...(languages ? { languages: toJson(languages) } : {}) } });
  await reevaluate(id); // FR-3.3: saving recomputes the route
  return NextResponse.json(await getChildDetail(id));
}
