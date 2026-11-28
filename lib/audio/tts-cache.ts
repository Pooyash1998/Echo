import { z } from "zod";

/** content/tts-cache.json: written by scripts/tts.ts, read by preflight and the /demo audio check. */
export const TtsClipSchema = z.object({
  hash: z.string(),
  text: z.string(),
  provider: z.string(),
  model: z.string(),
  voice: z.string(),
  chars: z.number(),
  generatedAt: z.string(),
});
export type TtsClip = z.infer<typeof TtsClipSchema>;

export const TtsCacheSchema = z.object({
  version: z.literal(1),
  clips: z.record(z.string(), TtsClipSchema),
  nwr: z.record(
    z.string(),
    z.object({
      phones: z.string(),
      hashes: z.array(z.string()),
      kept: z.boolean(),
      attempts: z.array(z.object({ text: z.string(), ppc: z.number(), suggestedCorrect: z.boolean(), recognized: z.string() })),
    }),
  ),
});
export type TtsCache = z.infer<typeof TtsCacheSchema>;
