import { z } from "zod";

export const ROUTES = ["refer", "recheck", "more_german", "on_track", "already_supported", "pending", "out_of_range"] as const;
export const RouteSchema = z.enum(ROUTES);

// ---------- items.json ----------
const NwrItem = z.object({ id: z.string(), practice: z.boolean().optional(), text: z.string(), phones: z.array(z.string()).min(1) });
const SrItem = z.object({ id: z.string(), practice: z.boolean().optional(), text: z.string() });
const CompItem = z.object({
  id: z.string(),
  practice: z.boolean().optional(),
  text: z.string(),
  target: z.string(),
  distractors: z.array(z.string()).length(3),
});
export const ItemsSchema = z.object({ nwr: z.array(NwrItem), sr: z.array(SrItem), comp: z.array(CompItem) });
export type Items = z.infer<typeof ItemsSchema>;
export type NwrItem = z.infer<typeof NwrItem>;
export type SrItem = z.infer<typeof SrItem>;
export type CompItem = z.infer<typeof CompItem>;
export const TASKS = ["nwr", "sr", "comp"] as const;
export type Task = (typeof TASKS)[number];
export const TaskSchema = z.enum(TASKS);

// ---------- indicators/echo-v1.json ----------
const AgeBand = z.object({
  id: z.enum(["A", "B", "C"]),
  minMonths: z.number().int(),
  maxMonths: z.number().int(),
  nwrLowBelow: z.number(),
  germanLowBelow: z.number().min(0).max(1),
});
export const IndicatorSetSchema = z.object({
  schema: z.literal("echo-indicator-set/1"),
  id: z.string(),
  version: z.string(),
  source: z.string(),
  ageRangeMonths: z.object({ min: z.number().int(), max: z.number().int() }),
  ageBands: z.array(AgeBand).min(1),
  minimumAdministered: z.object({ nwr: z.number().int(), sr: z.number().int(), comp: z.number().int() }),
  longExposureMonths: z.number(),
  homeLangDev: z.object({ questions: z.array(z.string()).min(1), signalAtOrAbove: z.number(), maxDontKnow: z.number().int() }),
  familyConcern: z.object({
    familyQuestion: z.string(),
    familyValue: z.string(),
    concernQuestion: z.string(),
    concernAtOrAbove: z.number(),
  }),
  routing: z.object({
    referAtOrAboveSignals: z.number().int(),
    recheckAtSignals: z.number().int(),
    recheckMonths: z.literal(3),
    moreGermanRecheckMonths: z.literal(6),
  }),
  signals: z.array(
    z.object({
      id: z.string(),
      kind: z.literal("warning"),
      title_en: z.string(),
      rationale_en: z.string(),
      // D9: clinical wording for the doctor summary only; teacher screens use rationale_en.
      rationale_clinical_en: z.string().optional(),
      evidence: z.array(z.string()),
    }),
  ),
  notes: z.array(z.object({ id: z.string(), message_en: z.string() })),
});
export type IndicatorSet = z.infer<typeof IndicatorSetSchema>;

// ---------- questionnaire.json ----------
const Tone = z.enum(["good", "mid", "bad", "unknown", "neutral"]);
const QOption = z.object({ id: z.string(), points: z.number().optional(), tone: Tone, missing: z.boolean().optional() });
const Question = z.object({
  id: z.string(),
  scored: z.boolean(),
  note: z.string().optional(),
  noteWhen: z.string().optional(),
  options: z.array(QOption).min(2),
});
export const QuestionnaireSchema = z.object({ version: z.string(), questions: z.array(Question).length(10) });
export type Questionnaire = z.infer<typeof QuestionnaireSchema>;
export type Question = z.infer<typeof Question>;
export type Tone = z.infer<typeof Tone>;

// ---------- seed.json ----------
const YearMonth = z.string().regex(/^\d{4}-\d{2}$/);
const ScoreMap = z.record(z.string(), z.number().int().min(0).max(2));
const Answers = z.record(z.string(), z.string());
const SeedChild = z.object({
  firstName: z.string(),
  lastInitial: z.string().length(1),
  birthMonth: YearMonth,
  languages: z.array(z.string()).min(1),
  homeLanguage: z.string(),
  strongestLanguage: z.string(),
  germanExposureStart: YearMonth,
  session: z.object({ nwr: ScoreMap, sr: ScoreMap, comp: ScoreMap }),
  parentCheck: z.discriminatedUnion("status", [
    z.object({ status: z.literal("pending"), scripted: z.object({ language: z.string(), answers: Answers }) }),
    z.object({ status: z.literal("done"), language: z.string(), answers: Answers }),
  ]),
  expectedRoute: z.union([RouteSchema, z.object({ before: RouteSchema, after: RouteSchema })]),
});
export const SeedSchema = z.object({
  demoDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  kita: z.object({ name: z.string(), city: z.string() }),
  group: z.object({ name: z.string() }),
  teachers: z.array(z.string()).min(1),
  keyChildren: z.array(SeedChild),
});
export type Seed = z.infer<typeof SeedSchema>;
export type SeedChild = z.infer<typeof SeedChild>;

// ---------- cached-scores.json ----------
export const AlignmentStepSchema = z.object({
  op: z.enum(["match", "sub", "del", "ins"]),
  target: z.string().optional(),
  recognized: z.string().optional(),
});
export const NwrScoreSchema = z.object({
  target: z.array(z.string()),
  recognized: z.array(z.string()),
  recognizedRaw: z.array(z.string()),
  alignment: z.array(AlignmentStepSchema),
  ppc: z.number(),
  suggestedCorrect: z.boolean(),
  latencyMs: z.number(),
  cached: z.boolean().optional(),
});
export type NwrScore = z.infer<typeof NwrScoreSchema>;
export const CachedScoresSchema = z.object({ nwr: z.record(z.string(), NwrScoreSchema) });

// ---------- letters.json / coaching.json ----------
export const LettersSchema = z.object({
  version: z.string(),
  disclaimerKey: z.string(),
  variables: z.array(z.string()),
  routes: z.record(
    z.enum(["refer", "recheck", "more_german", "on_track"]),
    z.object({
      audioKey: z.string(),
      lines: z.array(z.object({ key: z.string(), multilingual: z.boolean().optional() })).min(1),
    }),
  ),
});
export type Letters = z.infer<typeof LettersSchema>;
export const CoachingSchema = z.object({
  version: z.string(),
  reviewNote: z.string(),
  weeks: z.array(
    z.object({
      week: z.number().int(),
      id: z.string(),
      keys: z.object({ strategy: z.string(), explanation: z.string(), mission: z.string() }),
      audioKey: z.string(),
    }),
  ),
});
