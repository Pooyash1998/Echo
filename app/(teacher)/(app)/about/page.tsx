import { getTranslations } from "next-intl/server";
import { getActiveIndicatorSet } from "@/lib/indicators";

export default async function AboutPage() {
  const t = await getTranslations();
  const indicatorSet = await getActiveIndicatorSet();
  return (
    <div className="prose max-w-2xl">
      <h1 className="text-2xl font-semibold">{t("common.about")}</h1>
      <p className="mt-4 text-lg">{t("common.intendedUse")}</p>
      <p className="mt-4 text-sm text-slate-600">
        {t("common.indicatorSet", { version: indicatorSet.version })} — {indicatorSet.source}
      </p>
    </div>
  );
}
