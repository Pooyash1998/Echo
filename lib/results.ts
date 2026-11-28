import { z } from "zod";
import { items, questionnaire } from "@/lib/content/load";
import { getIndicatorSetByVersion } from "@/lib/indicators";
import { RouteSchema } from "@/lib/content/schemas";
import { db } from "@/lib/db";
import { EvaluationResultSchema } from "@/lib/engine/schema";
import { parseJson, parseJsonOrThrow } from "@/lib/json";
import { parseLanguages } from "@/lib/children";
import { screeningFromResponses } from "@/lib/screening";

const AnswersSchema = z.record(z.string(), z.string());

/** Everything the result, letter and doctor pages need, in one server call. */
export async function getResultView(id: string) {
  const r = await db.result.findUnique({ where: { id }, include: { child: { include: { group: { include: { kita: true } } } } } });
  if (!r) return null;
  const evaluation = parseJsonOrThrow(EvaluationResultSchema, r.evaluation);
  const [session, parentCheck, latest] = await Promise.all([
    r.sessionId ? db.session.findUnique({ where: { id: r.sessionId }, include: { responses: true } }) : null,
    r.parentCheckId ? db.parentCheck.findUnique({ where: { id: r.parentCheckId } }) : null,
    db.result.findFirst({ where: { childId: r.childId }, orderBy: { createdAt: "desc" }, select: { id: true } }),
  ]);
  const teacher = session ? await db.teacher.findUnique({ where: { id: session.teacherId } }) : null;
  const screening = session ? screeningFromResponses(session.responses, items, session.status === "complete") : null;
  const resultSet = await getIndicatorSetByVersion(r.indicatorSetVersion);
  const band = resultSet.ageBands.find((b) => b.id === evaluation.measures.ageBand) ?? null;
  const answers = parseJson(AnswersSchema, parentCheck?.answers);
  const openCheck = await db.parentCheck.findFirst({ where: { childId: r.childId, completedAt: null, expiresAt: { gt: new Date() } } });

  return {
    id: r.id,
    latestResultId: latest?.id ?? r.id,
    createdAt: r.createdAt.toISOString(),
    route: RouteSchema.parse(r.route),
    provisional: r.provisional,
    evaluation,
    band,
    screening,
    session: session ? { id: session.id, status: session.status, completedAt: session.completedAt?.toISOString() ?? null } : null,
    parent: parentCheck && answers ? { language: parentCheck.language, completedAt: parentCheck.completedAt?.toISOString() ?? null, answers } : null,
    parentCheckOpen: Boolean(openCheck),
    questions: questionnaire.questions,
    child: {
      id: r.child.id,
      firstName: r.child.firstName,
      lastInitial: r.child.lastInitial,
      birthMonth: r.child.birthMonth,
      languages: parseLanguages(r.child.languages),
      homeLanguage: r.child.homeLanguage,
      strongestLanguage: r.child.strongestLanguage,
      germanExposureStart: r.child.germanExposureStart,
      inSpeechTherapy: r.child.inSpeechTherapy,
    },
    kita: { name: r.child.group.kita.name, city: r.child.group.kita.city, group: r.child.group.name },
    teacherName: teacher?.name ?? null,
    indicatorSetVersion: r.indicatorSetVersion,
  };
}
export type ResultView = NonNullable<Awaited<ReturnType<typeof getResultView>>>;
