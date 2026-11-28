import { NextResponse } from "next/server";
import { getSession } from "@/lib/sessions";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const s = await getSession((await params).id);
  if (!s) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({
    id: s.id,
    childId: s.childId,
    status: s.status,
    ageMonths: s.ageMonths,
    responses: s.responses.map((r) => ({ task: r.task, itemId: r.itemId, administered: r.administered, teacherScore: r.teacherScore, selectedOption: r.selectedOption })),
  });
}
