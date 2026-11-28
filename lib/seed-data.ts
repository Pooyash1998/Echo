import type { Seed, SeedChild } from "@/lib/content/schemas";

/** Deterministic PRNG so the generated group is identical on every reset. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type SeedChildRecord = {
  firstName: string;
  lastInitial: string;
  birthMonth: string;
  languages: string[];
  homeLanguage: string;
  strongestLanguage: string;
  germanExposureStart: string;
  session: SeedChild["session"];
  parent: { language: string; answers: Record<string, string> } | null;
  scriptedParent?: { language: string; answers: Record<string, string> };
  expected: { before: string; after?: string };
  key: boolean;
};

const NWR_IDS = ["nwr1", "nwr2", "nwr3", "nwr4", "nwr5", "nwr6", "nwr7", "nwr8"];
const SR_IDS = ["sr1", "sr2", "sr3", "sr4", "sr5", "sr6"];
const COMP_IDS = ["c1", "c2", "c3", "c4", "c5", "c6"];

export const TYPICAL_ANSWERS = { q1: "m12_18", q2: "before_24m", q3: "same_or_better", q4: "mostly", q5: "easily", q6: "sentences", q7: "no", q8: "no", q9: "not", q10: "never" };

function minusMonths(ym: string, n: number): string {
  const [y, m] = ym.split("-").map(Number);
  const total = y * 12 + (m - 1) - n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function shuffle<T>(list: T[], rnd: () => number): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Spread `total` correct answers over binary items, in random positions. */
function binary(ids: string[], total: number, rnd: () => number): Record<string, number> {
  const order = shuffle(ids, rnd);
  const correct = new Set(order.slice(0, total));
  return Object.fromEntries(ids.map((id) => [id, correct.has(id) ? 1 : 0]));
}

/** Spread SR points (0-2 per item) to reach `total`. */
function srPoints(total: number, rnd: () => number): Record<string, number> {
  const pts = SR_IDS.map(() => 0);
  let left = total;
  const order = shuffle(SR_IDS.map((_, i) => i), rnd);
  for (const i of order) {
    const add = Math.min(2, left);
    pts[i] = add;
    left -= add;
  }
  return Object.fromEntries(SR_IDS.map((id, i) => [id, pts[i]]));
}

const int = (rnd: () => number, min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

type GenSpec = { firstName: string; lastInitial: string; languages: string[]; ageMonths: number; exposureMonths?: number; kind: "on_track" | "more_german" };

// PRD §12: who exists besides the key children. Ages/exposure chosen inside 3;6-5;11.
const GENERATED: GenSpec[] = [
  { firstName: "Yusuf", lastInitial: "A", languages: ["ar", "de"], ageMonths: 62, exposureMonths: 10, kind: "more_german" },
  { firstName: "Olena", lastInitial: "K", languages: ["uk", "de"], ageMonths: 57, exposureMonths: 8, kind: "more_german" },
  { firstName: "Kerem", lastInitial: "Ö", languages: ["tr", "de"], ageMonths: 65, exposureMonths: 24, kind: "more_german" },
  ...["Emma", "Ben", "Hannah", "Leon", "Marie", "Paul", "Lina", "Felix", "Ida", "Jonas", "Max", "Clara", "Theo"].map(
    (n): GenSpec => ({ firstName: n, lastInitial: "", languages: ["de"], ageMonths: 0, kind: "on_track" }),
  ),
  { firstName: "Aylin", lastInitial: "", languages: ["tr", "de"], ageMonths: 0, kind: "on_track" },
  { firstName: "Elif", lastInitial: "", languages: ["tr", "de"], ageMonths: 0, kind: "on_track" },
  { firstName: "Adam", lastInitial: "", languages: ["ar", "de"], ageMonths: 0, kind: "on_track" },
  { firstName: "Omar", lastInitial: "", languages: ["ar", "de"], ageMonths: 0, kind: "on_track" },
  { firstName: "Sofiia", lastInitial: "", languages: ["uk", "de"], ageMonths: 0, kind: "on_track" },
];

export function buildSeedChildren(seed: Seed, rngSeed = 20261129): SeedChildRecord[] {
  const rnd = mulberry32(rngSeed);
  const demoYm = seed.demoDate.slice(0, 7);
  const letters = "ABCDEFGHKLMNPRSTW";

  const key: SeedChildRecord[] = seed.keyChildren.map((c) => ({
    firstName: c.firstName,
    lastInitial: c.lastInitial,
    birthMonth: c.birthMonth,
    languages: c.languages,
    homeLanguage: c.homeLanguage,
    strongestLanguage: c.strongestLanguage,
    germanExposureStart: c.germanExposureStart,
    session: c.session,
    parent: c.parentCheck.status === "done" ? { language: c.parentCheck.language, answers: c.parentCheck.answers } : null,
    scriptedParent: c.parentCheck.status === "pending" ? c.parentCheck.scripted : undefined,
    expected: typeof c.expectedRoute === "string" ? { before: c.expectedRoute } : c.expectedRoute,
    key: true,
  }));

  const generated: SeedChildRecord[] = GENERATED.map((g) => {
    const ageMonths = g.ageMonths || int(rnd, 44, 70);
    const birthMonth = minusMonths(demoYm, ageMonths);
    const home = g.languages[0];
    const exposure = home === "de" ? ageMonths : (g.exposureMonths ?? int(rnd, 24, Math.min(40, ageMonths - 6)));
    const session =
      g.kind === "on_track"
        ? { nwr: binary(NWR_IDS, int(rnd, 6, 8), rnd), sr: srPoints(int(rnd, 9, 12), rnd), comp: binary(COMP_IDS, int(rnd, 5, 6), rnd) }
        : { nwr: binary(NWR_IDS, int(rnd, 6, 8), rnd), sr: srPoints(int(rnd, 2, 4), rnd), comp: binary(COMP_IDS, int(rnd, 2, 3), rnd) };
    const answers = { ...TYPICAL_ANSWERS, q1: rnd() < 0.5 ? "before_12m" : "m12_18", q9: rnd() < 0.2 ? "bit" : "not" };
    return {
      firstName: g.firstName,
      lastInitial: g.lastInitial || letters[int(rnd, 0, letters.length - 1)],
      birthMonth,
      languages: g.languages,
      homeLanguage: home,
      strongestLanguage: home,
      germanExposureStart: minusMonths(demoYm, exposure),
      session,
      parent: { language: home === "de" ? "de" : home, answers },
      expected: { before: g.kind },
      key: false,
    };
  });

  return [...key, ...generated];
}

export const SEED_ITEM_IDS = { nwr: NWR_IDS, sr: SR_IDS, comp: COMP_IDS };
