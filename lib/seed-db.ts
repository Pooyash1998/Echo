import type { PrismaClient } from "@prisma/client";
import { items, seed } from "@/lib/content/load";
import { monthsBetween, today } from "@/lib/dates";
import { toJson } from "@/lib/json";
import { reevaluate } from "@/lib/reevaluate";
import { buildSeedChildren } from "@/lib/seed-data";
import { newToken, tokenExpiry } from "@/lib/tokens";

/** Wipe and rebuild the demo database. Results come from the engine, never hard-coded. */
export async function resetDatabase(db: PrismaClient) {
  // Seed routes are asserted against the built-in indicator set; uploads stay in history, inactive.
  await db.indicatorSetVersion.updateMany({ data: { active: false } });
  await db.$transaction([
    db.followUp.deleteMany(),
    db.result.deleteMany(),
    db.itemResponse.deleteMany(),
    db.session.deleteMany(),
    db.parentCheck.deleteMany(),
    db.child.deleteMany(),
    db.teacher.deleteMany(),
    db.group.deleteMany(),
    db.kita.deleteMany(),
  ]);

  // Timestamps are real time so new sessions sort after seeded ones; ages use the demo date.
  const now = new Date();
  const demoToday = today();
  // Stable IDs: a reset from the laptop must not log out the iPad (its teacher cookie keeps working).
  const kita = await db.kita.create({ data: { id: "demo-kita", name: seed.kita.name, city: seed.kita.city } });
  const group = await db.group.create({ data: { id: "demo-group", name: seed.group.name, kitaId: kita.id } });
  const teachers = [];
  for (const [i, name] of seed.teachers.entries()) teachers.push(await db.teacher.create({ data: { id: `demo-teacher-${i + 1}`, name, groupId: group.id } }));
  const sabine = teachers[0];
  const consentDate = new Date(now.getTime() - 60 * 24 * 3600 * 1000);
  const screenedAt = new Date(now.getTime() - 2 * 3600 * 1000);

  const mismatches: string[] = [];
  for (const c of buildSeedChildren(seed)) {
    const child = await db.child.create({
      data: {
        groupId: group.id,
        firstName: c.firstName,
        lastInitial: c.lastInitial,
        birthMonth: c.birthMonth,
        languages: toJson(c.languages),
        homeLanguage: c.homeLanguage,
        strongestLanguage: c.strongestLanguage,
        germanExposureStart: c.germanExposureStart,
        consentScreening: true,
        consentAudio: true,
        consentDate,
      },
    });
    const session = await db.session.create({
      data: { childId: child.id, teacherId: sabine.id, ageMonths: monthsBetween(c.birthMonth, demoToday), status: "complete", startedAt: screenedAt, completedAt: screenedAt },
    });
    const responses = (["nwr", "sr", "comp"] as const).flatMap((task) =>
      Object.entries(c.session[task]).map(([itemId, score]) => {
        const comp = task === "comp" ? items.comp.find((i) => i.id === itemId) : undefined;
        return {
          sessionId: session.id,
          task,
          itemId,
          administered: true,
          teacherScore: score,
          selectedOption: comp ? (score === 1 ? comp.target : comp.distractors[0]) : null,
          createdAt: screenedAt,
        };
      }),
    );
    await db.itemResponse.createMany({ data: responses });

    if (c.parent) {
      await db.parentCheck.create({
        data: { childId: child.id, token: newToken(), language: c.parent.language, answers: toJson(c.parent.answers), createdAt: consentDate, expiresAt: tokenExpiry(consentDate), completedAt: consentDate },
      });
    } else {
      // Pending parent check: an active token so the QR on /demo works straight after reset.
      await db.parentCheck.create({ data: { childId: child.id, token: newToken(), createdAt: now, expiresAt: tokenExpiry(now) } });
    }

    const result = await reevaluate(child.id, db);
    if (result && result.route !== c.expected.before) mismatches.push(`${c.firstName}: expected ${c.expected.before}, got ${result.route}`);
  }

  await db.child.create({
    data: {
      groupId: group.id,
      firstName: "Jury",
      lastInitial: "",
      birthMonth: `${demoToday.getFullYear() - 5}-${String(demoToday.getMonth() + 1).padStart(2, "0")}`,
      languages: toJson([]),
      homeLanguage: "de",
      strongestLanguage: "de",
      germanExposureStart: `${demoToday.getFullYear() - 5}-${String(demoToday.getMonth() + 1).padStart(2, "0")}`,
      consentScreening: true,
      consentAudio: true,
      consentDate: now,
      isGuest: true,
    },
  });

  // FR-11.2 demo: Lena's referral letter went out a month ago and nobody has checked in yet.
  const lena = await db.child.findFirst({ where: { firstName: "Lena", isGuest: false }, include: { results: { orderBy: { createdAt: "desc" }, take: 1 } } });
  if (lena?.results[0]?.route === "refer") {
    await db.followUp.create({ data: { childId: lena.id, resultId: lena.results[0].id, status: "letter_given", dueAt: new Date(now.getTime() - 2 * 24 * 3600 * 1000) } });
  }

  if (mismatches.length) throw new Error(`Seed routes do not match expectedRoute:\n${mismatches.join("\n")}`);
  return { children: await db.child.count({ where: { isGuest: false } }) };
}
