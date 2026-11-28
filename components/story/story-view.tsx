"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, CircleDashed, FlaskConical, Info, Loader2, RotateCcw, Wand2 } from "lucide-react";
import { z } from "zod";
import { StoryAnalysisSchema, type StoryAnalysis } from "@/lib/story/schema";
import { cn } from "@/lib/utils";

const Response = z.union([StoryAnalysisSchema, z.object({ unavailable: z.literal(true) })]);

/** Transcript with issue spans highlighted inline; no diagnostic wording, only neutral hints. */
function Annotated({ u, transcript }: { u: StoryAnalysis["utterances"][number]; transcript: string }) {
  const t = useTranslations("story");
  const issues = [...u.issues].sort((a, b) => a.start - b.start);
  const parts: React.ReactNode[] = [];
  let pos = u.start;
  issues.forEach((iss, i) => {
    if (iss.start > pos) parts.push(transcript.slice(pos, iss.start));
    parts.push(
      <mark key={i} title={`${t(`issue.${iss.type}.title`)}: ${iss.detail}`} className={cn("rounded px-0.5", iss.type === "verb_final" ? "bg-violet-200 text-violet-950" : "bg-amber-200 text-amber-950")}>
        {transcript.slice(Math.max(iss.start, pos), iss.end)}
      </mark>,
    );
    pos = Math.max(pos, iss.end);
  });
  if (pos < u.end) parts.push(transcript.slice(pos, u.end));
  return <>{parts}</>;
}

export function StoryView({ initial, source, placeholder, audioUrl }: { initial: StoryAnalysis | null; source: string | null; placeholder: string; audioUrl: string | null }) {
  const t = useTranslations("story");
  const [analysis, setAnalysis] = useState<StoryAnalysis | null>(initial);
  const [text, setText] = useState(initial?.transcript ?? placeholder);
  const [state, setState] = useState<"idle" | "busy" | "unavailable">("idle");

  async function analyse() {
    setState("busy");
    try {
      const res = Response.parse(await (await fetch("/api/story/analyze", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ transcript: text }) })).json());
      if ("unavailable" in res) return setState("unavailable");
      setAnalysis(res);
      setState("idle");
    } catch {
      setState("unavailable");
    }
  }

  const m = analysis?.metrics;
  return (
    <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
      <section className="grid content-start gap-4 rounded-2xl border bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{t("sample")}</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{t("sampleLabel")}</span>
          {source === "placeholder" && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">{t("placeholder")}</span>}
        </div>
        {audioUrl ? <audio controls src={audioUrl} className="w-full" /> : <p className="text-sm text-slate-600">{t("noAudio")}</p>}
        {analysis && (
          <ol className="grid gap-2" data-testid="story-utterances">
            {analysis.utterances.map((u, i) => (
              <li key={i} className="grid grid-cols-[2rem_1fr_auto] items-baseline gap-2 border-b pb-2 last:border-0">
                <span className="text-xs text-slate-400">{i + 1}</span>
                <span className="text-base leading-relaxed">
                  <Annotated u={u} transcript={analysis.transcript} />
                </span>
                <span className="flex flex-wrap justify-end gap-1 text-[11px] text-slate-500">
                  <span className="tabular-nums">{t("wordsN", { n: u.words })}</span>
                  {u.clauses.map((c, j) => (
                    <span key={j} className={cn("rounded px-1", c.startsWith("sub:") || c === "relative" ? "bg-sky-100 text-sky-900" : "bg-slate-100")}>
                      {c.startsWith("sub:") ? t("clause.sub", { conj: c.slice(4) }) : t(`clause.${c}`)}
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="inline-flex items-center gap-1"><mark className="rounded bg-violet-200 px-1">…</mark> {t("issue.verb_final.title")}</span>
          <span className="inline-flex items-center gap-1"><mark className="rounded bg-amber-200 px-1">…</mark> {t("issue.agreement.title")}</span>
        </div>
        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-medium">{t("edit")}</summary>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="mt-2 w-full rounded-lg border p-2 text-sm" lang="de" />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button onClick={analyse} disabled={state === "busy"} className="inline-flex h-11 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white disabled:opacity-50">
              {state === "busy" ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />} {t("analyse")}
            </button>
            <button onClick={() => { setText(placeholder); setAnalysis(initial); setState("idle"); }} className="inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-sm">
              <RotateCcw className="size-4" /> {t("reset")}
            </button>
            {state === "unavailable" && <span className="text-sm text-slate-600">{t("unavailable")}</span>}
          </div>
        </details>
      </section>

      <div className="grid content-start gap-5">
        {m && (
          <section className="grid grid-cols-2 gap-3" data-testid="story-metrics">
            {[
              [t("metric.mlu"), m.mlu.toFixed(2)],
              [t("metric.utterances"), m.utterances],
              [t("metric.words"), m.words],
              [t("metric.subordinate"), m.subordinateClauses],
              [t("metric.verbFinal"), m.verbFinalIssues],
              [t("metric.agreement"), m.agreementIssues],
            ].map(([label, v]) => (
              <div key={String(label)} className="rounded-xl border bg-white p-3">
                <div className="text-xs text-slate-600">{label}</div>
                <div className="text-2xl font-semibold tabular-nums">{v}</div>
              </div>
            ))}
          </section>
        )}
        {analysis && (
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-2 font-semibold">{t("grammarTitle")}</h2>
            <ul className="grid gap-2">
              {analysis.storyGrammar.map((g, i) => (
                <li key={g.panel} className="flex items-start gap-2 text-sm">
                  {g.mentioned ? <CheckCircle2 className="mt-0.5 size-4 text-green-700" aria-hidden /> : <CircleDashed className="mt-0.5 size-4 text-slate-400" aria-hidden />}
                  <span>
                    <strong>{i + 1}. {t(`element.${g.element}`)}</strong> {g.mentioned ? `· ${g.evidence.join(", ")}` : `· ${t("notMentioned")}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="grid gap-2 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-950">
          <p className="flex items-center gap-2 font-semibold"><FlaskConical className="size-4" aria-hidden /> {t("experimentalTitle")}</p>
          <p>{t("experimentalText")}</p>
          <p className="flex items-start gap-2 text-xs"><Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {t("issue.verb_final.hint")} {t("issue.agreement.hint")}</p>
          {analysis && <p className="text-xs text-violet-800">{t("model", { model: analysis.model })}</p>}
        </section>
      </div>
    </div>
  );
}
