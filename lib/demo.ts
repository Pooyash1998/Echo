import { seed } from "@/lib/content/load";
import { PARENT_LOCALES } from "@/lib/locales";
import { RouteSchema } from "@/lib/content/schemas";
import { z } from "zod";

const HealthSchema = z.object({ ok: z.boolean(), allosaurus: z.boolean().optional(), whisperModel: z.string().nullable().optional() });
import { db } from "@/lib/db";
import { createParentCheck, publicBaseUrl } from "@/lib/parent-checks";
import { submitParentCheck } from "@/lib/parent-check-server";
import { reevaluate } from "@/lib/reevaluate";
import { resetDatabase } from "@/lib/seed-db";
import { cachedScoringForced } from "@/lib/scoring/mode";

const heroName = () => seed.keyChildren.find((c) => c.parentCheck.status === "pending")?.firstName ?? "Emir";

async function hero() {
  return db.child.findFirstOrThrow({ where: { firstName: heroName(), isGuest: false } });
}

export async function demoReset() {
  await resetDatabase(db);
  return db.teacher.findFirstOrThrow({ where: { name: seed.teachers[0] } });
}

/** Emir back to "parent check pending" with a fresh token, without touching anyone else. */
export async function heroPending() {
  const child = await hero();
  await db.parentCheck.deleteMany({ where: { childId: child.id } });
  await createParentCheck(child.id);
  await reevaluate(child.id);
}

/** FR-14.1 fallback when the phone fails: submit the scripted answers through the real path. */
export async function heroSubmitScripted() {
  const child = await hero();
  const scripted = seed.keyChildren.find((c) => c.firstName === child.firstName)?.parentCheck;
  if (!scripted || scripted.status !== "pending") throw new Error("no scripted answers");
  let pc = await db.parentCheck.findFirst({ where: { childId: child.id, completedAt: null, expiresAt: { gt: new Date() } } });
  if (!pc) {
    await createParentCheck(child.id);
    pc = await db.parentCheck.findFirstOrThrow({ where: { childId: child.id, completedAt: null } });
  }
  const language = PARENT_LOCALES.find((l) => l === scripted.scripted.language) ?? "de";
  return submitParentCheck(pc.token, { language, answers: scripted.scripted.answers });
}

export async function demoStatus(headers: Headers) {
  const child = await hero();
  const [open, latest] = await Promise.all([
    db.parentCheck.findFirst({ where: { childId: child.id, completedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
    db.result.findFirst({ where: { childId: child.id }, orderBy: { createdAt: "desc" } }),
  ]);
  let scoring: { ok: boolean; allosaurus?: boolean; whisperModel?: string | null } = { ok: false };
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1500);
    const res = await fetch(`${process.env.SCORING_URL ?? "http://localhost:8000"}/health`, { signal: ctrl.signal, cache: "no-store" });
    clearTimeout(timer);
    scoring = HealthSchema.parse(await res.json());
  } catch {
    scoring = { ok: false };
  }
  return {
    hero: { id: child.id, firstName: child.firstName, route: RouteSchema.parse(latest?.route ?? "pending"), provisional: latest?.provisional ?? true, resultId: latest?.id ?? null },
    qrUrl: open ? `${publicBaseUrl(headers)}/p/${open.token}` : null,
    cachedScoring: cachedScoringForced(),
    scoring,
    publicBaseUrl: publicBaseUrl(headers),
  };
}
