import { describe, expect, it } from "vitest";
import indicatorsJson from "@/content/indicators/echo-v1.json";
import questionnaireJson from "@/content/questionnaire.json";
import { IndicatorSetSchema, QuestionnaireSchema } from "@/lib/content/schemas";
import { evaluate } from "./evaluate";
import type { EvaluationInput, EvaluationResult } from "./types";

const set = IndicatorSetSchema.parse(indicatorsJson);
const questionnaire = QuestionnaireSchema.parse(questionnaireJson);
const run = (input: EvaluationInput) => evaluate(input, set, questionnaire);

const fired = (r: EvaluationResult) => r.signals.filter((s) => s.fired).map((s) => s.id).sort();
const signal = (r: EvaluationResult, id: string) => {
  const s = r.signals.find((x) => x.id === id);
  if (!s) throw new Error(`missing signal ${id}`);
  return s;
};
const noteIds = (r: EvaluationResult) => r.notes.map((n) => n.id);

const screening = (nwr: number, sr: number, comp: number, administered = { nwr: 8, sr: 6, comp: 6 }) => ({
  nwrCorrect: nwr,
  nwrAdministered: administered.nwr,
  srPoints: sr,
  srAdministered: administered.sr,
  compCorrect: comp,
  compAdministered: administered.comp,
  complete: administered.nwr === 8 && administered.sr === 6 && administered.comp === 6,
});

const TYPICAL = { q1: "m12_18", q2: "before_24m", q3: "same_or_better", q4: "mostly", q5: "easily", q6: "sentences", q7: "no", q8: "no", q9: "not", q10: "never" };
const EMIR_ANSWERS = { q1: "after_24m", q2: "after_30m", q3: "much_less", q4: "sometimes", q5: "sometimes", q6: "short_phrases", q7: "no", q8: "no", q9: "bit", q10: "never" };
const LENA_ANSWERS = { q1: "m18_24", q2: "m24_30", q3: "bit_less", q4: "mostly", q5: "sometimes", q6: "short_phrases", q7: "yes", q8: "no", q9: "very", q10: "never" };

const emirBase: EvaluationInput = { ageMonths: 56, germanExposureMonths: 20, inSpeechTherapy: false, screening: screening(3, 4, 3) };

describe("PRD §7 required cases", () => {
  it("Emir before parent check → recheck, provisional, 1 signal (NWR)", () => {
    const r = run(emirBase);
    expect(r.route).toBe("recheck");
    expect(r.provisional).toBe(true);
    expect(r.recheckInMonths).toBe(3);
    expect(fired(r)).toEqual(["IND-NWR-LOW"]);
    expect(signal(r, "IND-HOME-LANG-DEV").evaluated).toBe(false);
    expect(signal(r, "IND-FAMILY-CONCERN").evaluated).toBe(false);
  });

  it("Emir after parent check → refer with NWR and HOME-LANG-DEV", () => {
    const r = run({ ...emirBase, parent: { answers: EMIR_ANSWERS } });
    expect(r.route).toBe("refer");
    expect(r.provisional).toBe(false);
    expect(fired(r)).toEqual(["IND-HOME-LANG-DEV", "IND-NWR-LOW"]);
    expect(r.measures.homeLangDevScore).toBe(8);
  });

  it("Emir flips from recheck to refer when parent answers are added", () => {
    expect(run(emirBase).route).toBe("recheck");
    expect(run({ ...emirBase, parent: { answers: EMIR_ANSWERS } }).route).toBe("refer");
  });

  it("Ayla → more_german, 0 signals, re-check in 6 months", () => {
    const r = run({ ageMonths: 58, germanExposureMonths: 14, inSpeechTherapy: false, screening: screening(7, 4, 3), parent: { answers: TYPICAL } });
    expect(r.route).toBe("more_german");
    expect(fired(r)).toEqual([]);
    expect(r.recheckInMonths).toBe(6);
    expect(noteIds(r)).toContain("IND-DE-LOW");
  });

  it("Lena (German only) → refer with all 4 signals", () => {
    const r = run({ ageMonths: 54, germanExposureMonths: 54, inSpeechTherapy: false, screening: screening(3, 5, 3), parent: { answers: LENA_ANSWERS } });
    expect(r.route).toBe("refer");
    expect(r.measures.homeLangDevScore).toBe(5);
    expect(fired(r)).toEqual(["IND-DE-LOW-LONG", "IND-FAMILY-CONCERN", "IND-HOME-LANG-DEV", "IND-NWR-LOW"]);
  });

  it("Noah → on_track", () => {
    const r = run({ ageMonths: 60, germanExposureMonths: 60, inSpeechTherapy: false, screening: screening(8, 11, 6), parent: { answers: { ...TYPICAL, q1: "before_12m" } } });
    expect(r.route).toBe("on_track");
    expect(fired(r)).toEqual([]);
    expect(r.recheckInMonths).toBeUndefined();
    expect(r.provisional).toBe(false);
  });

  it("In therapy (profile flag) → already_supported, signals still shown", () => {
    const r = run({ ...emirBase, inSpeechTherapy: true, parent: { answers: EMIR_ANSWERS } });
    expect(r.route).toBe("already_supported");
    expect(fired(r)).toEqual(["IND-HOME-LANG-DEV", "IND-NWR-LOW"]);
    expect(noteIds(r)).toContain("IND-THERAPY");
  });

  it("In therapy (parent q10 current) → already_supported", () => {
    const r = run({ ...emirBase, parent: { answers: { ...TYPICAL, q10: "current" } } });
    expect(r.route).toBe("already_supported");
    expect(noteIds(r)).toContain("IND-THERAPY");
  });

  it("Too young (41 months) → out_of_range", () => {
    const r = run({ ...emirBase, ageMonths: 41 });
    expect(r.route).toBe("out_of_range");
    expect(r.measures.ageBand).toBeNull();
  });

  it("Too old (72 months) → out_of_range", () => {
    expect(run({ ...emirBase, ageMonths: 72 }).route).toBe("out_of_range");
  });

  it("Short NWR (5 administered) → NWR not evaluated, note incomplete, pending (D2)", () => {
    const r = run({ ...emirBase, screening: screening(1, 4, 3, { nwr: 5, sr: 6, comp: 6 }) });
    const nwr = signal(r, "IND-NWR-LOW");
    expect(nwr.evaluated).toBe(false);
    expect(nwr.fired).toBe(false);
    expect(noteIds(r)).toContain("IND-INCOMPLETE");
    expect(r.route).toBe("pending");
  });

  it("Hearing q8 yes → hearing note present, route unchanged", () => {
    const base = { ageMonths: 60, germanExposureMonths: 60, inSpeechTherapy: false, screening: screening(8, 11, 6) };
    const without = run({ ...base, parent: { answers: TYPICAL } });
    const withHearing = run({ ...base, parent: { answers: { ...TYPICAL, q8: "yes" } } });
    expect(noteIds(withHearing)).toContain("IND-HEARING");
    expect(noteIds(without)).not.toContain("IND-HEARING");
    expect(withHearing.route).toBe(without.route);
  });
});

describe("D1/D2: sessions ended early", () => {
  it("ended after 3 items → pending with IND-INCOMPLETE", () => {
    const r = run({ ageMonths: 60, germanExposureMonths: 60, inSpeechTherapy: false, screening: screening(0, 0, 0, { nwr: 3, sr: 0, comp: 0 }), parent: { answers: TYPICAL } });
    expect(r.route).toBe("pending");
    expect(noteIds(r)).toContain("IND-INCOMPLETE");
    expect(signal(r, "IND-NWR-LOW").evaluated).toBe(false);
    expect(signal(r, "IND-DE-LOW-LONG").evaluated).toBe(false);
  });

  it("NWR missing but 2 parent signals → refer", () => {
    const r = run({ ageMonths: 54, germanExposureMonths: 54, inSpeechTherapy: false, screening: screening(0, 12, 6, { nwr: 0, sr: 6, comp: 6 }), parent: { answers: LENA_ANSWERS } });
    expect(fired(r)).toEqual(["IND-FAMILY-CONCERN", "IND-HOME-LANG-DEV"]);
    expect(r.route).toBe("refer");
    expect(noteIds(r)).toContain("IND-INCOMPLETE");
  });

  it("NWR missing and one parent signal → recheck, not pending", () => {
    const r = run({ ...emirBase, screening: screening(0, 4, 3, { nwr: 2, sr: 6, comp: 6 }), parent: { answers: EMIR_ANSWERS } });
    expect(fired(r)).toEqual(["IND-HOME-LANG-DEV"]);
    expect(r.route).toBe("recheck");
  });

  it("German missing, NWR fine, no signals → pending, never more_german", () => {
    const r = run({ ...emirBase, screening: screening(8, 2, 1, { nwr: 8, sr: 2, comp: 2 }), parent: { answers: TYPICAL } });
    expect(r.route).toBe("pending");
  });
});

describe("edge cases", () => {
  it("no screening → pending", () => {
    const r = run({ ageMonths: 56, germanExposureMonths: 20, inSpeechTherapy: false });
    expect(r.route).toBe("pending");
  });

  it("therapy wins over pending", () => {
    expect(run({ ageMonths: 56, germanExposureMonths: 20, inSpeechTherapy: true }).route).toBe("already_supported");
  });

  it("home-lang-dev not evaluated with more than 2 don't-know", () => {
    const r = run({ ...emirBase, parent: { answers: { ...EMIR_ANSWERS, q1: "dont_know", q2: "dont_know", q3: "dont_know" } } });
    expect(signal(r, "IND-HOME-LANG-DEV").evaluated).toBe(false);
    expect(r.route).toBe("recheck");
  });

  it("home-lang-dev still evaluated with exactly 2 don't-know", () => {
    const r = run({ ...emirBase, parent: { answers: { ...EMIR_ANSWERS, q5: "dont_know", q6: "dont_know" } } });
    expect(signal(r, "IND-HOME-LANG-DEV").evaluated).toBe(true);
    expect(r.measures.homeLangDevScore).toBe(6);
  });

  it("intelligibility note when q4 rarely", () => {
    const r = run({ ...emirBase, parent: { answers: { ...TYPICAL, q4: "rarely" } } });
    expect(noteIds(r)).toContain("IND-INTELLIGIBILITY");
  });

  it("German low with long exposure is a signal, not more_german", () => {
    const r = run({ ageMonths: 60, germanExposureMonths: 40, inSpeechTherapy: false, screening: screening(8, 4, 3), parent: { answers: TYPICAL } });
    expect(fired(r)).toEqual(["IND-DE-LOW-LONG"]);
    expect(r.route).toBe("recheck");
  });

  it("DE-LOW-LONG not evaluated with fewer than 4 SR items", () => {
    const r = run({ ageMonths: 60, germanExposureMonths: 60, inSpeechTherapy: false, screening: screening(8, 2, 3, { nwr: 8, sr: 3, comp: 6 }), parent: { answers: TYPICAL } });
    expect(signal(r, "IND-DE-LOW-LONG").evaluated).toBe(false);
    expect(noteIds(r)).toContain("IND-INCOMPLETE");
  });

  it("provisional on_track when parent check missing", () => {
    const r = run({ ageMonths: 60, germanExposureMonths: 60, inSpeechTherapy: false, screening: screening(8, 11, 6) });
    expect(r.route).toBe("on_track");
    expect(r.provisional).toBe(true);
  });

  it("band thresholds come from the indicator set, not code", () => {
    const stricter = { ...set, ageBands: set.ageBands.map((b) => ({ ...b, nwrLowBelow: 9 })) };
    const r = evaluate({ ageMonths: 60, germanExposureMonths: 60, inSpeechTherapy: false, screening: screening(8, 11, 6) }, stricter, questionnaire);
    expect(fired(r)).toEqual(["IND-NWR-LOW"]);
  });

  it("carries indicator set version and exposes measures", () => {
    const r = run(emirBase);
    expect(r.indicatorSetVersion).toBe("1.0.0-prototype");
    expect(r.measures.ageBand).toBe("B");
    expect(r.measures.germanComposite).toBeCloseTo((4 / 12 + 3 / 6) / 2, 3);
  });

  it("band boundaries: 53 is A, 54 is B, 66 is C", () => {
    expect(run({ ...emirBase, ageMonths: 53 }).measures.ageBand).toBe("A");
    expect(run({ ...emirBase, ageMonths: 54 }).measures.ageBand).toBe("B");
    expect(run({ ...emirBase, ageMonths: 66 }).measures.ageBand).toBe("C");
  });
});
