import { getTranslations } from "next-intl/server";
import { letters } from "@/lib/content/load";
import { letterAudioFileKey, letterAudioText } from "@/lib/audio-scripts";
import { loadMessages } from "@/lib/messages";
import { formatDate, today } from "@/lib/dates";
import { dirFor, type ParentLocale } from "@/lib/locales";
import type { ResultView } from "@/lib/results";

export type LetterRoute = keyof typeof letters.routes;
export const hasLetter = (route: string): route is LetterRoute => route in letters.routes;

/**
 * Render a family letter (FR-9.1) and its generic audio script (FR-9.2: "your child" instead of
 * the name, so no names would ever reach a TTS service).
 */
export async function buildLetter(view: ResultView, route: LetterRoute, locale: ParentLocale, teacherName: string) {
  const t = await getTranslations({ locale, namespace: "letter" });
  const multilingual = view.child.homeLanguage !== "de";
  const langKey = `langName.${view.child.homeLanguage}`;
  const homeLanguage = t.has(langKey) ? t(langKey) : view.child.homeLanguage.toUpperCase();
  const vars = {
    childName: view.child.firstName,
    homeLanguage,
    teacherName,
    kitaName: view.kita.name,
    date: formatDate(today(), locale === "en" ? "en-GB" : locale),
  };
  const template = letters.routes[route];
  const keys = template.lines.filter((l) => multilingual || !l.multilingual).map((l) => l.key.replace(/^letter\./, ""));

  const lines = keys.map((k) => t(k, vars));
  const raw = loadMessages(locale).messages;
  const disclaimer = t(letters.disclaimerKey.replace(/^letter\./, ""));
  return {
    locale,
    dir: dirFor(locale),
    title: t("title"),
    lines,
    signature: t("signature", vars),
    // Latin names and dates inside RTL text need bidi isolation; the page renders these with <bdi>.
    signatureParts: [vars.teacherName, vars.kitaName, vars.date],
    separator: locale === "ar" ? "، " : ", ",
    disclaimer,
    // Same generic script the TTS build uses, so browser speech and mp3 say the same thing.
    audioText: letterAudioText(raw, route, multilingual, locale),
    audioKey: letterAudioFileKey(raw, route, multilingual),
  };
}
