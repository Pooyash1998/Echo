import { getTranslations } from "next-intl/server";
import { AlertCircle, Info } from "lucide-react";
import type { z } from "zod";
import type { EvaluationResultSchema } from "@/lib/engine/schema";

type Evaluation = z.infer<typeof EvaluationResultSchema>;

/** FR-8.2: each fired signal with value vs threshold, rationale and indicator ID. */
export async function WhyPanel({ evaluation }: { evaluation: Evaluation }) {
  const t = await getTranslations();
  const fired = evaluation.signals.filter((s) => s.fired);
  const quiet = evaluation.signals.filter((s) => !s.fired);
  const fmt = (v: number | boolean | null) => (v === null ? "–" : typeof v === "boolean" ? (v ? t("common.yes") : t("common.no")) : String(v));

  return (
    <section className="grid content-start gap-4 self-start rounded-2xl border bg-white p-5">
      <h2 className="text-xl font-semibold">{t("result.why")}</h2>
      {fired.length === 0 && <p className="text-slate-600">{t("result.noSignals")}</p>}
      <ul className="grid gap-3">
        {fired.map((s) => (
          <li key={s.id} className="rounded-xl border-s-4 border-red-500 bg-red-50/60 p-4" data-testid={`signal-${s.id}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="flex items-center gap-2 font-semibold">
                <AlertCircle className="size-5 text-red-700" aria-hidden /> {t(s.titleKey)}
              </h3>
              <code className="text-xs text-slate-500">{s.id}</code>
            </div>
            <p className="mt-1 text-sm">
              <strong>{t("result.measured")}:</strong> {fmt(s.value)} · <strong>{t("result.thresholdShort")}:</strong> {s.threshold}
            </p>
            <p className="mt-2 text-sm text-slate-700">{t(s.rationaleKey)}</p>
          </li>
        ))}
      </ul>

      {evaluation.notes.length > 0 && (
        <div className="grid gap-2">
          <h3 className="font-semibold">{t("result.notes")}</h3>
          {evaluation.notes.map((n) => (
            <p key={n.id} className="flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-sm text-sky-950">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{t(n.messageKey)}</span>
              <code className="ms-auto text-xs text-slate-500">{n.id}</code>
            </p>
          ))}
        </div>
      )}

      {quiet.length > 0 && (
        <details className="rounded-lg border p-3 text-sm">
          <summary className="cursor-pointer font-medium">{t("result.notFired")} ({quiet.length})</summary>
          <ul className="mt-2 grid gap-1">
            {quiet.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 text-slate-700">
                <span>{t(s.titleKey)}</span>
                <span className="text-slate-500">
                  {s.evaluated ? `${fmt(s.value)} (${s.threshold})` : t("result.notEvaluated")} · <code className="text-xs">{s.id}</code>
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
