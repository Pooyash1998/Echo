import { NextResponse } from "next/server";
import { z } from "zod";
import { demoStatus, heroPending, heroSubmitScripted } from "@/lib/demo";
import { demoGuard } from "@/lib/demo-guard";
import { setCachedScoring } from "@/lib/scoring/mode";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const blocked = demoGuard();
  if (blocked) return blocked;
  if ((await params).action !== "status") return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json(await demoStatus(req.headers));
}

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const blocked = demoGuard();
  if (blocked) return blocked;
  const action = (await params).action;
  if (action === "hero-pending") await heroPending();
  else if (action === "hero-submit") await heroSubmitScripted();
  else if (action === "cached-scoring") {
    const body = z.object({ on: z.boolean() }).safeParse(await req.json().catch(() => null));
    if (!body.success) return NextResponse.json({ error: "bad body" }, { status: 400 });
    setCachedScoring(body.data.on);
  } else return NextResponse.json({ error: "unknown" }, { status: 404 });
  return NextResponse.json(await demoStatus(req.headers));
}
