"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Bell } from "lucide-react";
import { z } from "zod";
import { FOLLOWUP_STATUSES } from "@/lib/followups-shared";
import { RouteSchema } from "@/lib/content/schemas";
import { usePoll } from "@/lib/use-poll";
import { cn } from "@/lib/utils";
import { RouteChip } from "./route-chip";

const RowSchema = z.object({
  childId: z.string(),
  name: z.string(),
  route: RouteSchema,
  resultId: z.string().nullable(),
  followUp: z.object({ id: z.string(), status: z.enum(FOLLOWUP_STATUSES), dueAt: z.string(), note: z.string().nullable(), due: z.boolean() }).nullable(),
});
const parse = (v: unknown) => z.array(RowSchema).parse(v);
type Row = z.infer<typeof RowSchema>;

export function FollowUpBoard({ initial }: { initial: Row[] }) {
  const t = useTranslations("followups");
  const locale = useLocale();
  const polled = usePoll("/api/followups", initial, parse);
  const [local, setLocal] = useState<Record<string, string>>({});

  async function setStatus(row: Row, status: string) {
    if (!row.followUp) return;
    setLocal((l) => ({ ...l, [row.followUp!.id]: status }));
    await fetch(`/api/followups/${row.followUp.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
  }
  async function start(row: Row) {
    if (!row.resultId) return;
    await fetch("/api/followups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ childId: row.childId, resultId: row.resultId }) });
  }

  if (polled.length === 0) return <p className="text-slate-600">{t("empty")}</p>;
  return (
    <table className="w-full rounded-2xl border bg-white text-sm">
      <thead className="text-slate-600">
        <tr className="border-b">
          <th className="p-3 text-start font-medium">{t("child")}</th>
          <th className="p-3 text-start font-medium">{t("route")}</th>
          <th className="p-3 text-start font-medium">{t("status")}</th>
          <th className="p-3 text-start font-medium">{t("dueAt")}</th>
        </tr>
      </thead>
      <tbody>
        {polled.map((row) => (
          <tr key={row.childId} className={cn("border-b last:border-0", row.followUp?.due && "bg-orange-50")} data-testid={`followup-${row.name}`}>
            <td className="p-3 font-medium">
              <Link href={`/children/${row.childId}`} className="hover:underline">{row.name}</Link>
            </td>
            <td className="p-3"><RouteChip route={row.route} className="text-xs" /></td>
            <td className="p-3">
              {row.followUp ? (
                <select
                  value={local[row.followUp.id] ?? row.followUp.status}
                  onChange={(e) => setStatus(row, e.target.value)}
                  className="h-11 rounded-lg border bg-white px-2"
                  aria-label={t("status")}
                >
                  {FOLLOWUP_STATUSES.map((s) => (
                    <option key={s} value={s}>{t(`statusLabel.${s}`)}</option>
                  ))}
                </select>
              ) : (
                <button onClick={() => start(row)} className="h-11 rounded-lg bg-indigo-600 px-3 font-medium text-white">{t("start")}</button>
              )}
            </td>
            <td className="p-3">
              {row.followUp && (
                <span className="inline-flex items-center gap-1">
                  {row.followUp.due && <Bell className="size-4 text-orange-700" aria-label={t("due")} />}
                  {new Date(row.followUp.dueAt).toLocaleDateString(locale === "de" ? "de-DE" : "en-GB")}
                  {row.followUp.due && <span className="font-medium text-orange-800">· {t("due")}</span>}
                </span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
