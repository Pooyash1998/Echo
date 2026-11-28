import { db } from "@/lib/db";
import { monthsBetween, today } from "@/lib/dates";
import { parseLanguages } from "@/lib/children";
import { RouteSchema } from "@/lib/content/schemas";

export async function getChildDetail(id: string) {
  const child = await db.child.findUnique({
    where: { id },
    include: {
      results: { orderBy: { createdAt: "desc" }, take: 20 },
      parentChecks: { orderBy: { createdAt: "desc" } },
      sessions: { orderBy: { startedAt: "desc" }, take: 5, select: { id: true, status: true, startedAt: true, completedAt: true } },
    },
  });
  if (!child) return null;
  const now = today();
  const completedCheck = child.parentChecks.find((p) => p.completedAt);
  const activeCheck = child.parentChecks.find((p) => !p.completedAt && p.expiresAt > new Date());
  const openSession = child.sessions.find((s) => s.status === "in_progress");
  return {
    id: child.id,
    firstName: child.firstName,
    lastInitial: child.lastInitial,
    birthMonth: child.birthMonth,
    ageMonths: monthsBetween(child.birthMonth, now),
    languages: parseLanguages(child.languages),
    homeLanguage: child.homeLanguage,
    strongestLanguage: child.strongestLanguage,
    germanExposureStart: child.germanExposureStart,
    exposureMonths: monthsBetween(child.germanExposureStart, now),
    inSpeechTherapy: child.inSpeechTherapy,
    consentScreening: child.consentScreening,
    consentAudio: child.consentAudio,
    consentDate: child.consentDate?.toISOString() ?? null,
    isGuest: child.isGuest,
    openSessionId: openSession?.id ?? null,
    results: child.results.map((r) => ({
      id: r.id,
      route: RouteSchema.parse(r.route),
      provisional: r.provisional,
      createdAt: r.createdAt.toISOString(),
      indicatorSetVersion: r.indicatorSetVersion,
    })),
    parentCheck: {
      completedAt: completedCheck?.completedAt?.toISOString() ?? null,
      activeToken: activeCheck?.token ?? null,
    },
  };
}
export type ChildDetail = NonNullable<Awaited<ReturnType<typeof getChildDetail>>>;
