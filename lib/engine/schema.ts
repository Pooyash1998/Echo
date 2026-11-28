import { z } from "zod";
import { RouteSchema } from "@/lib/content/schemas";

/** Zod mirror of EvaluationResult for reading Result.evaluation back from SQLite. */
export const EvaluationResultSchema = z.object({
  route: RouteSchema,
  provisional: z.boolean(),
  recheckInMonths: z.union([z.literal(3), z.literal(6)]).optional(),
  signals: z.array(
    z.object({
      id: z.string(),
      fired: z.boolean(),
      evaluated: z.boolean(),
      value: z.union([z.number(), z.boolean(), z.null()]),
      threshold: z.string(),
      titleKey: z.string(),
      rationaleKey: z.string(),
    }),
  ),
  notes: z.array(z.object({ id: z.string(), messageKey: z.string() })),
  measures: z.object({
    ageMonths: z.number(),
    ageBand: z.enum(["A", "B", "C"]).nullable(),
    exposureMonths: z.number(),
    nwrCorrect: z.number().optional(),
    srPoints: z.number().optional(),
    compCorrect: z.number().optional(),
    germanComposite: z.number().optional(),
    homeLangDevScore: z.number().optional(),
  }),
  indicatorSetVersion: z.string(),
});
