import type { PrismaClient } from "@prisma/client";
import { indicatorSet as defaultSet, questionnaire } from "@/lib/content/load";
import { IndicatorSetSchema, type IndicatorSet } from "@/lib/content/schemas";
import { db as defaultDb } from "@/lib/db";
import { evaluate } from "@/lib/engine/evaluate";
import type { Route } from "@/lib/engine/types";

/** FR-13.1/13.3: the active set is the latest activated upload, else the built-in file. */
export async function getActiveIndicatorSet(db: PrismaClient = defaultDb): Promise<IndicatorSet> {
  const row = await db.indicatorSetVersion.findFirst({ where: { active: true } });
  if (!row) return defaultSet;
  const parsed = IndicatorSetSchema.safeParse(JSON.parse(row.json));
  // A row that no longer validates must never break routing: fall back to the default file.
  return parsed.success ? parsed.data : defaultSet;
}

/** Results keep the version they were computed with; look that exact set up for display. */
export async function getIndicatorSetByVersion(version: string, db: PrismaClient = defaultDb): Promise<IndicatorSet> {
  if (version === defaultSet.version) return defaultSet;
  const row = await db.indicatorSetVersion.findUnique({ where: { version } });
  const parsed = row ? IndicatorSetSchema.safeParse(JSON.parse(row.json)) : null;
  return parsed?.success ? parsed.data : defaultSet;
}

export type ThresholdChange = { path: string; from: string; to: string };

/** Compare every numeric/threshold field that can change a route. */
export function diffSets(a: IndicatorSet, b: IndicatorSet): ThresholdChange[] {
  const flat = (s: IndicatorSet): Record<string, string> => {
    const out: Record<string, string> = {
      "ageRangeMonths.min": String(s.ageRangeMonths.min),
      "ageRangeMonths.max": String(s.ageRangeMonths.max),
      "minimumAdministered.nwr": String(s.minimumAdministered.nwr),
      "minimumAdministered.sr": String(s.minimumAdministered.sr),
      "minimumAdministered.comp": String(s.minimumAdministered.comp),
      longExposureMonths: String(s.longExposureMonths),
      "homeLangDev.questions": s.homeLangDev.questions.join(","),
      "homeLangDev.signalAtOrAbove": String(s.homeLangDev.signalAtOrAbove),
      "homeLangDev.maxDontKnow": String(s.homeLangDev.maxDontKnow),
      "familyConcern.concernAtOrAbove": String(s.familyConcern.concernAtOrAbove),
      "routing.referAtOrAboveSignals": String(s.routing.referAtOrAboveSignals),
      "routing.recheckAtSignals": String(s.routing.recheckAtSignals),
    };
    for (const band of s.ageBands) {
      out[`ageBands.${band.id}.months`] = `${band.minMonths}–${band.maxMonths}`;
      out[`ageBands.${band.id}.nwrLowBelow`] = String(band.nwrLowBelow);
      out[`ageBands.${band.id}.germanLowBelow`] = band.germanLowBelow.toFixed(2);
    }
    return out;
  };
  const fa = flat(a);
  const fb = flat(b);
  return [...new Set([...Object.keys(fa), ...Object.keys(fb)])]
    .filter((k) => fa[k] !== fb[k])
    .map((k) => ({ path: k, from: fa[k] ?? "–", to: fb[k] ?? "–" }));
}

export type RouteChange = { childId: string; name: string; from: Route; to: Route };

/**
 * Dry run: re-evaluate every child's latest stored input under `set` without writing.
 * Uses each child's latest result's inputs via the same loader reevaluate() uses.
 */
export async function previewRouteChanges(set: IndicatorSet, db: PrismaClient = defaultDb): Promise<RouteChange[]> {
  const { buildEvaluationInput } = await import("@/lib/reevaluate");
  const children = await db.child.findMany({ where: { isGuest: false }, include: { results: { orderBy: { createdAt: "desc" }, take: 1 } } });
  const changes: RouteChange[] = [];
  for (const c of children) {
    const input = await buildEvaluationInput(c.id, db);
    if (!input) continue;
    const next = evaluate(input, set, questionnaire).route;
    const prev = (c.results[0]?.route ?? "pending") as Route;
    if (next !== prev) changes.push({ childId: c.id, name: `${c.firstName} ${c.lastInitial ? c.lastInitial + "." : ""}`.trim(), from: prev, to: next });
  }
  return changes;
}

async function reevaluateAll(db: PrismaClient, set: IndicatorSet) {
  const { reevaluate } = await import("@/lib/reevaluate");
  const children = await db.child.findMany({ where: { isGuest: false }, select: { id: true } });
  for (const c of children) await reevaluate(c.id, db, set);
}

/** Validate, store (keeping history), activate and re-evaluate every child (FR-13.3). */
export async function activateIndicatorSet(set: IndicatorSet, db: PrismaClient = defaultDb) {
  const changes = await previewRouteChanges(set, db);
  if (set.version === defaultSet.version) {
    await db.indicatorSetVersion.updateMany({ data: { active: false } });
  } else {
    await db.$transaction([
      db.indicatorSetVersion.updateMany({ data: { active: false } }),
      db.indicatorSetVersion.upsert({
        where: { version: set.version },
        create: { version: set.version, json: JSON.stringify(set), active: true },
        update: { json: JSON.stringify(set), active: true },
      }),
    ]);
  }
  await reevaluateAll(db, set);
  return { version: set.version, changes };
}

export async function restoreDefaultIndicatorSet(db: PrismaClient = defaultDb) {
  return activateIndicatorSet(defaultSet, db);
}

export async function indicatorHistory(db: PrismaClient = defaultDb) {
  const rows = await db.indicatorSetVersion.findMany({ orderBy: { createdAt: "desc" } });
  const active = rows.find((r) => r.active);
  return [
    ...rows.map((r) => ({ version: r.version, createdAt: r.createdAt.toISOString(), active: r.active, builtIn: false })),
    { version: defaultSet.version, createdAt: null, active: !active, builtIn: true },
  ];
}

export { defaultSet };
