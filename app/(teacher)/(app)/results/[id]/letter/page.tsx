import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { FamilyLetter } from "@/components/print/family-letter";
import { LetterAudio } from "@/components/print/letter-audio";
import { PrintButton } from "@/components/print/print-button";
import { audioManifest } from "@/lib/audio/manifest";
import { buildLetter, hasLetter } from "@/lib/letter";
import { NATIVE_NAMES, PARENT_LOCALES, isParentLocale } from "@/lib/locales";
import { loadMessages } from "@/lib/messages";
import { getResultView } from "@/lib/results";
import { requireTeacher } from "@/lib/teacher";
import { cn } from "@/lib/utils";

export default async function LetterPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ lang?: string }> }) {
  const [{ id }, { lang }] = await Promise.all([params, searchParams]);
  const view = await getResultView(id);
  if (!view) notFound();
  const t = await getTranslations();
  const teacher = await requireTeacher();
  if (!hasLetter(view.route)) {
    return <p className="rounded-lg bg-slate-100 p-4">{t("letter.noLetter")}</p>;
  }
  // FR-9.3: default language is the one used in the parent check.
  const locale = isParentLocale(lang) ? lang : isParentLocale(view.parent?.language) ? view.parent.language : "de";
  const letter = await buildLetter(view, view.route, locale, view.teacherName ?? teacher.name);
  const audioUrl = `/audio/${locale}/${letter.audioKey}.mp3`;
  const hasMp3 = audioManifest(locale).includes(audioUrl);
  const unverified = loadMessages(locale).status.unverified.some((k) => k.startsWith("letter."));

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 print:hidden">
        <Link href={`/results/${view.id}`} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> {t("result.title")}: {view.child.firstName}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-600">{t("letter.pickLanguage")}:</span>
          {PARENT_LOCALES.map((l) => (
            <Link
              key={l}
              href={`/results/${view.id}/letter?lang=${l}`}
              lang={l}
              className={cn("rounded-full px-3 py-1.5 text-sm", l === locale ? "bg-indigo-600 text-white" : "border bg-white hover:bg-slate-50")}
            >
              {NATIVE_NAMES[l]}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <LetterAudio url={hasMp3 ? audioUrl : null} text={letter.audioText} lang={locale} label={t("letter.play")} hint={hasMp3 ? null : t("letter.audioUnavailable")} />
          <PrintButton label={t("letter.print")} />
        </div>
        {unverified && (
          <p className="flex items-center gap-2 text-sm text-amber-800">
            <AlertTriangle className="size-4" aria-hidden /> {t("parent.unverified")}
          </p>
        )}
      </div>
      <FamilyLetter letter={letter} kita={view.kita} />
    </div>
  );
}
