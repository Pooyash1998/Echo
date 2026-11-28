import itemsJson from "@/content/items.json";
import indicatorsJson from "@/content/indicators/echo-v1.json";
import questionnaireJson from "@/content/questionnaire.json";
import seedJson from "@/content/seed.json";
import cachedJson from "@/content/cached-scores.json";
import lettersJson from "@/content/letters.json";
import coachingJson from "@/content/coaching.json";
import {
  CachedScoresSchema,
  CoachingSchema,
  IndicatorSetSchema,
  ItemsSchema,
  LettersSchema,
  QuestionnaireSchema,
  SeedSchema,
} from "./schemas";

// Parsed at module load: invalid content throws on first import, so the app fails fast (FR-13.1).
export const items = ItemsSchema.parse(itemsJson);
export const indicatorSet = IndicatorSetSchema.parse(indicatorsJson);
export const questionnaire = QuestionnaireSchema.parse(questionnaireJson);
export const seed = SeedSchema.parse(seedJson);
export const cachedScores = CachedScoresSchema.parse(cachedJson);
export const letters = LettersSchema.parse(lettersJson);
export const coaching = CoachingSchema.parse(coachingJson);

export function scoredItems<T extends { practice?: boolean }>(list: T[]): T[] {
  return list.filter((i) => !i.practice);
}
