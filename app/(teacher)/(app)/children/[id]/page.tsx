import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2, ClipboardList, Play, XCircle } from "lucide-react";
import { ParentCheckQr } from "@/components/teacher/parent-check-qr";
import { ProfileEdit } from "@/components/teacher/profile-edit";
import { RouteChip } from "@/components/teacher/route-chip";
import { getChildDetail } from "@/lib/child-detail";
import { ageYm, formatDate, formatYearMonth } from "@/lib/dates";

const btn = "inline-flex h-12 items-center gap-2 rounded-xl px-5 text-base font-medium";

export default async function ChildProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const c = await getChildDetail((await params).id);
  if (!c) notFound();
  const t = await getTranslations();
  const locale = await getLocale();
  const latest = c.results[0];
  const langName = (l: string) => (t.has(`lang.${l}`) ? t(`lang.${l}`) : l.toUpperCase());

  const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="grid grid-cols-[12rem_1fr] gap-2 border-b py-2 last:border-0">
      <dt className="text-slate-600">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
  const Consent = ({ ok }: { ok: boolean }) =>
    ok ? (
      <span className="inline-flex items-center gap-1 text-green-800"><CheckCircle2 className="size-4" aria-hidden /> {c.consentDate ? t("child.consentOnFile", { date: formatDate(new Date(c.consentDate), locale) }) : t("common.yes")}</span>
    ) : (
      <span className="inline-flex items-center gap-1 text-red-800"><XCircle className="size-4" aria-hidden /> {t("child.consentMissing")}</span>
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-semibold">
          {c.firstName} {c.lastInitial && `${c.lastInitial}.`}
        </h1>
        {latest && <RouteChip route={latest.route} provisional={latest.provisional && latest.route !== "pending"} />}
      </div>
      {c.isGuest && <p className="rounded-lg bg-violet-50 p-3 text-violet-900">{t("child.guest")}</p>}

      <section className="flex flex-wrap gap-3">
        <Link href={`/children/${c.id}/screen`} className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}>
          <Play className="size-5" aria-hidden /> {c.openSessionId ? t("child.resumeScreening") : t("child.startScreening")}
        </Link>
        {!c.isGuest && <ParentCheckQr childId={c.id} childName={c.firstName} className={`${btn} border bg-white hover:bg-slate-50`} />}
        {latest && !c.isGuest && (
          <Link href={`/results/${latest.id}`} className={`${btn} border bg-white hover:bg-slate-50`}>
            <ClipboardList className="size-5" aria-hidden /> {t("child.viewResult")}
          </Link>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="rounded-xl border bg-white p-4">
          <dl>
            <Row label={t("child.birthMonth")}>{formatYearMonth(c.birthMonth, locale)}</Row>
            <Row label={t("child.age")}>{t("common.ageYm", ageYm(c.ageMonths))}</Row>
            <Row label={t("child.languages")}>{c.languages.map(langName).join(", ") || "–"}</Row>
            <Row label={t("child.strongestLanguage")}>{langName(c.strongestLanguage)}</Row>
            <Row label={t("child.exposureStart")}>
              {formatYearMonth(c.germanExposureStart, locale)} · {t("common.months", { n: c.exposureMonths })}
            </Row>
            <Row label={t("child.inTherapy")}>{c.inSpeechTherapy ? t("common.yes") : t("common.no")}</Row>
            <Row label={t("child.consentScreening")}><Consent ok={c.consentScreening} /></Row>
            <Row label={t("child.consentAudio")}><Consent ok={c.consentAudio} /></Row>
            <Row label={t("child.parentCheck")}>
              {c.parentCheck.completedAt
                ? t("child.parentCheckDone", { date: formatDate(new Date(c.parentCheck.completedAt), locale) })
                : c.parentCheck.activeToken
                  ? t("child.parentCheckOpen")
                  : t("dashboard.badge.parentPending")}
            </Row>
          </dl>
          {!c.isGuest && (
            <div className="mt-4">
              <ProfileEdit
                childId={c.id}
                languages={c.languages}
                homeLanguage={c.homeLanguage}
                strongestLanguage={c.strongestLanguage}
                germanExposureStart={c.germanExposureStart}
                inSpeechTherapy={c.inSpeechTherapy}
              />
            </div>
          )}
        </section>

        <section className="rounded-xl border bg-white p-4">
          <h2 className="mb-3 font-semibold">{t("child.history")}</h2>
          {c.results.length === 0 ? (
            <p className="text-sm text-slate-500">{t("child.noResults")}</p>
          ) : (
            <ol className="grid gap-2">
              {c.results.map((r) => (
                <li key={r.id}>
                  <Link href={`/results/${r.id}`} className="flex flex-col gap-1 rounded-lg p-2 hover:bg-slate-50">
                    <span className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString(locale === "de" ? "de-DE" : "en-GB")}</span>
                    <RouteChip route={r.route} provisional={r.provisional && r.route !== "pending"} className="self-start text-xs" />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
