import { getTranslations } from "next-intl/server";
import { SettingsView } from "@/components/teacher/settings-view";
import { defaultSet, getActiveIndicatorSet, indicatorHistory } from "@/lib/indicators";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const t = await getTranslations("settings");
  const active = await getActiveIndicatorSet();
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="mt-1 text-slate-600">
          {t("activeNow")}: <code className="font-semibold">{active.version}</code> · {active.source}
        </p>
      </div>
      <SettingsView activeVersion={active.version} defaultVersion={defaultSet.version} history={await indicatorHistory()} />
    </div>
  );
}
