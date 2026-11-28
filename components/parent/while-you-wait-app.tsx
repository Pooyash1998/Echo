"use client";

import { useCallback, useEffect, useState } from "react";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { AlertTriangle, CheckCircle2, Lightbulb, Target } from "lucide-react";
import { playOrSpeak, stopAudio } from "@/lib/audio/play";
import { unlockAudio } from "@/lib/audio/unlock";
import { PARENT_LOCALE_COOKIE, dirFor, type ParentLocale } from "@/lib/locales";
import { cn } from "@/lib/utils";
import { EchoBat } from "@/components/child/echo-bat";
import { LanguageSwitcher } from "./language-picker";
import { SpeakerButton } from "./speaker-button";

type Bundle = { messages: Record<string, unknown>; unverified: boolean };
type Props = { token: string; initialLocale: ParentLocale; bundles: Record<ParentLocale, Bundle>; audioFiles: string[]; weeks: string[]; demoMode: boolean };

const todayKey = () => new Date().toISOString().slice(0, 10);
function readDone(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

/** M12 (FR-12.1/12.2): generic weekly cards; the "done today" tick lives only on this phone. */
export function WhileYouWaitApp(props: Props) {
  const [locale, setLocale] = useState<ParentLocale>(props.initialLocale);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirFor(locale);
  }, [locale]);
  return (
    <NextIntlClientProvider locale={locale} messages={props.bundles[locale].messages} timeZone="Europe/Berlin">
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-4">
        <LanguageSwitcher
          value={locale}
          onChange={(l) => {
            document.cookie = `${PARENT_LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
            stopAudio();
            setLocale(l);
          }}
        />
        <Cards {...props} locale={locale} />
      </main>
    </NextIntlClientProvider>
  );
}

function Cards({ token, weeks, audioFiles, bundles, demoMode, locale }: Props & { locale: ParentLocale }) {
  const t = useTranslations("coaching");
  const [week, setWeek] = useState(weeks[0]);
  const doneKey = `echo_w_${token}_${week}_${todayKey()}`;
  const [done, setDone] = useState(false);
  useEffect(() => setDone(readDone(doneKey)), [doneKey]);

  const speak = useCallback(
    (key: string) => {
      unlockAudio();
      const url = `/audio/${locale}/coaching.${key}.mp3`;
      void playOrSpeak({ url: audioFiles.includes(url) ? url : null, text: t(key), lang: locale });
    },
    [locale, audioFiles, t],
  );
  useEffect(() => () => stopAudio(), []);

  const toggle = () => {
    const next = !done;
    setDone(next);
    try {
      if (next) localStorage.setItem(doneKey, "1");
      else localStorage.removeItem(doneKey);
    } catch {
      // private mode: the tick just won't persist
    }
  };

  return (
    <>
      {demoMode && bundles[locale].unverified && (
        <span className="inline-flex items-center gap-1 self-start rounded-full bg-amber-100 px-2.5 py-1 text-xs text-amber-900">
          <AlertTriangle className="size-3" aria-hidden /> unverified translation
        </span>
      )}
      <div className="flex items-center gap-3">
        <EchoBat className="size-16 shrink-0" />
        <div>
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="text-base text-slate-700">{t("intro")}</p>
        </div>
      </div>
      <div className="flex gap-2" role="tablist">
        {weeks.map((w, i) => (
          <button
            key={w}
            role="tab"
            aria-selected={w === week}
            onClick={() => setWeek(w)}
            className={cn("h-11 flex-1 rounded-full text-base font-medium", w === week ? "bg-indigo-600 text-white" : "bg-white text-slate-700")}
          >
            {t("week", { n: i + 1 })}
          </button>
        ))}
      </div>
      <article className="grid gap-4 rounded-3xl bg-white p-5 shadow-sm" data-testid={`coaching-${week}`}>
        <section className="grid gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-indigo-700">
            <Lightbulb className="size-4" aria-hidden /> {t("strategyLabel")}
          </div>
          <div className="flex items-start gap-3">
            <h2 className="flex-1 text-2xl font-semibold leading-snug">{t(`${week}.strategy`)}</h2>
            <SpeakerButton size="lg" onPlay={() => speak(`${week}.explanation`)} label={t("listen")} />
          </div>
          <p className="text-lg leading-relaxed">{t(`${week}.explanation`)}</p>
        </section>
        <section className="grid gap-2 rounded-2xl bg-amber-50 p-4">
          <div className="flex items-center gap-2 text-sm font-medium text-amber-800">
            <Target className="size-4" aria-hidden /> {t("missionLabel")}
          </div>
          <div className="flex items-start gap-3">
            <p className="flex-1 text-lg font-medium">{t(`${week}.mission`)}</p>
            <SpeakerButton onPlay={() => speak(`${week}.mission`)} label={t("listen")} />
          </div>
        </section>
        <button
          onClick={toggle}
          aria-pressed={done}
          className={cn("flex h-16 items-center justify-center gap-2 rounded-2xl text-lg font-semibold", done ? "bg-green-600 text-white" : "border-2 border-green-600 text-green-800")}
        >
          <CheckCircle2 className="size-6" aria-hidden /> {t("doneToday")}
        </button>
        {done && <p className="text-center text-lg text-green-800">{t("doneThanks")}</p>}
      </article>
    </>
  );
}
