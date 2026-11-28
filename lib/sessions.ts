import { db } from "@/lib/db";
import { items } from "@/lib/content/load";
import { monthsBetween, today } from "@/lib/dates";
import { reevaluate } from "@/lib/reevaluate";
import { EvaluationResultSchema } from "@/lib/engine/schema";
import { parseJsonOrThrow } from "@/lib/json";

/** Resume the open session for this child if there is one (FR-4.8), else start a new one. */
export async function startOrResumeSession(childId: string, teacherId: string) {
  const child = await db.child.findUniqueOrThrow({ where: { id: childId } });
  const open = await db.session.findFirst({ where: { childId, status: "in_progress" }, orderBy: { startedAt: "desc" } });
  const session =
    open ?? (await db.session.create({ data: { childId, teacherId, ageMonths: monthsBetween(child.birthMonth, today()), status: "in_progress" } }));
  return { sessionId: session.id, ageMonths: session.ageMonths, items, resumed: Boolean(open) };
}

export async function getSession(id: string) {
  return db.session.findUnique({ where: { id }, include: { responses: true } });
}

/** Mark the session finished; any scored item without an administered response makes it incomplete (FR-4.7). */
export async function completeSession(id: string, endedEarly: boolean) {
  const session = await db.session.findUniqueOrThrow({ where: { id }, include: { responses: true, child: true } });
  const missing = (["nwr", "sr", "comp"] as const).some((task) =>
    items[task].filter((i) => !i.practice).some((i) => !session.responses.some((r) => r.task === task && r.itemId === i.id && r.administered)),
  );
  const status = endedEarly || missing ? "incomplete" : "complete";
  await db.session.update({ where: { id }, data: { status, completedAt: new Date() } });
  const result = await reevaluate(session.childId);
  return {
    status,
    resultId: result?.id ?? null,
    evaluation: result ? parseJsonOrThrow(EvaluationResultSchema, result.evaluation) : null,
  };
}
