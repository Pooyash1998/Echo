import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2, CircleDashed } from "lucide-react";
import { formatDate } from "@/lib/dates";
import type { ResultView } from "@/lib/results";

/** FR-8.4: parent-check status and answer summary (teacher view only, never shown to parents). */
export async function ParentAnswers({ view }: { view: ResultView }) {
  const t = await getTranslations();
  const locale = await getLocale();
  if (!view.parent)
    return (
      <section className="rounded-2xl border bg-white p-5">
        <h2 className="mb-2 flex items-center gap-2 text-xl font-semibold">
          <CircleDashed className="size-5 text-slate-500" aria-hidden /> {t("result.parentStatus")}
        </h2>
        <p className="text-slate-600">{view.parentCheckOpen ? t("child.parentCheckOpen") : t("dashboard.badge.parentPending")}</p>
      </section>
    );
  return (
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="mb-1 flex items-center gap-2 text-xl font-semibold">
        <CheckCircle2 className="size-5 text-green-700" aria-hidden /> {t("result.parentStatus")}
      </h2>
      <p className="mb-3 text-sm text-slate-600">
        {view.parent.completedAt && t("child.parentCheckDone", { date: formatDate(new Date(view.parent.completedAt), locale) })}
        {view.parent.language && ` · ${t(`lang.${view.parent.language}`)}`}
      </p>
      <dl className="grid gap-1 text-sm">
        {view.questions.map((q) => {
          const a = view.parent?.answers[q.id];
          return (
            <div key={q.id} className="grid grid-cols-[1fr_auto] gap-3 border-b py-1.5 last:border-0">
              <dt className="text-slate-700">{t(`parent.${q.id}.text`)}</dt>
              <dd className="font-medium">{a ? t(`parent.${q.id}.opt.${a}`) : "–"}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
