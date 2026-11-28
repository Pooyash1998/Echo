"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { NwrScoreSchema } from "@/lib/content/schemas";
import { cn } from "@/lib/utils";

export const AiResponseSchema = z.union([NwrScoreSchema, z.object({ unavailable: z.literal(true) })]);
export const SentenceScoreSchema = z.object({
  transcript: z.string(),
  targetWords: z.array(z.string()),
  words: z.array(z.object({ op: z.enum(["match", "sub", "del", "ins"]), target: z.string().optional(), heard: z.string().optional() })),
  errors: z.number(),
  suggestedScore: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  latencyMs: z.number(),
});
export const SentenceResponseSchema = z.union([SentenceScoreSchema, z.object({ unavailable: z.literal(true) })]);
export type AiState =
  | { kind: "idle" }
  | { kind: "recording" }
  | { kind: "scoring" }
  | { kind: "unavailable" }
  | { kind: "score"; data: z.infer<typeof NwrScoreSchema> }
  | { kind: "sentence"; data: z.infer<typeof SentenceScoreSchema> };

/**
 * FR-4.4 suggestion chip: recognised phones with mismatches highlighted, PPC and a suggestion.
 * It only suggests; the teacher's tap is the score.
 */
export function AiChip({ state, audioOn }: { state: AiState; audioOn: boolean }) {
  const t = useTranslations("screen");
  const [open, setOpen] = useState(false);
  if (!audioOn) return <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">{t("aiUnavailable")}</span>;
  if (state.kind === "idle") return null;
  if (state.kind === "recording")
    return (
      <span className="inline-flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
        <span className="size-2.5 animate-pulse rounded-full bg-rose-600" /> {t("recording")}
      </span>
    );
  if (state.kind === "scoring") return <span className="animate-pulse rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">{t("aiThinking")}</span>;
  if (state.kind === "unavailable") return <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700" data-testid="ai-unavailable">{t("aiUnavailable")}</span>;

  if (state.kind === "sentence") return <SentenceChip data={state.data} open={open} onToggle={() => setOpen((o) => !o)} />;
  const d = state.data;
  const matches = d.alignment.filter((a) => a.op === "match").length;
  const total = d.target.length;
  const pct = Math.round(d.ppc * 100);
  return (
    <button
      type="button"
      onClick={() => setOpen((o) => !o)}
      data-testid="ai-chip"
      className={cn("rounded-lg border px-3 py-1.5 text-start text-xs", d.suggestedCorrect ? "border-green-300 bg-green-50 text-green-950" : "border-amber-300 bg-amber-50 text-amber-950")}
    >
      <span className="font-semibold">{t("aiLabel")}: </span>
      <span className="font-mono">
        {d.alignment.map((a, i) => (
            <span key={i}>
              {i > 0 && "-"}
              <span className={cn(a.op !== "match" && "rounded bg-rose-200 px-0.5 font-bold text-rose-900")}>{a.op === "del" ? "_" : a.recognized}</span>
            </span>
          ))}
      </span>{" "}
      → {t("aiSummary", { matches, total, pct, verdict: d.suggestedCorrect ? t("aiVerdictCorrect") : t("aiVerdictIncorrect") })}
      {d.cached && <span className="ms-2 rounded bg-slate-200 px-1 text-[10px] uppercase text-slate-700">{t("aiCached")}</span>}
      {open && (
        <table className="mt-2 font-mono text-sm">
          <tbody>
            <tr>
              <th className="pe-2 text-start font-sans text-xs font-normal text-slate-500">{t("aiTarget")}</th>
              {d.alignment.map((a, i) => (
                <td key={i} className="px-1 text-center">{a.target ?? "·"}</td>
              ))}
            </tr>
            <tr>
              <th className="pe-2 text-start font-sans text-xs font-normal text-slate-500">{t("aiHeard")}</th>
              {d.alignment.map((a, i) => (
                <td key={i} className={cn("px-1 text-center", a.op !== "match" && "bg-rose-200 font-bold text-rose-900")}>{a.recognized ?? "·"}</td>
              ))}
            </tr>
          </tbody>
        </table>
      )}
    </button>
  );
}

/** FR-5.4: word-level alignment of the Whisper transcript; suggestion 2 / 1 / 0. */
function SentenceChip({ data, open, onToggle }: { data: z.infer<typeof SentenceScoreSchema>; open: boolean; onToggle: () => void }) {
  const t = useTranslations("screen");
  const tone = data.suggestedScore === 2 ? "border-green-300 bg-green-50 text-green-950" : data.suggestedScore === 1 ? "border-amber-300 bg-amber-50 text-amber-950" : "border-rose-300 bg-rose-50 text-rose-950";
  return (
    <button type="button" onClick={onToggle} data-testid="ai-chip" className={cn("max-w-xl rounded-lg border px-3 py-1.5 text-start text-xs", tone)}>
      <span className="font-semibold">{t("aiLabel")}: </span>
      <span>
        „
        {data.words
          .filter((w) => w.op !== "del")
          .map((w, i) => (
            <span key={i}>
              {i > 0 && " "}
              <span className={cn(w.op !== "match" && "rounded bg-rose-200 px-0.5 font-bold text-rose-900")}>{w.heard}</span>
            </span>
          ))}
        “
      </span>{" "}
      → {t("aiSentenceSummary", { errors: data.errors, score: data.suggestedScore })}
      {open && (
        <span className="mt-2 block">
          {data.words.map((w, i) => (
            <span key={i} className={cn("me-1 inline-block rounded px-1", w.op === "match" ? "bg-white/60" : "bg-rose-200 text-rose-900")}>
              {w.op === "match" ? w.target : w.op === "del" ? `−${w.target}` : w.op === "ins" ? `+${w.heard}` : `${w.target}→${w.heard}`}
            </span>
          ))}
        </span>
      )}
    </button>
  );
}
