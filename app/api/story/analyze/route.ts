import { NextResponse } from "next/server";
import { z } from "zod";
import { storyConfig, storyEnabled } from "@/lib/story/load";
import { StoryAnalysisSchema } from "@/lib/story/schema";

export const dynamic = "force-dynamic";

const Body = z.object({ transcript: z.string().min(1).max(4000) });

/** M15 (experimental): live re-analysis of an edited transcript. Text only, no audio, no LLM. */
export async function POST(req: Request) {
  if (!storyEnabled()) return NextResponse.json({ error: "disabled" }, { status: 404 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ unavailable: true, reason: "invalid" });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(`${process.env.SCORING_URL ?? "http://localhost:8000"}/story/analyze`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ transcript: parsed.data.transcript, panels: storyConfig.panels }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(String(res.status));
    return NextResponse.json(StoryAnalysisSchema.parse(await res.json()));
  } catch {
    // Same contract as scoring: the page keeps the precomputed analysis and says why.
    return NextResponse.json({ unavailable: true });
  } finally {
    clearTimeout(timer);
  }
}
