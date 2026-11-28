import lettersJson from "@/content/letters.json";
import itemsJson from "@/content/items.json";

/**
 * Pure builders for letter/parent audio (build-time TTS and the browser speech fallback).
 * Everything here is generic text: no child names ever (NFR-4). Messages use only simple
 * {var} placeholders, so plain replacement is enough.
 */
type Tree = { [k: string]: string | Tree | unknown };
export type LetterRoute = keyof typeof lettersJson.routes;

export function get(tree: Tree, key: string): string | undefined {
  let cur: unknown = tree;
  for (const part of key.split(".")) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : undefined;
}

/** Substitution can leave a lower-case generic phrase at sentence start ("your child is…"). */
function capitaliseSentence(s: string, locale: string): string {
  return s.replace(/^(\p{Ll})/u, (c) => c.toLocaleUpperCase(locale));
}

const fill = (s: string, vars: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_m, k: string) => vars[k] ?? "").replace(/\s+([,.;:!?،])/g, "$1").replace(/\s{2,}/g, " ").trim();

const ROUTE_NS: Record<LetterRoute, string> = { refer: "refer", recheck: "recheck", more_german: "moreGerman", on_track: "onTrack" };

/** D10: de/en have hand-written scripts; refer has a multilingual variant with its own mp3. */
function dedicatedKey(route: LetterRoute, multilingual: boolean) {
  return `letter.${ROUTE_NS[route]}.${route === "refer" && multilingual ? "audioMultilingual" : "audio"}`;
}

export function letterAudioFileKey(messages: Tree, route: LetterRoute, multilingual: boolean): string {
  const base = lettersJson.routes[route].audioKey;
  return route === "refer" && multilingual && get(messages, dedicatedKey(route, true)) ? `${base}_multi` : base;
}

export function letterAudioText(messages: Tree, route: LetterRoute, multilingual: boolean, locale = "de"): string {
  const dedicated = get(messages, dedicatedKey(route, multilingual));
  if (dedicated) return dedicated;
  const vars = { childName: get(messages, "letter.audio.childName") ?? "", homeLanguage: get(messages, "letter.audio.homeLanguage") ?? "" };
  const lines = lettersJson.routes[route].lines
    .filter((l) => multilingual || !("multilingual" in l && l.multilingual))
    .map((l) => (l.key === "letter.greeting" ? (get(messages, "letter.audio.greeting") ?? "") : capitaliseSentence(fill(get(messages, l.key) ?? "", vars), locale)));
  lines.push(get(messages, lettersJson.disclaimerKey) ?? "");
  return lines.filter(Boolean).join(" ");
}

/** Every parent-facing sentence gets its own clip: public/audio/{lang}/{key}.mp3 (FR-16.2). */
export function parentAudioEntries(messages: Tree): Array<{ key: string; text: string }> {
  const generic = { name: get(messages, "letter.audio.childName") ?? "" };
  const out: Array<{ key: string; text: string }> = [];
  for (const k of ["parent.introTitle", "parent.intro", "parent.homeLanguageHint", "parent.thanks", "parent.tip1", "parent.tip2"]) {
    const v = get(messages, k);
    if (v) out.push({ key: k, text: fill(v, generic) });
  }
  const parent = (messages.parent ?? {}) as Tree;
  for (const [qid, q] of Object.entries(parent)) {
    if (!/^q\d+$/.test(qid) || !q || typeof q !== "object") continue;
    const qq = q as Tree;
    if (typeof qq.text === "string") out.push({ key: `parent.${qid}.text`, text: qq.text });
    for (const [oid, label] of Object.entries((qq.opt ?? {}) as Tree)) if (typeof label === "string") out.push({ key: `parent.${qid}.opt.${oid}`, text: label });
  }
  for (const w of ["w1", "w2"])
    for (const f of ["strategy", "explanation", "mission"]) {
      const v = get(messages, `coaching.${w}.${f}`);
      if (v) out.push({ key: `coaching.${w}.${f}`, text: v });
    }
  return out;
}

/** German stimuli for SR and comprehension. NWR nonwords must be recorded by a person (PRD §8.1). */
export function stimulusEntries(): Array<{ path: string; text: string }> {
  return [...itemsJson.sr.map((i) => ({ path: `stimuli/sr/${i.id}`, text: i.text })), ...itemsJson.comp.map((i) => ({ path: `stimuli/comp/${i.id}`, text: i.text }))];
}

/** `keys`: the message keys the text is built from, so a review list can show their verified flags. */
export type AudioJob = { rel: string; text: string; locale: string; kind: "parent" | "letter" | "coaching" | "stimulus"; keys: string[] };

/** Message keys letterAudioText() reads for this route/variant (dedicated D10 script, or the letter lines). */
export function letterAudioKeys(messages: Tree, route: LetterRoute, multilingual: boolean): string[] {
  const dedicated = dedicatedKey(route, multilingual);
  if (get(messages, dedicated)) return [dedicated];
  const lines = lettersJson.routes[route].lines.filter((l) => multilingual || !("multilingual" in l && l.multilingual));
  return [...lines.map((l) => (l.key === "letter.greeting" ? "letter.audio.greeting" : l.key)), "letter.audio.childName", "letter.audio.homeLanguage", lettersJson.disclaimerKey];
}

/** Every audio file the demo can use, as public/audio/<rel>.mp3 (shared by tts.ts and preflight). */
export function allAudioJobs(locales: Record<string, Tree>, only?: string[]): AudioJob[] {
  const jobs: AudioJob[] = [];
  for (const [locale, messages] of Object.entries(locales)) {
    if (only && !only.includes(locale)) continue;
    for (const e of parentAudioEntries(messages)) jobs.push({ rel: `${locale}/${e.key}`, text: e.text, locale, kind: e.key.startsWith("coaching.") ? "coaching" : "parent", keys: [e.key] });
    // tr/ar/uk letters go to multilingual families. de/en get both variants where they differ (D10).
    for (const route of Object.keys(lettersJson.routes) as LetterRoute[]) {
      const variants = locale === "de" || locale === "en" ? [false, true] : [true];
      const seen = new Set<string>();
      for (const multi of variants) {
        const rel = `${locale}/${letterAudioFileKey(messages, route, multi)}`;
        if (seen.has(rel)) continue;
        seen.add(rel);
        jobs.push({ rel, text: letterAudioText(messages, route, multi, locale), locale, kind: "letter", keys: letterAudioKeys(messages, route, multi) });
      }
    }
  }
  if (!only || only.includes("de")) for (const st of stimulusEntries()) jobs.push({ rel: st.path, text: st.text, locale: "de", kind: "stimulus", keys: [] });
  return jobs;
}

/** NWR stimuli are meant to be recorded by a person (PRD §8.1); see nwrJobs() for the TTS experiment. */
export const nwrStimulusPaths = () => itemsJson.nwr.map((i) => `stimuli/nwr/${i.id}`);

/** "tunabiku" -> "tu-na-bi-ku": one consonant-vowel syllable per chunk, so TTS stresses them evenly. */
export function syllabify(phones: string[]): string {
  const out: string[] = [];
  let cur = "";
  for (const p of phones) {
    cur += p;
    if (/^[aeiou]$/.test(p)) {
      out.push(cur);
      cur = "";
    }
  }
  if (cur) out.push(cur);
  return out.join("-");
}

/**
 * Experimental TTS nonwords (user request, 2026-11-28): a file is kept only if our own /nwr hears
 * every phone (ppc = 1.0, suggestedCorrect); otherwise it stays missing for a human recording.
 */
export function nwrJobs(): Array<{ id: string; rel: string; phones: string[]; text: string }> {
  return itemsJson.nwr.map((i) => ({ id: i.id, rel: `stimuli/nwr/${i.id}`, phones: i.phones, text: syllabify(i.phones) }));
}
