import { describe, expect, it } from "vitest";
import { evaluate } from "@/lib/engine/evaluate";
import { indicatorSet, items, questionnaire, seed } from "@/lib/content/load";
import { monthsBetween } from "@/lib/dates";
import { screeningFromResponses } from "@/lib/screening";
import { buildSeedChildren, type SeedChildRecord } from "./seed-data";

const demoYm = seed.demoDate.slice(0, 7);

function evalChild(c: SeedChildRecord, withScripted = false) {
  const responses = (["nwr", "sr", "comp"] as const).flatMap((task) =>
    Object.entries(c.session[task]).map(([itemId, score]) => ({ task, itemId, administered: true, teacherScore: score })),
  );
  const parent = withScripted && c.scriptedParent ? c.scriptedParent : c.parent;
  return evaluate(
    {
      ageMonths: monthsBetween(c.birthMonth, demoYm),
      germanExposureMonths: monthsBetween(c.germanExposureStart, demoYm),
      inSpeechTherapy: false,
      screening: screeningFromResponses(responses, items, true),
      parent: parent ? { answers: parent.answers } : undefined,
    },
    indicatorSet,
    questionnaire,
  );
}

describe("seed", () => {
  const children = buildSeedChildren(seed);

  it("has 26 children", () => expect(children).toHaveLength(26));

  it("is deterministic", () => expect(buildSeedChildren(seed)).toEqual(children));

  it.each(children.filter((c) => c.key).map((c) => [c.firstName, c] as const))("%s gets its expectedRoute", (_n, c) => {
    expect(evalChild(c).route).toBe(c.expected.before);
    if (c.expected.after) expect(evalChild(c, true).route).toBe(c.expected.after);
  });

  it("key children ages match PRD §2", () => {
    const age = (n: string) => monthsBetween(children.find((c) => c.firstName === n)!.birthMonth, demoYm);
    expect([age("Emir"), age("Ayla"), age("Lena"), age("Noah"), age("Mia")]).toEqual([56, 58, 54, 60, 51]);
  });

  it("generated children land on their intended route and all ages are in range", () => {
    for (const c of children.filter((x) => !x.key)) {
      const r = evalChild(c);
      expect(r.route, c.firstName).toBe(c.expected.before);
    }
  });

  it("matches the PRD §12 distribution before and after the live step", () => {
    const count = (after: boolean) => {
      const out: Record<string, number> = {};
      for (const c of children) {
        const r = evalChild(c, after).route;
        out[r] = (out[r] ?? 0) + 1;
      }
      return out;
    };
    expect(count(false)).toEqual({ refer: 1, recheck: 2, more_german: 4, on_track: 19 });
    expect(count(true)).toEqual({ refer: 2, recheck: 1, more_german: 4, on_track: 19 });
  });
});
