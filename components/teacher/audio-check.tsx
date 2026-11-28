"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Play } from "lucide-react";
import { playOrSpeak } from "@/lib/audio/play";
import type { ReviewGroup } from "@/lib/audio/review";
import { NATIVE_NAMES, dirFor, type ParentLocale } from "@/lib/locales";
import { cn } from "@/lib/utils";

const chip = "rounded-full px-2 py-0.5 text-xs";

/** Demo-only review list: native speakers tap through every clip of their language. */
export function AudioCheck({ groups }: { groups: ReviewGroup[] }) {
  const t = useTranslations("demo");
  const [onlyUnverified, setOnlyUnverified] = useState(false);
  const [playing, setPlaying] = useState<string | null>(null);

  async function play(rel: string, url: string | null, text: string, lang: string, nwr: boolean) {
    setPlaying(rel);
    // Same fallback rates as child mode and the parent check.
    await playOrSpeak({ url, text, lang, rate: nwr ? 0.6 : 0.85 });
    setPlaying((p) => (p === rel ? null : p));
  }

  return (
    <section className="grid gap-3 rounded-2xl border bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">{t("audioTitle")}</h2>
        <label className="ms-auto flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-5" checked={onlyUnverified} onChange={(e) => setOnlyUnverified(e.target.checked)} />
          {t("audioOnlyUnverified")}
        </label>
      </div>
      <p className="text-sm text-slate-600">{t("audioHint")}</p>
      {groups.map((g) => {
        const clips = onlyUnverified ? g.clips.filter((c) => !c.verified || (c.kind === "nwr" && !c.nwrKept)) : g.clips;
        const mp3 = g.clips.filter((c) => c.url).length;
        const unverified = g.clips.filter((c) => !c.verified).length;
        return (
          <details key={g.id} className="rounded-xl border">
            <summary className="flex cursor-pointer flex-wrap items-center gap-2 p-3 font-semibold">
              {g.id === "stimuli" ? t("audioStimuli") : NATIVE_NAMES[g.lang as ParentLocale]}
              <span className={cn(chip, "bg-slate-100")}>{t("audioClips", { n: g.clips.length })}</span>
              <span className={cn(chip, mp3 === g.clips.length ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900")}>{t("audioMp3", { n: mp3 })}</span>
              {unverified > 0 && <span className={cn(chip, "bg-amber-100 text-amber-900")}>{t("audioUnverified", { n: unverified })}</span>}
            </summary>
            <ul className="divide-y">
              {clips.map((c) => (
                <li key={c.rel} className="flex items-start gap-3 p-3">
                  <button
                    onClick={() => play(c.rel, c.url, c.text, c.lang, c.kind === "nwr")}
                    aria-label={t("audioPlay")}
                    className={cn("grid size-11 shrink-0 place-items-center rounded-full border", playing === c.rel ? "bg-indigo-600 text-white" : "bg-white")}
                  >
                    <Play className="size-5" />
                  </button>
                  <div className="grid min-w-0 gap-1">
                    <p dir={dirFor(c.lang)} lang={c.lang} className="text-sm">{c.text}</p>
                    <div className="flex flex-wrap gap-1.5">
                      <code className="text-xs text-slate-500">{c.rel}</code>
                      <span className={cn(chip, c.source === "speech" ? "bg-slate-100 text-slate-700" : "bg-sky-100 text-sky-900")}>
                        {c.source === "tts" ? t("audioSourceTts", { model: c.model ?? "" }) : c.source === "human" ? t("audioSourceHuman") : t("audioSourceSpeech")}
                      </span>
                      {c.kind === "nwr" ? (
                        <span className={cn(chip, c.nwrKept ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900")}>{c.nwrKept ? t("audioNwrKept") : t("audioNwrHuman")}</span>
                      ) : (
                        <span className={cn(chip, c.verified ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900")}>{c.verified ? t("audioVerified") : t("audioNotVerified")}</span>
                      )}
                      {c.stale && <span className={cn(chip, "bg-red-100 text-red-900")}>{t("audioTextChanged")}</span>}
                      {c.notBuilt && <span className={cn(chip, "bg-red-100 text-red-900")}>{t("audioNotBuilt")}</span>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </section>
  );
}
