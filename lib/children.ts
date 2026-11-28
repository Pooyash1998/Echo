import { z } from "zod";
import { RouteSchema } from "@/lib/content/schemas";
import { db } from "@/lib/db";
import { monthsBetween, today } from "@/lib/dates";
import type { Route } from "@/lib/engine/types";
import { parseJson } from "@/lib/json";

const LanguagesSchema = z.array(z.string());

export type ChildCard = {
  id: string;
  firstName: string;
  lastInitial: string;
  ageMonths: number;
  languages: string[];
  route: Route;
  provisional: boolean;
  resultId: string | null;
  screened: boolean;
  isGuest: boolean;
  badges: { parentPending: boolean; followUpDue: boolean };
};

export type Kpis = { total: number; screened: number; refer: number; recheck: number; moreGerman: number; parentPending: number };

export function parseLanguages(raw: string): string[] {
  return parseJson(LanguagesSchema, raw) ?? [];
}

export async function listChildCards(groupId: string): Promise<ChildCard[]> {
  const now = today();
  const children = await db.child.findMany({
    where: { groupId },
    include: {
      results: { orderBy: { createdAt: "desc" }, take: 1 },
      parentChecks: { where: { completedAt: { not: null } }, take: 1 },
      sessions: { where: { status: { in: ["complete", "incomplete"] } }, take: 1, select: { id: true } },
      followUps: { where: { dueAt: { lte: now }, status: { in: ["letter_given", "appointment_booked", "no_response"] } }, take: 1 },
    },
  });
  return children.map((c) => {
    const latest = c.results[0];
    const route = latest ? RouteSchema.parse(latest.route) : "pending";
    return {
      id: c.id,
      firstName: c.firstName,
      lastInitial: c.lastInitial,
      ageMonths: monthsBetween(c.birthMonth, now),
      languages: parseLanguages(c.languages),
      route,
      provisional: latest?.provisional ?? false,
      resultId: latest?.id ?? null,
      screened: c.sessions.length > 0,
      isGuest: c.isGuest,
      badges: { parentPending: !c.isGuest && c.parentChecks.length === 0, followUpDue: c.followUps.length > 0 },
    };
  });
}

export function computeKpis(cards: ChildCard[]): Kpis {
  const kids = cards.filter((c) => !c.isGuest);
  return {
    total: kids.length,
    screened: kids.filter((c) => c.screened).length,
    refer: kids.filter((c) => c.route === "refer").length,
    recheck: kids.filter((c) => c.route === "recheck").length,
    moreGerman: kids.filter((c) => c.route === "more_german").length,
    parentPending: kids.filter((c) => c.badges.parentPending).length,
  };
}
