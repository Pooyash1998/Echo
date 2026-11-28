import type { Items, Task } from "@/lib/content/schemas";
import type { ScreeningInput } from "@/lib/engine/types";

export type ResponseLike = { task: string; itemId: string; administered: boolean; teacherScore: number | null };

/** Aggregate per-item responses into engine input. Practice items never count. */
export function screeningFromResponses(responses: ResponseLike[], items: Items, sessionComplete: boolean): ScreeningInput {
  const scored = (task: Task) => new Set(items[task].filter((i) => !i.practice).map((i) => i.id));
  const agg = (task: Task) => {
    const ids = scored(task);
    const rs = responses.filter((r) => r.task === task && ids.has(r.itemId) && r.administered);
    return { administered: rs.length, points: rs.reduce((a, r) => a + (r.teacherScore ?? 0), 0), total: ids.size };
  };
  const nwr = agg("nwr");
  const sr = agg("sr");
  const comp = agg("comp");
  return {
    nwrCorrect: nwr.points,
    nwrAdministered: nwr.administered,
    srPoints: sr.points,
    srAdministered: sr.administered,
    compCorrect: comp.points,
    compAdministered: comp.administered,
    complete: sessionComplete && nwr.administered === nwr.total && sr.administered === sr.total && comp.administered === comp.total,
  };
}
