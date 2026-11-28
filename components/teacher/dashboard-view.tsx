"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Gamepad2 } from "lucide-react";
import { DashboardSchema, type DashboardData } from "@/lib/children-schema";
import { usePoll } from "@/lib/use-poll";
import { cn } from "@/lib/utils";
import { ChildCard } from "./child-card";
import { KpiRow } from "./kpi-row";
import { ROUTE_STYLE } from "./route-chip";

type Filter = "all" | "action" | "notScreened" | "followUpDue";
const parse = (v: unknown) => DashboardSchema.parse(v);

export function DashboardView({ initial, groupName, demoMode }: { initial: DashboardData; groupName: string; demoMode: boolean }) {
  const t = useTranslations("dashboard");
  const data = usePoll("/api/children", initial, parse);
  const [filter, setFilter] = useState<Filter>("all");
  const guest = data.cards.find((c) => c.isGuest);

  const cards = useMemo(() => {
    const kids = data.cards.filter((c) => !c.isGuest);
    const filtered = kids.filter((c) =>
      filter === "all" ? true : filter === "action" ? c.route === "refer" || c.route === "recheck" || c.badges.followUpDue : filter === "followUpDue" ? c.badges.followUpDue : c.route === "pending",
    );
    return filtered.sort((a, b) => ROUTE_STYLE[a.route].severity - ROUTE_STYLE[b.route].severity || a.firstName.localeCompare(b.firstName, "de"));
  }, [data.cards, filter]);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold">{t("title", { group: groupName })}</h1>
      <KpiRow kpis={data.kpis} />
      <div className="flex gap-2" role="tablist">
        {(["all", "action", "notScreened", "followUpDue"] as const).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={cn("h-11 rounded-full border px-4 text-sm font-medium", filter === f ? "border-indigo-600 bg-indigo-600 text-white" : "bg-white hover:bg-slate-50")}
          >
            {t(`filter.${f}`)}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {demoMode && guest && (
          <Link
            href={`/children/${guest.id}/screen`}
            className="flex flex-col justify-between gap-2 rounded-xl border-2 border-dashed border-violet-400 bg-violet-50 p-4 text-violet-950 hover:bg-violet-100"
          >
            <span className="flex items-center gap-2 text-lg font-semibold">
              <Gamepad2 className="size-5" aria-hidden /> {t("guestCard")}
            </span>
            <span className="text-sm">{t("guestHint")}</span>
          </Link>
        )}
        {cards.map((c) => (
          <ChildCard key={c.id} card={c} />
        ))}
      </div>
      {cards.length === 0 && <p className="text-slate-600">{t("empty")}</p>}
    </div>
  );
}
