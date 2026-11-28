import { NextResponse } from "next/server";
import { getResultView } from "@/lib/results";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const view = await getResultView((await params).id);
  // Polling clients (?poll=1) get 200 {gone} so a demo reset doesn't spam 404s into the console.
  if (!view) return new URL(req.url).searchParams.get("poll") ? NextResponse.json({ gone: true }) : NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(view);
}
