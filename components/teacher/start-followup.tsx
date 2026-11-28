"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { CalendarCheck } from "lucide-react";

/** FR-11.1 on the result page: one tap creates the 4-week follow-up. */
export function StartFollowUp({ childId, resultId, existingDueAt, className }: { childId: string; resultId: string; existingDueAt: string | null; className?: string }) {
  const t = useTranslations("followups");
  const [dueAt, setDueAt] = useState(existingDueAt);
  if (dueAt)
    return (
      <Link href="/followups" className={className}>
        <CalendarCheck className="size-5" aria-hidden /> {t("startedUntil", { date: new Date(dueAt).toLocaleDateString("de-DE") })}
      </Link>
    );
  return (
    <button
      className={className}
      onClick={async () => {
        const res = await fetch("/api/followups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ childId, resultId }) });
        if (res.ok) setDueAt(((await res.json()) as { dueAt: string }).dueAt);
      }}
    >
      <CalendarCheck className="size-5" aria-hidden /> {t("start")}
    </button>
  );
}
