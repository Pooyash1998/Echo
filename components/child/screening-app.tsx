"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Loader2, Play, Sparkles, X } from "lucide-react";
import type { Task } from "@/lib/content/schemas";
import { playOrSpeak, stopAudio } from "@/lib/audio/play";
import { ClipRecorder, extensionFor } from "@/lib/audio/recorder";
import { unlockAudio } from "@/lib/audio/unlock";
import { seededShuffle } from "@/lib/rng";
import { buildSteps, CompleteSchema, SessionSchema, StartSchema, stepKey, type Step } from "@/lib/screening-client";
import { cn } from "@/lib/utils";
import { AiResponseSchema, SentenceResponseSchema, type AiState } from "./ai-chip";
import { EchoBat } from "./echo-bat";
import { EchoRings } from "./echo-rings";
import { Scene } from "./scenes";
import { SpaceFriend } from "./space-friend";
import { TeacherBar } from "./teacher-bar";

type Props = {
  child: { id: string; firstName: string; consentScreening: boolean; consentAudio: boolean; isGuest: boolean };
  audioFiles: string[];
};

type Phase = "consent" | "loading" | "intro" | "item" | "celebrate" | "finishing";
type Save = { administered: boolean; teacherScore?: number | null; selectedOption?: string | null; aiSuggestion?: number | null; aiDetail?: unknown };

const GAME_BG: Record<Task, string> = {
  nwr: "from-indigo-950 via-indigo-900 to-violet-900",
  sr: "from-sky-200 via-sky-100 to-amber-50",
  comp: "from-emerald-100 via-lime-50 to-amber-50",
};

export function ScreeningApp({ child, audioFiles }: Props) {
  const t = useTranslations("screen");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const tasks: Task[] = useMemo(() => (child.isGuest ? ["nwr"] : ["nwr", "sr", "comp"]), [child.isGuest]);

  const [phase, setPhase] = useState<Phase>("consent");
  const [audioOn, setAudioOn] = useState(child.consentAudio);
  const [micDenied, setMicDenied] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [index, setIndex] = useState(0);
  // Full marks get sparkles and "Super!"; anything else a calm "on we go", never a "wrong" (user run-through, 2026-11-29).
  const [sparkle, setSparkle] = useState<"correct" | "neutral" | null>(null);
  const [pendingSaves, setPendingSaves] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [ai, setAi] = useState<AiState>({ kind: "idle" });
  const [speaking, setSpeaking] = useState(false);
  const playSeq = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<ClipRecorder | null>(null);
  const endedEarly = useRef(false);
  const pendingSavesRef = useRef(0);
  useEffect(() => {
    pendingSavesRef.current = pendingSaves;
  }, [pendingSaves]);

  const step = steps[index];
  const audioUrl = useCallback(
    (s: Step) => {
      const url = `/audio/stimuli/${s.task}/${s.item.id}.mp3`;
      return audioFiles.includes(url) ? url : null;
    },
    [audioFiles],
  );

  const play = useCallback(
    (s: Step | undefined) => {
      if (!s) return;
      // NWR nonwords are spoken slowly and evenly (~250 ms per syllable, PRD §8.1).
      const seq = ++playSeq.current;
      setSpeaking(true);
      // Safety stop: speech synthesis sometimes never fires onend, and rings must not spin forever.
      const fallback = setTimeout(() => seq === playSeq.current && setSpeaking(false), 6000);
      void playOrSpeak({ url: audioUrl(s), text: s.item.text, lang: "de", rate: s.task === "nwr" ? 0.6 : 0.85 }).finally(() => {
        clearTimeout(fallback);
        if (seq === playSeq.current) setSpeaking(false);
      });
    },
    [audioUrl],
  );

  useEffect(() => {
    recorderRef.current?.cancel();
    setAi({ kind: "idle" });
  }, [index, phase]);

  useEffect(
    () => () => {
      recorderRef.current?.cancel();
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
    },
    [],
  );

  // Autoplay the prompt whenever a new item appears (unlocked by the Start tap).
  useEffect(() => {
    if (phase === "item" && step) play(step);
    return () => stopAudio();
  }, [phase, step, play]);

  /** Idempotent PUT with retries; never blocks the child's flow. */
  const save = useCallback(
    async (task: Task, itemId: string, body: Save) => {
      if (!sessionId) return;
      setPendingSaves((n) => n + 1);
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const res = await fetch(`/api/sessions/${sessionId}/responses/${task}/${itemId}`, {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          });
          if (res.ok || res.status === 400 || res.status === 409) break;
        } catch {
          // network blip: retry with backoff
        }
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
      }
      setPendingSaves((n) => n - 1);
    },
    [sessionId],
  );

  /** Upload the clip for a suggestion. Any failure shows "KI nicht verfügbar" and never blocks. */
  const scoreClip = useCallback(
    async (blob: Blob, itemId: string, task: "nwr" | "sr" = "nwr") => {
      if (!sessionId || blob.size === 0) return setAi({ kind: "unavailable" });
      setAi({ kind: "scoring" });
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 10000);
      try {
        const form = new FormData();
        const ext = extensionFor(blob.type);
        form.append("audio", new File([blob], `clip.${ext}`, { type: blob.type }));
        form.append("itemId", itemId);
        form.append("sessionId", sessionId);
        if (task === "sr") {
          // FR-5.4: Whisper takes longer than phones, so the server timeout (8 s) is the limit.
          const res = await fetch("/api/score/sentence", { method: "POST", body: form, signal: ctrl.signal });
          const parsed = SentenceResponseSchema.parse(await res.json());
          setAi("unavailable" in parsed ? { kind: "unavailable" } : { kind: "sentence", data: parsed });
        } else {
          const res = await fetch("/api/score/nwr", { method: "POST", body: form, signal: ctrl.signal });
          const parsed = AiResponseSchema.parse(await res.json());
          setAi("unavailable" in parsed ? { kind: "unavailable" } : { kind: "score", data: parsed });
        }
      } catch {
        setAi({ kind: "unavailable" });
      } finally {
        clearTimeout(timer);
      }
    },
    [sessionId],
  );

  function record() {
    const rec = recorderRef.current;
    if (!rec || !step || step.task === "comp") return;
    const itemId = step.item.id;
    const task = step.task;
    stopAudio();
    try {
      rec.start((blob) => void scoreClip(blob, itemId, task));
      setAi({ kind: "recording" });
    } catch {
      setAi({ kind: "unavailable" });
    }
  }

  async function stopRecording() {
    const rec = recorderRef.current;
    if (!rec || !step) return;
    const blob = await rec.stop();
    void scoreClip(blob, step.item.id, step.task === "sr" ? "sr" : "nwr");
  }

  async function start() {
    unlockAudio();
    setPhase("loading");
    setError(null);
    if (audioOn) {
      try {
        // One stream for the whole session: iPad Safari may re-prompt on every getUserMedia.
        streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        recorderRef.current = new ClipRecorder(streamRef.current);
      } catch {
        setMicDenied(true);
        setAudioOn(false);
      }
    }
    try {
      const res = await fetch("/api/sessions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ childId: child.id, consentAudio: audioOn }) });
      if (!res.ok) throw new Error(String(res.status));
      const startData = StartSchema.parse(await res.json());
      const s = SessionSchema.parse(await (await fetch(`/api/sessions/${startData.sessionId}`, { cache: "no-store" })).json());
      const answered = new Set(s.responses.map((r) => `${r.task}:${r.itemId}`));
      const plan = buildSteps(startData.items, tasks, answered);
      // Practice steps only exist for games not yet started, so they always come first.
      const next = plan.findIndex((p) => p.practice || !answered.has(stepKey(p)));
      setSessionId(startData.sessionId);
      setSteps(plan);
      if (next === -1) {
        setIndex(plan.length - 1);
        setPhase("celebrate");
      } else {
        setIndex(next);
        const prev = plan[next - 1];
        // Game intro when the next item starts a game; a mid-game resume goes straight to the item.
        setPhase(plan[next].practice || !prev || prev.task !== plan[next].task ? "intro" : "item");
      }
    } catch {
      setError(t("consentScreeningMissing"));
      setPhase("consent");
    }
  }

  function advance() {
    const nextIndex = index + 1;
    if (nextIndex >= steps.length) {
      setPhase("celebrate");
      return;
    }
    setIndex(nextIndex);
    setPhase(steps[nextIndex].task !== steps[index].task ? "intro" : "item");
  }

  /** Record the teacher's (or child's, for comp) answer, show feedback, move on. */
  function answer(body: Save) {
    if (!step || sparkle) return;
    if (!step.practice) void save(step.task, step.item.id, body);
    stopAudio();
    const full = body.teacherScore === (step.task === "sr" ? 2 : 1);
    setSparkle(full ? "correct" : "neutral");
    setTimeout(() => {
      setSparkle(null);
      advance();
    }, 700);
  }

  function skip() {
    if (!step) return;
    if (!step.practice) void save(step.task, step.item.id, { administered: false });
    stopAudio();
    advance();
  }

  /** FR-4.7: remaining items of this game become "not administered". */
  function endGame() {
    if (!step) return;
    endedEarly.current = true;
    const task = step.task;
    const rest = steps.slice(index).filter((s) => s.task === task && !s.practice);
    rest.forEach((s) => void save(s.task, s.item.id, { administered: false }));
    const nextIndex = steps.findIndex((s, i) => i > index && s.task !== task);
    stopAudio();
    if (nextIndex === -1) {
      setIndex(steps.length - 1);
      setPhase("celebrate");
    } else {
      setIndex(nextIndex);
      setPhase("intro");
    }
  }

  async function finish() {
    if (!sessionId) return;
    setPhase("finishing");
    // Wait briefly for in-flight saves so the result includes the last item.
    for (let i = 0; i < 20 && pendingSavesRef.current > 0; i++) await new Promise((r) => setTimeout(r, 150));
    try {
      const res = await fetch(`/api/sessions/${sessionId}/complete`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ endedEarly: endedEarly.current }),
      });
      const done = CompleteSchema.parse(await res.json());
      router.push(done.resultId ? `/results/${done.resultId}` : child.isGuest ? "/dashboard" : `/children/${child.id}`);
    } catch {
      setError(t("finished"));
      setPhase("celebrate");
    }
  }
  const exit = () => {
    stopAudio();
    router.push(child.isGuest ? "/dashboard" : `/children/${child.id}`);
  };

  // ---------- consent checkpoint (teacher-facing, FR-4.1) ----------
  if (phase === "consent" || phase === "loading") {
    return (
      <div className="child-mode fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-slate-100 p-6">
        <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
          <div className="flex items-center gap-3">
            <EchoBat className="size-14" />
            <h1 className="text-2xl font-semibold">{t("consentTitle")}</h1>
          </div>
          <div className="mt-6 grid gap-4">
            <div className={cn("flex items-start gap-3 rounded-xl border p-4", child.consentScreening ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50")}>
              <input type="checkbox" checked={child.consentScreening} readOnly className="mt-1 size-5" aria-describedby="consent-screening" />
              <span id="consent-screening">{child.consentScreening ? t("consentScreening") : t("consentScreeningMissing")}</span>
            </div>
            <label className="flex items-start gap-3 rounded-xl border p-4">
              <input type="checkbox" checked={audioOn} onChange={(e) => setAudioOn(e.target.checked)} className="mt-1 size-5" disabled={!child.consentAudio} />
              <span>
                {t("consentAudio")}
                <span className="mt-1 block text-sm text-slate-500">{t("consentAudioHint")}</span>
              </span>
            </label>
            {micDenied && <p className="text-sm text-amber-800">{t("micDenied")}</p>}
            {error && <p className="text-sm text-red-700">{error}</p>}
          </div>
          <div className="mt-6 flex gap-3">
            <button onClick={exit} className="h-14 rounded-xl border px-5 font-medium hover:bg-slate-50">{t("exit")}</button>
            <button
              onClick={start}
              disabled={!child.consentScreening || phase === "loading"}
              className="h-14 flex-1 rounded-xl bg-indigo-600 text-lg font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {phase === "loading" ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="size-5 animate-spin" aria-hidden /> {tCommon("loading")}
                </span>
              ) : (
                t("start")
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const task = step?.task ?? "comp";
  const dark = task === "nwr";

  return (
    <div className={cn("child-mode fixed inset-0 z-50 flex flex-col bg-gradient-to-b", GAME_BG[task])}>
      <button onClick={exit} aria-label={t("exit")} className={cn("absolute end-3 top-3 z-10 rounded-full p-3 opacity-50 hover:opacity-100", dark ? "text-white" : "text-slate-800")}>
        <X className="size-6" />
      </button>

      {/* ---------- stage ---------- */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-6">
        {phase === "intro" && step && (
          <button
            onClick={() => {
              unlockAudio();
              setPhase("item");
            }}
            className="flex flex-col items-center gap-6"
            aria-label={t("start")}
          >
            <EchoBat className="size-56" animate />
            <span className="flex size-32 items-center justify-center rounded-full bg-white/90 shadow-xl transition active:scale-95">
              <Play className="size-14 translate-x-1 text-indigo-700" />
            </span>
          </button>
        )}

        {phase === "item" && step?.task === "nwr" && (
          <div className="flex items-center gap-10">
            <EchoBat className="hidden size-40 sm:block" mood="listening" animate />
            <button onClick={() => play(step)} className="relative" aria-label={t("replay")}>
              <EchoRings active={speaking} />
              <SpaceFriend key={step.item.id} seed={step.item.id} className="echo-pop size-72 drop-shadow-2xl" />
            </button>
          </div>
        )}

        {phase === "item" && step?.task === "sr" && (
          <button onClick={() => play(step)} className="relative flex flex-col items-center" aria-label={t("replay")}>
            <EchoRings active={speaking} color="rgba(99,102,241,0.45)" />
            <EchoBat className="size-72 drop-shadow-xl" mood={speaking ? "happy" : "listening"} animate />
          </button>
        )}

        {phase === "item" && step?.task === "comp" && (
          <div className="grid h-full max-h-[min(70vh,640px)] aspect-square grid-cols-2 gap-4">
            {seededShuffle([step.item.target, ...step.item.distractors], step.item.id).map((scene) => (
              <button
                key={scene}
                onClick={() => answer({ administered: true, teacherScore: scene === step.item.target ? 1 : 0, selectedOption: scene })}
                className="echo-pop min-h-24 min-w-24 rounded-3xl border-4 border-white bg-white/80 p-2 shadow-lg transition active:scale-95"
              >
                <Scene id={scene} />
              </button>
            ))}
          </div>
        )}

        {phase === "celebrate" && (
          <div className="flex flex-col items-center gap-6">
            <div className="relative">
              <EchoBat className="size-56" animate />
              <span className="echo-pop absolute -end-6 -top-4 text-7xl" style={{ animationDelay: "0.3s" }} aria-hidden>⭐</span>
            </div>
            <div className="flex gap-4 text-6xl" aria-hidden>
              {["🎉", "🌟", "🎈"].map((e, i) => (
                <span key={e} className="echo-pop" style={{ animationDelay: `${0.5 + i * 0.2}s` }}>{e}</span>
              ))}
            </div>
          </div>
        )}

        {phase === "finishing" && <EchoBat className="size-40" animate />}

        {sparkle === "correct" && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-white/10" aria-live="polite" data-testid="feedback-correct">
            <Sparkles className="size-40 animate-ping text-yellow-300" />
            <span className="mt-4 text-6xl font-black text-yellow-300 drop-shadow-[0_2px_0_rgba(0,0,0,0.3)]">{t("praiseCorrect")}</span>
          </div>
        )}
        {sparkle === "neutral" && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-white/10" aria-live="polite" data-testid="feedback-neutral">
            <span className="text-5xl font-bold text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.3)]">{t("praiseNeutral")}</span>
          </div>
        )}
      </div>

      {/* ---------- teacher bar ---------- */}
      <TeacherBar
        phase={phase}
        step={step}
        pendingSaves={pendingSaves}
        audioOn={audioOn}
        onReplay={() => play(step)}
        onScore={(score) =>
          answer({
            administered: true,
            teacherScore: score,
            ...(ai.kind === "score"
              ? { aiSuggestion: ai.data.suggestedCorrect ? 1 : 0, aiDetail: { recognized: ai.data.recognized, alignment: ai.data.alignment, ppc: ai.data.ppc, cached: ai.data.cached ?? false } }
              : {}),
            // Only the counts are kept for sentences: no transcript in the database.
            ...(ai.kind === "sentence" ? { aiSuggestion: ai.data.suggestedScore, aiDetail: { errors: ai.data.errors, suggestedScore: ai.data.suggestedScore } } : {}),
          })
        }
        ai={ai}
        canRecord={Boolean(recorderRef.current)}
        onRecord={record}
        onStopRecording={stopRecording}
        onSkip={skip}
        onEndGame={endGame}
        onFinish={finish}
        error={error}
      />
    </div>
  );
}
