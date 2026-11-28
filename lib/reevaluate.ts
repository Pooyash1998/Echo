import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { indicatorSet, items, questionnaire } from "@/lib/content/load";
import { monthsBetween, today } from "@/lib/dates";
import { evaluate } from "@/lib/engine/evaluate";
import { parseJson, toJson } from "@/lib/json";
import { screeningFromResponses } from "@/lib/screening";
import { db as defaultDb } from "@/lib/db";

const AnswersSchema = z.record(z.string(), z.string());

/**
 * Load the latest finished session, latest completed parent check and profile, run the pure
 * engine and store a Result (FR-7.3). Guests never get a route (FR-2.4).
 */
export async function reevaluate(childId: string, db: PrismaClient = defaultDb) {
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

  const evaluation = evaluate(
    {
      ageMonths: session?.ageMonths ?? monthsBetween(child.birthMonth, now),
      germanExposureMonths: monthsBetween(child.germanExposureStart, now),
      inSpeechTherapy: child.inSpeechTherapy,
      screening: session ? screeningFromResponses(session.responses, items, session.status === "complete") : undefined,
      parent: answers ? { answers } : undefined,
    },
    indicatorSet,
    questionnaire,
  );

  return db.result.create({
    data: {
      childId,
      sessionId: session?.id ?? null,
      parentCheckId: answers ? (parentCheck?.id ?? null) : null,
      route: evaluation.route,
      provisional: evaluation.provisional,
      recheckInMonths: evaluation.recheckInMonths ?? null,
      evaluation: toJson(evaluation),
      indicatorSetVersion: evaluation.indicatorSetVersion,
    },
  });
}
