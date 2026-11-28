import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft, FileText, Mail, Play } from "lucide-react";
import { ParentAnswers } from "@/components/teacher/parent-answers";
import { ParentCheckQr } from "@/components/teacher/parent-check-qr";
import { QrButton } from "@/components/teacher/qr-button";
import { StartFollowUp } from "@/components/teacher/start-followup";
import { db } from "@/lib/db";
import { publicBaseUrl } from "@/lib/parent-checks";
import { newToken } from "@/lib/tokens";
import { storyEnabled } from "@/lib/story/load";
import { ResultLive } from "@/components/teacher/result-live";
import { RouteBanner } from "@/components/teacher/route-banner";
import { ScoresTable } from "@/components/teacher/scores-table";
import { WhyPanel } from "@/components/teacher/why-panel";
import { ageYm } from "@/lib/dates";
import { getResultView } from "@/lib/results";

const btn = "inline-flex h-12 items-center gap-2 rounded-xl px-5 font-medium";
const LETTER_ROUTES = ["refer", "recheck", "more_german", "on_track"];

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const view = await getResultView((await params).id);
  if (!view) notFound();
  const t = await getTranslations();
  const { route, evaluation } = view;
  const letterLang = view.parent?.language ?? "de";

  return (
    <div className="grid gap-5">
      <ResultLive id={view.id} />
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/children/${view.child.id}`} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:underline">
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden /> {view.child.firstName} {view.child.lastInitial && `${view.child.lastInitial}.`}
        </Link>
        <span className="text-sm text-slate-500">· {t("common.ageYm", ageYm(evaluation.measures.ageMonths))}</span>
      </div>
      <h1 className="text-3xl font-semibold">
        {t("result.title")}: {view.child.firstName}
      </h1>

      <RouteBanner route={route} provisional={view.provisional && route !== "pending"} recheckInMonths={evaluation.recheckInMonths} />

      <section className="flex flex-wrap gap-3">
        {LETTER_ROUTES.includes(route) && (
          <Link href={`/results/${view.id}/letter?lang=${letterLang}`} className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}>
            <Mail className="size-5" aria-hidden /> {t("result.letter")}
          </Link>
        )}
        {route !== "pending" && route !== "out_of_range" && (
          <Link href={`/results/${view.id}/doctor`} className={`${btn} border bg-white hover:bg-slate-50`}>
            <FileText className="size-5" aria-hidden /> {t("result.doctor")}
          </Link>
        )}
        {route === "refer" && (
          <StartFollowUp
            childId={view.child.id}
            resultId={view.id}
            existingDueAt={(await db.followUp.findFirst({ where: { childId: view.child.id }, orderBy: { updatedAt: "desc" } }))?.dueAt.toISOString() ?? null}
            className={`${btn} border bg-white hover:bg-slate-50`}
          />
        )}
        {route === "refer" && (
          // M12: generic cards, so the token is a fresh link ID with no child data behind it.
          <QrButton
            url={`${publicBaseUrl(await headers())}/w/${newToken()}?lang=${letterLang}`}
            label={t("result.whileYouWait")}
            title={t("result.whileYouWaitTitle")}
            hint={t("result.whileYouWaitHint")}
            className={`${btn} border bg-white hover:bg-slate-50`}
          />
        )}
        {!view.parent && <ParentCheckQr childId={view.child.id} childName={view.child.firstName} className={`${btn} border bg-white hover:bg-slate-50`} />}
        {route === "pending" && (
          <Link href={`/children/${view.child.id}/screen`} className={`${btn} border bg-white hover:bg-slate-50`}>
            <Play className="size-5" aria-hidden /> {t("child.startScreening")}
          </Link>
        )}
      </section>
      {storyEnabled() && (
        // M15: experimental, isolated; only linked when STORY_ENABLED=true.
        <Link href="/story" className="inline-flex items-center gap-1 self-start text-sm text-violet-800 underline-offset-4 hover:underline">
          {t("story.link")}
        </Link>
      )}
      {view.provisional && route === "on_track" && <p className="rounded-lg bg-amber-50 p-3 text-amber-900">{t("result.sendParentCheck")}</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        <WhyPanel evaluation={evaluation} />
        <div className="grid content-start gap-5">
          <ScoresTable view={view} />
          <ParentAnswers view={view} />
        </div>
      </div>
      <p className="text-xs text-slate-500">
        {t("common.indicatorSet", { version: view.indicatorSetVersion })} · {t("common.disclaimer")}
      </p>
    </div>
  );
}
