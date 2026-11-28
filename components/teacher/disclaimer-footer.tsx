import { getTranslations } from "next-intl/server";
import { getActiveIndicatorSet } from "@/lib/indicators";

/** FR-1.3: persistent prototype disclaimer on every teacher screen (also printed). */
export async function DisclaimerFooter() {
  const t = await getTranslations();
  const indicatorSet = await getActiveIndicatorSet();
  return (
    <footer className="mt-auto border-t bg-white px-4 py-3 text-center text-xs text-slate-600 print:border-0 print:bg-transparent">
      <strong>{t("common.disclaimer")}</strong> <span className="text-slate-500">· {t("common.indicatorSet", { version: indicatorSet.version })}</span>
    </footer>
  );
}
