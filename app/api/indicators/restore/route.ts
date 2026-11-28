import { NextResponse } from "next/server";
import { defaultSet, diffSets, getActiveIndicatorSet, restoreDefaultIndicatorSet } from "@/lib/indicators";

export async function POST() {
  const active = await getActiveIndicatorSet();
  const diff = diffSets(active, defaultSet);
  const result = await restoreDefaultIndicatorSet();
  return NextResponse.json({ applied: true, version: result.version, from: active.version, diff, changes: result.changes });
}
