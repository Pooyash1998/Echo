import { NextResponse } from "next/server";
import { z } from "zod";
import { IndicatorSetSchema } from "@/lib/content/schemas";
import { db } from "@/lib/db";
import { activateIndicatorSet, defaultSet, diffSets, getActiveIndicatorSet, indicatorHistory, previewRouteChanges } from "@/lib/indicators";

export const dynamic = "force-dynamic";

export async function GET() {
  const active = await getActiveIndicatorSet();
  return NextResponse.json({ active: { version: active.version, source: active.source }, history: await indicatorHistory() });
}

const Body = z.object({ set: z.unknown(), apply: z.boolean().default(false) });

/** FR-13.3: validate an uploaded "Galatea export", show the threshold diff and route impact, optionally activate. */
export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ errors: [{ path: "", message: "Body must be { set, apply }" }] }, { status: 400 });
  const parsed = IndicatorSetSchema.safeParse(body.data.set);
  if (!parsed.success) {
    // 200 with an errors body: a rejected upload is an expected outcome (and may be demoed),
    // so it must not show up as a failed request in the browser console.
    return NextResponse.json({ errors: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
  }
  const set = parsed.data;
  // A version string must always mean the same thresholds, or stored results become ambiguous.
  const existing = set.version === defaultSet.version ? JSON.stringify(defaultSet) : (await db.indicatorSetVersion.findUnique({ where: { version: set.version } }))?.json;
  if (existing && JSON.stringify(JSON.parse(existing)) !== JSON.stringify(set)) {
    return NextResponse.json({ errors: [{ path: "version", message: `Version ${set.version} already exists with different content. Bump the version.` }] });
  }
  const active = await getActiveIndicatorSet();
  const diff = diffSets(active, set);
  if (!body.data.apply) return NextResponse.json({ applied: false, version: set.version, from: active.version, diff, changes: await previewRouteChanges(set) });
  const result = await activateIndicatorSet(set);
  return NextResponse.json({ applied: true, version: result.version, from: active.version, diff, changes: result.changes });
}
