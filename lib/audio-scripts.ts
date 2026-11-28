import lettersJson from "@/content/letters.json";
import itemsJson from "@/content/items.json";

/**
 * Pure builders for the build-time TTS script. Everything here is generic text: no child
 * names ever (NFR-4). Messages use only simple {var} placeholders, so plain replacement is enough.
 */
type Tree = { [k: string]: string | Tree | unknown };

export function get(tree: Tree, key: string): string | undefined {
  let cur: unknown = tree;
  for (const part of key.split(".")) {
    if (!cur || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === "string" ? cur : undefined;
}

const fill = (s: string, vars: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_m, k: string) => vars[k] ?? "").replace(/\s+([,.;:!?،])/g, "$1").replace(/\s{2,}/g, " ").trim();

export function letterAudioText(messages: Tree, route: keyof typeof lettersJson.routes, multilingual: boolean): string {
  const vars = { childName: get(messages, "letter.audio.childName") ?? "", homeLanguage: get(messages, "letter.audio.homeLanguage") ?? "" };
  const lines = lettersJson.routes[route].lines
    .filter((l) => multilingual || !("multilingual" in l && l.multilingual))
    .map((l) => (l.key === "letter.greeting" ? (get(messages, "letter.audio.greeting") ?? "") : fill(get(messages, l.key) ?? "", vars)));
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
  return out;
}

/** German stimuli for SR and comprehension. NWR nonwords must be recorded by a person (PRD §8.1). */
export function stimulusEntries(): Array<{ path: string; text: string }> {
  return [...itemsJson.sr.map((i) => ({ path: `stimuli/sr/${i.id}`, text: i.text })), ...itemsJson.comp.map((i) => ({ path: `stimuli/comp/${i.id}`, text: i.text }))];
}
