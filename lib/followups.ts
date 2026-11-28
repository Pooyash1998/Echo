import { z } from "zod";
import { db } from "@/lib/db";
import { RouteSchema } from "@/lib/content/schemas";

import { FOLLOWUP_STATUSES } from "./followups-shared";
export { FOLLOWUP_STATUSES };
export const FollowUpStatusSchema = z.enum(FOLLOWUP_STATUSES);
/** Statuses that still need the teacher to ask; the dashboard badge only counts these (FR-11.2). */
export const OPEN_STATUSES = ["letter_given", "appointment_booked", "no_response"] as const;
export const FOLLOWUP_DAYS = 28;

/** FR-11.1: one follow-up per referral; starting twice returns the existing one. */
export async function startFollowUp(childId: string, resultId: string) {
  const existing = await db.followUp.findFirst({ where: { childId, resultId } });
  if (existing) return existing;
  const dueAt = new Date(Date.now() + FOLLOWUP_DAYS * 24 * 3600 * 1000);
  return db.followUp.create({ data: { childId, resultId, status: "letter_given", dueAt } });
}

export async function listFollowUpBoard(groupId: string) {
  const children = await db.child.findMany({
    where: { groupId, isGuest: false },
    include: { results: { orderBy: { createdAt: "desc" }, take: 1 }, followUps: { orderBy: { updatedAt: "desc" }, take: 1 } },
  });
  const now = new Date();
  return children
    .filter((c) => c.results[0]?.route === "refer" || c.followUps.length > 0)
    .map((c) => {
      const f = c.followUps[0];
      return {
        childId: c.id,
        name: `${c.firstName} ${c.lastInitial ? c.lastInitial + "." : ""}`.trim(),
        route: RouteSchema.parse(c.results[0]?.route ?? "pending"),
        resultId: c.results[0]?.id ?? null,
        followUp: f
          ? {
              id: f.id,
              status: FollowUpStatusSchema.parse(f.status),
              dueAt: f.dueAt.toISOString(),
              note: f.note,
              due: f.dueAt <= now && (OPEN_STATUSES as readonly string[]).includes(f.status),
            }
          : null,
      };
    })
    .sort((a, b) => Number(b.followUp?.due ?? false) - Number(a.followUp?.due ?? false) || a.name.localeCompare(b.name, "de"));
}
export type FollowUpRow = Awaited<ReturnType<typeof listFollowUpBoard>>[number];
