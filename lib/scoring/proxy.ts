import { z } from "zod";
import { NwrScoreSchema } from "@/lib/content/schemas";
import { cachedNwr } from "./cached";
import { cachedScoringForced } from "./mode";

const TIMEOUT_MS = 8000;

export const SentenceScoreSchema = z.object({
  transcript: z.string(),
  targetWords: z.array(z.string()),
  words: z.array(z.object({ op: z.enum(["match", "sub", "del", "ins"]), target: z.string().optional(), heard: z.string().optional() })),
  errors: z.number(),
  suggestedScore: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  latencyMs: z.number(),
});

async function forward(path: string, audio: File, target: string): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const form = new FormData();
    form.append("audio", audio, audio.name || "clip.webm");
    form.append("target", target);
    const res = await fetch(`${process.env.SCORING_URL ?? "http://localhost:8000"}${path}`, { method: "POST", body: form, signal: ctrl.signal });
    if (!res.ok) throw new Error(`scoring ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * FR-5.2/5.6: live scoring with an 8 s timeout; on any failure (or forced cached mode) seeded
 * children get the cached suggestion and guests get { unavailable: true }. Never throws.
 */
export async function scoreNwr(audio: File, itemId: string, phones: string[], isGuest: boolean) {
  const fallback = () => (isGuest ? { unavailable: true as const } : (cachedNwr(itemId) ?? { unavailable: true as const }));
  if (cachedScoringForced()) return fallback();
  try {
    return NwrScoreSchema.parse(await forward("/nwr", audio, phones.join(" ")));
  } catch (e) {
    // IDs only in logs (NFR-6).
    console.warn(`[score/nwr] item=${itemId} fallback: ${e instanceof Error ? e.name : "error"}`);
    return fallback();
  }
}

export async function scoreSentence(audio: File, itemId: string, text: string) {
  if (cachedScoringForced()) return { unavailable: true as const };
  try {
    return SentenceScoreSchema.parse(await forward("/sentence", audio, text));
  } catch (e) {
    console.warn(`[score/sentence] item=${itemId} fallback: ${e instanceof Error ? e.name : "error"}`);
    return { unavailable: true as const };
  }
}
