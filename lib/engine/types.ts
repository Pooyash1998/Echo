export type Route = "refer" | "recheck" | "more_german" | "on_track" | "already_supported" | "pending" | "out_of_range";

export type ScreeningInput = {
  nwrCorrect: number;
  nwrAdministered: number;
  srPoints: number;
  srAdministered: number;
  compCorrect: number;
  compAdministered: number;
  complete: boolean;
};

export type EvaluationInput = {
  ageMonths: number;
  /** German-only children: equals ageMonths */
  germanExposureMonths: number;
  inSpeechTherapy: boolean;
  screening?: ScreeningInput;
  /** question id -> option id */
  parent?: { answers: Record<string, string> };
};

export type SignalResult = {
  id: string;
  fired: boolean;
  evaluated: boolean;
  value: number | boolean | null;
  threshold: string;
  titleKey: string;
  rationaleKey: string;
};

export type NoteResult = { id: string; messageKey: string };

export type AgeBandId = "A" | "B" | "C";

export type EvaluationResult = {
  route: Route;
  provisional: boolean;
  recheckInMonths?: 3 | 6;
  signals: SignalResult[];
  notes: NoteResult[];
  measures: {
    ageMonths: number;
    ageBand: AgeBandId | null;
    exposureMonths: number;
    nwrCorrect?: number;
    srPoints?: number;
    compCorrect?: number;
    germanComposite?: number;
    homeLangDevScore?: number;
  };
  indicatorSetVersion: string;
};
