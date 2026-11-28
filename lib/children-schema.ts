import { z } from "zod";
import { RouteSchema } from "@/lib/content/schemas";

// Client-side validation of /api/children (zod at every boundary).
export const ChildCardSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastInitial: z.string(),
  ageMonths: z.number(),
  languages: z.array(z.string()),
  route: RouteSchema,
  provisional: z.boolean(),
  resultId: z.string().nullable(),
  screened: z.boolean(),
  isGuest: z.boolean(),
  badges: z.object({ parentPending: z.boolean(), followUpDue: z.boolean() }),
});
export const DashboardSchema = z.object({
  cards: z.array(ChildCardSchema),
  kpis: z.object({ total: z.number(), screened: z.number(), refer: z.number(), recheck: z.number(), moreGerman: z.number(), parentPending: z.number() }),
});
export type DashboardData = z.infer<typeof DashboardSchema>;
