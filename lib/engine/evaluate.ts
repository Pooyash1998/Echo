import type { IndicatorSet, Questionnaire } from "@/lib/content/schemas";
import { findAgeBand, germanComposite, homeLangDev, optionPoints } from "./measures";
import type { EvaluationInput, EvaluationResult, NoteResult, Route, SignalResult } from "./types";

const SIG = { NWR: "IND-NWR-LOW", HOME: "IND-HOME-LANG-DEV", FAMILY: "IND-FAMILY-CONCERN", DE_LONG: "IND-DE-LOW-LONG" } as const;
const NOTE = { DE_LOW: "IND-DE-LOW", HEARING: "IND-HEARING", INTELLIGIBILITY: "IND-INTELLIGIBILITY", THERAPY: "IND-THERAPY", INCOMPLETE: "IND-INCOMPLETE" } as const;

const sig = (id: string, partial: Omit<SignalResult, "id" | "titleKey" | "rationaleKey">): SignalResult => ({
  id,
  ...partial,
  titleKey: `ind.${id}.title`,
  rationaleKey: `ind.${id}.rationale`,
});
const note = (id: string): NoteResult => ({ id, messageKey: `ind.${id}.message` });
const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Pure decision engine (PRD §7). No I/O; every threshold comes from the indicator set,
 * option points come from the questionnaire.
 */
export function evaluate(input: EvaluationInput, set: IndicatorSet, questionnaire: Questionnaire): EvaluationResult {
  const band = findAgeBand(input.ageMonths, set);
  const s = input.screening;
  const answers = input.parent?.answers;
  const provisional = !answers;

  const measures: EvaluationResult["measures"] = {
    ageMonths: input.ageMonths,
    ageBand: band?.id ?? null,
    exposureMonths: input.germanExposureMonths,
  };

  if (!band) {
    return { route: "out_of_range", provisional, signals: [], notes: [], measures, indicatorSetVersion: set.version };
  }

  const notes: NoteResult[] = [];
  const signals: SignalResult[] = [];
  let incomplete = false;
  let deLow = false;

  // --- screening-based signals ---
  if (s) {
    measures.nwrCorrect = s.nwrCorrect;
    measures.srPoints = s.srPoints;
    measures.compCorrect = s.compCorrect;
    const composite = germanComposite(s);
    if (composite !== undefined) measures.germanComposite = round(composite);
    if (!s.complete) incomplete = true;

    const nwrEvaluated = s.nwrAdministered >= set.minimumAdministered.nwr;
    if (!nwrEvaluated) incomplete = true;
    signals.push(
      sig(SIG.NWR, {
        evaluated: nwrEvaluated,
        fired: nwrEvaluated && s.nwrCorrect < band.nwrLowBelow,
        value: nwrEvaluated ? s.nwrCorrect : null,
        threshold: `< ${band.nwrLowBelow}`,
      }),
    );

    const germanEvaluated =
      s.srAdministered >= set.minimumAdministered.sr && s.compAdministered >= set.minimumAdministered.comp && composite !== undefined;
    if (!germanEvaluated) incomplete = true;
    deLow = germanEvaluated && composite < band.germanLowBelow;
    const longExposure = input.germanExposureMonths >= set.longExposureMonths;
    signals.push(
      sig(SIG.DE_LONG, {
        evaluated: germanEvaluated,
        fired: deLow && longExposure,
        value: germanEvaluated ? round(composite) : null,
        threshold: `< ${band.germanLowBelow.toFixed(2)} & ≥ ${set.longExposureMonths} mo`,
      }),
    );
  } else {
    signals.push(sig(SIG.NWR, { evaluated: false, fired: false, value: null, threshold: `< ${band.nwrLowBelow}` }));
    signals.push(
      sig(SIG.DE_LONG, {
        evaluated: false,
        fired: false,
        value: null,
        threshold: `< ${band.germanLowBelow.toFixed(2)} & ≥ ${set.longExposureMonths} mo`,
      }),
    );
  }

  // --- parent-based signals ---
  const hl = set.homeLangDev;
  const fc = set.familyConcern;
  if (answers) {
    const { score, dontKnow } = homeLangDev(answers, set, questionnaire);
    const evaluated = dontKnow <= hl.maxDontKnow;
    if (evaluated) measures.homeLangDevScore = score;
    signals.push(
      sig(SIG.HOME, { evaluated, fired: evaluated && score >= hl.signalAtOrAbove, value: evaluated ? score : null, threshold: `≥ ${hl.signalAtOrAbove}` }),
    );

    const family = answers[fc.familyQuestion] === fc.familyValue;
    const concern = optionPoints(questionnaire, fc.concernQuestion, answers[fc.concernQuestion]) ?? 0;
    signals.push(
      sig(SIG.FAMILY, { evaluated: true, fired: family && concern >= fc.concernAtOrAbove, value: family && concern >= fc.concernAtOrAbove, threshold: `${fc.familyQuestion}=${fc.familyValue} & ${fc.concernQuestion} ≥ ${fc.concernAtOrAbove}` }),
    );
  } else {
    signals.push(sig(SIG.HOME, { evaluated: false, fired: false, value: null, threshold: `≥ ${hl.signalAtOrAbove}` }));
    signals.push(sig(SIG.FAMILY, { evaluated: false, fired: false, value: null, threshold: `${fc.familyQuestion}=${fc.familyValue} & ${fc.concernQuestion} ≥ ${fc.concernAtOrAbove}` }));
  }

  // --- context notes (questionnaire declares which answer triggers which note) ---
  let parentTherapy = false;
  if (answers) {
    for (const q of questionnaire.questions) {
      if (q.note && q.noteWhen && answers[q.id] === q.noteWhen) {
        if (q.note === NOTE.THERAPY) parentTherapy = true;
        else notes.push(note(q.note));
      }
    }
  }
  const inTherapy = input.inSpeechTherapy || parentTherapy;
  // The DE-LOW note explains short exposure; with long exposure DE-LOW-LONG already covers it.
  if (deLow && input.germanExposureMonths < set.longExposureMonths) notes.unshift(note(NOTE.DE_LOW));
  if (inTherapy) notes.push(note(NOTE.THERAPY));
  if (s && incomplete) notes.push(note(NOTE.INCOMPLETE));

  // --- routing: first matching rule wins ---
  const firedCount = signals.filter((x) => x.fired).length;
  const coreNotEvaluated = signals.some((x) => (x.id === SIG.NWR || x.id === SIG.DE_LONG) && !x.evaluated);
  const r = set.routing;
  let route: Route;
  let recheckInMonths: 3 | 6 | undefined;
  if (inTherapy) route = "already_supported";
  else if (!s) route = "pending";
  else if (firedCount >= r.referAtOrAboveSignals) route = "refer";
  else if (firedCount === r.recheckAtSignals) {
    route = "recheck";
    recheckInMonths = r.recheckMonths;
  } else if (firedCount === 0 && coreNotEvaluated) {
    // D2: missing data may raise concern but must never produce on_track or more_german.
    route = "pending";
  } else if (deLow && input.germanExposureMonths < set.longExposureMonths) {
    route = "more_german";
    recheckInMonths = r.moreGermanRecheckMonths;
  } else route = "on_track";

  return {
    route,
    provisional,
    ...(recheckInMonths ? { recheckInMonths } : {}),
    signals,
    notes,
    measures,
    indicatorSetVersion: set.version,
  };
}
