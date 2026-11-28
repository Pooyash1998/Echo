import { z } from "zod";
import { ItemsSchema, type CompItem, type Items, type NwrItem, type SrItem, type Task } from "@/lib/content/schemas";

export const StartSchema = z.object({ sessionId: z.string(), ageMonths: z.number(), items: ItemsSchema, resumed: z.boolean() });
export const SessionSchema = z.object({
  id: z.string(),
  status: z.string(),
  responses: z.array(z.object({ task: z.string(), itemId: z.string(), administered: z.boolean(), teacherScore: z.number().nullable(), selectedOption: z.string().nullable() })),
});
export const CompleteSchema = z.object({ status: z.string(), resultId: z.string().nullable() });

export type Step =
  | { task: "nwr"; item: NwrItem; practice: boolean; n: number; total: number }
  | { task: "sr"; item: SrItem; practice: boolean; n: number; total: number }
  | { task: "comp"; item: CompItem; practice: boolean; n: number; total: number };

/**
 * Linear plan of all items. A game already started (any saved response) skips its practice item,
 * so a reload resumes at the next unanswered item (FR-4.8).
 */
export function buildSteps(items: Items, tasks: Task[], answered: Set<string>): Step[] {
  const steps: Step[] = [];
  for (const task of tasks) {
    const list = items[task];
    const scored = list.filter((i) => !i.practice);
    const started = scored.some((i) => answered.has(`${task}:${i.id}`));
    let n = 0;
    for (const item of list) {
      if (item.practice && started) continue;
      if (!item.practice) n += 1;
      steps.push({ task, item, practice: Boolean(item.practice), n, total: scored.length } as Step);
    }
  }
  return steps;
}

export const stepKey = (s: Step) => `${s.task}:${s.item.id}`;
