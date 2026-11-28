import { z } from "zod";
import { questionnaire } from "@/lib/content/load";
import { db } from "@/lib/db";
import { toJson } from "@/lib/json";
import { reevaluate } from "@/lib/reevaluate";
import { PARENT_LOCALES } from "@/lib/locales";

export type TokenState =
  | { state: "ok"; childFirstName: string; parentCheckId: string; childId: string }
  | { state: "not_found" | "expired" | "done" };

export async function lookupToken(token: string): Promise<TokenState> {
  const pc = await db.parentCheck.findUnique({ where: { token }, include: { child: { select: { firstName: true, id: true } } } });
  if (!pc) return { state: "not_found" };
  if (pc.completedAt) return { state: "done" }; // NFR-5: single use after submit
  if (pc.expiresAt <= new Date()) return { state: "expired" };
  return { state: "ok", childFirstName: pc.child.firstName, parentCheckId: pc.id, childId: pc.child.id };
}

/** Every question answered with one of its own option IDs. */
export const AnswersSchema = z
  .record(z.string(), z.string())
  .superRefine((answers, ctx) => {
    for (const q of questionnaire.questions) {
      const a = answers[q.id];
      if (!a || !q.options.some((o) => o.id === a)) ctx.addIssue({ code: "custom", path: [q.id], message: "missing or invalid option" });
    }
    for (const k of Object.keys(answers)) {
      if (!questionnaire.questions.some((q) => q.id === k)) ctx.addIssue({ code: "custom", path: [k], message: "unknown question" });
    }
  });
export const SubmitSchema = z.object({ language: z.enum(PARENT_LOCALES), answers: AnswersSchema });

export async function submitParentCheck(token: string, body: z.infer<typeof SubmitSchema>) {
  const found = await lookupToken(token);
  if (found.state !== "ok") return found.state;
  // updateMany with completedAt: null is atomic in SQLite: of several concurrent submits (double
  // tap, retry after a lost response) exactly one completes the check, and only that one re-evaluates.
  const { count } = await db.parentCheck.updateMany({
    where: { id: found.parentCheckId, completedAt: null },
    data: { language: body.language, answers: toJson(body.answers), completedAt: new Date() },
  });
  if (count === 1) await reevaluate(found.childId);
  return "ok" as const;
}
