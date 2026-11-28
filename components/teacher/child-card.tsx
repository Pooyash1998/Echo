"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Bell, UserRoundSearch } from "lucide-react";
import type { z } from "zod";
import type { ChildCardSchema } from "@/lib/children-schema";
import { RouteChip } from "./route-chip";

type Card = z.infer<typeof ChildCardSchema>;

export function ChildCard({ card }: { card: Card }) {
  const t = useTranslations();
  const y = Math.floor(card.ageMonths / 12);
  const m = card.ageMonths % 12;
  return (
    <Link
      href={`/children/${card.id}`}
      className="flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow focus-visible:outline-3 focus-visible:outline-indigo-500"
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-lg font-semibold">
          {card.firstName} {card.lastInitial && `${card.lastInitial}.`}
        </span>
        <span className="text-sm tabular-nums text-slate-600">{t("common.ageYm", { y, m })}</span>
      </div>
      <div className="flex flex-wrap gap-1">
        {card.languages.map((l) => (
          <span key={l} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs uppercase text-slate-700">{l}</span>
        ))}
      </div>
      <RouteChip route={card.route} provisional={card.provisional && card.route !== "pending"} className="self-start" />
      {(card.badges.parentPending || card.badges.followUpDue) && (
        <div className="flex flex-wrap gap-2 text-xs">
          {card.badges.parentPending && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-700">
              <UserRoundSearch className="size-3" aria-hidden /> {t("dashboard.badge.parentPending")}
            </span>
          )}
          {card.badges.followUpDue && (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-orange-800">
              <Bell className="size-3" aria-hidden /> {t("dashboard.badge.followUpDue")}
            </span>
          )}
        </div>
      )}
    </Link>
  );
}
