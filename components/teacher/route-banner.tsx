import { getTranslations } from "next-intl/server";
import type { Route } from "@/lib/engine/types";
import { cn } from "@/lib/utils";
import { ROUTE_STYLE } from "./route-chip";

export async function RouteBanner({ route, provisional, recheckInMonths }: { route: Route; provisional: boolean; recheckInMonths?: number }) {
  const t = await getTranslations();
  const s = ROUTE_STYLE[route];
  const Icon = s.icon;
  return (
    <section className={cn("flex items-start gap-4 rounded-2xl border-2 p-5", s.banner, provisional && "border-dashed")} data-testid="route-banner" data-route={route}>
      <Icon className="mt-1 size-10 shrink-0" aria-hidden />
      <div className="grid gap-1">
        <h2 className="text-2xl font-semibold">
          {t(`route.${route}.label`)}
          {provisional && <span className="ms-3 align-middle text-base font-normal opacity-80">({t("common.provisional")})</span>}
        </h2>
        <p className="text-base">{t(`route.${route}.meaning`)}</p>
        {recheckInMonths && <p className="text-sm font-medium">{t("result.recheckIn", { n: recheckInMonths })}</p>}
      </div>
    </section>
  );
}
