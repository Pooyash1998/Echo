import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { items, questionnaire } from "@/lib/content/load";
import type { IndicatorSet } from "@/lib/content/schemas";
import { getActiveIndicatorSet } from "@/lib/indicators";
import { monthsBetween, today } from "@/lib/dates";
import { evaluate } from "@/lib/engine/evaluate";
import { parseJson, toJson } from "@/lib/json";
import { screeningFromResponses } from "@/lib/screening";
import { db as defaultDb } from "@/lib/db";

const AnswersSchema = z.record(z.string(), z.string());

/** The engine input for a child from its latest finished session, parent check and profile. */
export async function buildEvaluationInput(childId: string, db: PrismaClient = defaultDb) {
  const child = await db.child.findUniqueOrThrow({ where: { id: childId } });
  if (child.isGuest) return null;
  const session = await db.session.findFirst({
    where: { childId, status: { in: ["complete", "incomplete"] } },
    orderBy: { completedAt: "desc" },
    include: { responses: true },
  });
  const parentCheck = await db.parentCheck.findFirst({
    where: { childId, completedAt: { not: null } },
    orderBy: { completedAt: "desc" },
  });
  const answers = parseJson(AnswersSchema, parentCheck?.answers);
  const now = today();
  return {
    ageMonths: session?.ageMonths ?? monthsBetween(child.birthMonth, now),
    germanExposureMonths: monthsBetween(child.germanExposureStart, now),
    inSpeechTherapy: child.inSpeechTherapy,
    screening: session ? screeningFromResponses(session.responses, items, session.status === "complete") : undefined,
    parent: answers ? { answers } : undefined,
    // Carried along for storing the result; ignored by the engine.
    _sessionId: session?.id ?? null,
    _parentCheckId: answers ? (parentCheck?.id ?? null) : null,
  };
}

/**
 * Load the latest finished session, latest completed parent check and profile, run the pure
 * engine with the active indicator set (FR-13.3) and store a Result (FR-7.3).
 * Guests never get a route (FR-2.4).
 */
export async function reevaluate(childId: string, db: PrismaClient = defaultDb, set?: IndicatorSet) {
  const input = await buildEvaluationInput(childId, db);
  if (!input) return null;
  const { _sessionId, _parentCheckId, ...engineInput } = input;
  const evaluation = evaluate(engineInput, set ?? (await getActiveIndicatorSet(db)), questionnaire);
  return db.result.create({
    data: {
      childId,
      sessionId: _sessionId,
      parentCheckId: _parentCheckId,
      route: evaluation.route,
      provisional: evaluation.provisional,
      recheckInMonths: evaluation.recheckInMonths ?? null,
      evaluation: toJson(evaluation),
      indicatorSetVersion: evaluation.indicatorSetVersion,
    },
  });
}
