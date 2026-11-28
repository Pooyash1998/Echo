import { NextResponse } from "next/server";
import { computeKpis, listChildCards } from "@/lib/children";
import { currentTeacher } from "@/lib/teacher";

export const dynamic = "force-dynamic";

export async function GET() {
  const teacher = await currentTeacher();
  if (!teacher) return NextResponse.json({ error: "no teacher" }, { status: 401 });
  const cards = await listChildCards(teacher.groupId);
  return NextResponse.json({ cards, kpis: computeKpis(cards) });
}
