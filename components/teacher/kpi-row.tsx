"use client";

import { useTranslations } from "next-intl";
import { ClipboardCheck, Clock, MessagesSquare, Stethoscope, UserRoundSearch } from "lucide-react";
import type { DashboardData } from "@/lib/children-schema";

export function KpiRow({ kpis }: { kpis: DashboardData["kpis"] }) {
  const t = useTranslations("dashboard.kpi");
  const items = [
    { label: t("screened"), value: `${kpis.screened}/${kpis.total}`, icon: ClipboardCheck, tone: "text-slate-700" },
    { label: t("refer"), value: kpis.refer, icon: Stethoscope, tone: "text-red-700" },
    { label: t("recheck"), value: kpis.recheck, icon: Clock, tone: "text-amber-700" },
    { label: t("moreGerman"), value: kpis.moreGerman, icon: MessagesSquare, tone: "text-blue-700" },
    { label: t("parentPending"), value: kpis.parentPending, icon: UserRoundSearch, tone: "text-slate-700" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {items.map((k) => (
        <div key={k.label} className="rounded-xl border bg-white p-3 shadow-sm">
          <div className={`flex items-center gap-2 text-sm ${k.tone}`}>
            <k.icon className="size-4" aria-hidden />
            {k.label}
          </div>
          <div className="mt-1 text-3xl font-semibold tabular-nums" data-testid={`kpi-${k.label}`}>{k.value}</div>
        </div>
      ))}
    </div>
  );
}
