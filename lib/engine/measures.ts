import type { IndicatorSet, Questionnaire } from "@/lib/content/schemas";
import type { AgeBandId, ScreeningInput } from "./types";

export function findAgeBand(ageMonths: number, set: IndicatorSet) {
  if (ageMonths < set.ageRangeMonths.min || ageMonths > set.ageRangeMonths.max) return null;
  return set.ageBands.find((b) => ageMonths >= b.minMonths && ageMonths <= b.maxMonths) ?? null;
}

export function germanComposite(s: ScreeningInput): number | undefined {
  const parts: number[] = [];
  if (s.srAdministered > 0) parts.push(s.srPoints / (2 * s.srAdministered));
  if (s.compAdministered > 0) parts.push(s.compCorrect / s.compAdministered);
  if (parts.length === 0) return undefined;
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}

function option(q: Questionnaire, questionId: string, optionId: string | undefined) {
  if (!optionId) return undefined;
  return q.questions.find((x) => x.id === questionId)?.options.find((o) => o.id === optionId);
}

export function optionPoints(q: Questionnaire, questionId: string, optionId: string | undefined): number | undefined {
  return option(q, questionId, optionId)?.points;
}

/** Sum of points over the configured questions; unanswered or "missing" options count as don't-know. */
export function homeLangDev(answers: Record<string, string>, set: IndicatorSet, q: Questionnaire) {
  let score = 0;
  let dontKnow = 0;
  for (const qid of set.homeLangDev.questions) {
    const opt = option(q, qid, answers[qid]);
    if (!opt || opt.missing) {
      dontKnow += 1;
      continue;
    }
    score += opt.points ?? 0;
  }
  return { score, dontKnow };
}

export type { AgeBandId };
