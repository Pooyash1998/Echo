"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronDown, ChevronUp, Circle, CloudUpload, Flag, RotateCcw, SkipForward, Square, X } from "lucide-react";
import type { Step } from "@/lib/screening-client";
import { cn } from "@/lib/utils";
import { AiChip, type AiState } from "./ai-chip";

type Props = {
  phase: string;
  step: Step | undefined;
  pendingSaves: number;
  audioOn: boolean;
  error: string | null;
  onReplay: () => void;
  onScore: (score: number) => void;
  onSkip: () => void;
  onEndGame: () => void;
  onFinish: () => void;
  ai: AiState;
  canRecord: boolean;
  onRecord: () => void;
  onStopRecording: () => void;
};

const base = "inline-flex h-12 min-w-12 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition active:scale-95 disabled:opacity-40";

/** Visually quiet bottom bar; the teacher's tap is the score (CLAUDE.md rule 4). */
export function TeacherBar({ phase, step, pendingSaves, audioOn, error, onReplay, onScore, onSkip, onEndGame, onFinish, ai, canRecord, onRecord, onStopRecording }: Props) {
  const t = useTranslations("screen");
  const [collapsed, setCollapsed] = useState(false);
  const active = phase === "item" && step;
  const label = step ? (step.practice ? t("practice") : t("item", { n: step.n, total: step.total })) : "";

  return (
    <div className="border-t border-slate-200 bg-white/95 text-slate-900 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur">
      <div className="flex items-center gap-3 px-4 py-1.5 text-xs text-slate-500">
        {step && <span className="font-medium text-slate-700">{t(`game.${step.task}`)}</span>}
        <span>{label}</span>
        {step && step.task !== "comp" && <span className="font-mono text-slate-700">„{step.item.text}“</span>}
        {pendingSaves > 0 && <CloudUpload className="size-4 animate-pulse text-slate-400" aria-label="saving" />}
        <button onClick={() => setCollapsed((c) => !c)} className="ms-auto flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-100">
          {collapsed ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
          {collapsed ? t("expand") : t("collapse")}
        </button>
      </div>
      {!collapsed && (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-3">
          {phase === "celebrate" ? (
            <button onClick={onFinish} className={cn(base, "ms-auto bg-indigo-600 px-8 text-base text-white hover:bg-indigo-700")}>
              <Flag className="size-5" /> {t("finish")}
            </button>
          ) : active ? (
            <>
              <button onClick={onReplay} className={cn(base, "border bg-white hover:bg-slate-50")}>
                <RotateCcw className="size-4" /> {t("replay")}
              </button>
              {step.task === "nwr" && audioOn && canRecord && (
                ai.kind === "recording" ? (
                  <button onClick={onStopRecording} className={cn(base, "bg-rose-600 text-white hover:bg-rose-700")}>
                    <Square className="size-4 fill-current" /> {t("stop")}
                  </button>
                ) : (
                  <button onClick={onRecord} disabled={ai.kind === "scoring"} className={cn(base, "border border-rose-300 bg-white text-rose-700 hover:bg-rose-50")}>
                    <Circle className="size-4 fill-current" /> {t("record")}
                  </button>
                )
              )}
              {step.task === "nwr" && <AiChip key={step.item.id} state={ai} audioOn={audioOn && canRecord} />}
              {step.task === "sr" && !audioOn && <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600">{t("aiUnavailable")}</span>}
              <div className="ms-auto flex flex-wrap gap-2">
                {step.task === "nwr" && (
                  <>
                    <button onClick={() => onScore(1)} className={cn(base, "bg-green-600 text-white hover:bg-green-700")}>
                      <Check className="size-5" /> {t("correct")}
                    </button>
                    <button onClick={() => onScore(0)} className={cn(base, "bg-rose-600 text-white hover:bg-rose-700")}>
                      <X className="size-5" /> {t("incorrect")}
                    </button>
                  </>
                )}
                {step.task === "sr" && (
                  <>
                    <button onClick={() => onScore(2)} className={cn(base, "bg-green-600 text-white hover:bg-green-700")}>{t("srExact")}</button>
                    <button onClick={() => onScore(1)} className={cn(base, "bg-amber-500 text-white hover:bg-amber-600")}>{t("srSmall")}</button>
                    <button onClick={() => onScore(0)} className={cn(base, "bg-rose-600 text-white hover:bg-rose-700")}>{t("srBig")}</button>
                  </>
                )}
                {step.task !== "comp" && (
                  <button onClick={onSkip} className={cn(base, "border bg-white hover:bg-slate-50")}>
                    <SkipForward className="size-4" /> {t("skip")}
                  </button>
                )}
                {!step.practice && (
                  <button onClick={onEndGame} className={cn(base, "border border-slate-300 bg-white text-slate-600 hover:bg-slate-50")}>
                    {t("endGame")}
                  </button>
                )}
              </div>
            </>
          ) : (
            <span className="h-12" />
          )}
          {error && <span className="w-full text-sm text-red-700">{error}</span>}
        </div>
      )}
    </div>
  );
}
