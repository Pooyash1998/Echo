import fs from "node:fs";
import path from "node:path";
import de from "@/messages/de.json";
import en from "@/messages/en.json";
import tr from "@/messages/tr.json";
import ar from "@/messages/ar.json";
import uk from "@/messages/uk.json";
import { allAudioJobs, nwrJobs } from "@/lib/audio-scripts";
import { audioManifest } from "@/lib/audio/manifest";
import { TtsCacheSchema, type TtsCache } from "@/lib/audio/tts-cache";
import { verifiedKeys } from "@/lib/messages";
import { PARENT_LOCALES, type ParentLocale } from "@/lib/locales";

export type ReviewClip = {
  rel: string;
  text: string;
  lang: string;
  kind: "parent" | "letter" | "coaching" | "stimulus" | "nwr";
  /** Served mp3 URL, or null when the browser voice reads the text. */
  url: string | null;
  source: "tts" | "human" | "speech";
  model: string | null;
  verified: boolean;
  /** The text changed since the mp3 was generated (rerun pnpm content:tts). */
  stale: boolean;
  /** The file exists but is newer than the production build, so next start does not serve it. */
  notBuilt: boolean;
  nwrKept?: boolean;
};
export type ReviewGroup = { id: string; lang: string; clips: ReviewClip[] };

function loadCache(): TtsCache {
  try {
    return TtsCacheSchema.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "tts-cache.json"), "utf8")));
  } catch {
    return { version: 1, clips: {}, nwr: {} };
  }
}

/** Demo-only review list (FR-14 extra): every clip the app can play, grouped by language. */
export function audioReview(): ReviewGroup[] {
  const cache = loadCache();
  const served = new Set(PARENT_LOCALES.flatMap((l) => audioManifest(l)).concat(audioManifest("stimuli")));
  const exists = (rel: string) => fs.existsSync(path.join(process.cwd(), "public", "audio", `${rel}.mp3`));
  const clip = (rel: string, text: string, lang: string, kind: ReviewClip["kind"], verified: boolean): ReviewClip => {
    const url = `/audio/${rel}.mp3`;
    const c = cache.clips[rel];
    const onDisk = exists(rel);
    return {
      rel,
      text,
      lang,
      kind,
      url: served.has(url) ? url : null,
      source: !onDisk ? "speech" : c ? "tts" : "human",
      model: c?.model ?? null,
      verified,
      stale: !!c && onDisk && kind !== "nwr" && c.text !== text,
      notBuilt: onDisk && !served.has(url),
    };
  };

  const jobs = allAudioJobs({ de, en, tr, ar, uk } as unknown as Record<string, Record<string, unknown>>);
  const groups: ReviewGroup[] = PARENT_LOCALES.map((l: ParentLocale) => {
    const v = verifiedKeys(l);
    const ok = (keys: string[]) => v === "master" || keys.every((k) => v[k]);
    return { id: l, lang: l, clips: jobs.filter((j) => j.locale === l && j.kind !== "stimulus").map((j) => clip(j.rel, j.text, l, j.kind, ok(j.keys))) };
  });
  const stimuli = jobs.filter((j) => j.kind === "stimulus").map((j) => clip(j.rel, j.text, "de", "stimulus", true));
  // Without a kept TTS file, child mode speaks the plain nonword ("lumi"), so the review does the same.
  const nwr = nwrJobs().map((n) => ({ ...clip(n.rel, cache.clips[n.rel]?.text ?? n.phones.join(""), "de", "nwr", true), nwrKept: cache.nwr[n.id]?.kept ?? false }));
  return [{ id: "stimuli", lang: "de", clips: [...nwr, ...stimuli] }, ...groups];
}
