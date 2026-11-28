import { z } from "zod";

export const StoryConfigSchema = z.object({
  id: z.string(),
  experimental: z.literal(true),
  panels: z.array(z.object({ id: z.string(), element: z.enum(["setting", "initiating_event", "attempt", "outcome"]), keywordGroups: z.array(z.array(z.string()).min(1)).min(1) })).length(4),
  sample: z.object({ audio: z.string(), placeholderTranscript: z.string().min(1) }),
});
export type StoryConfig = z.infer<typeof StoryConfigSchema>;

const IssueSchema = z.object({ type: z.enum(["verb_final", "agreement"]), start: z.number(), end: z.number(), detail: z.string() });
export const StoryAnalysisSchema = z.object({
  transcript: z.string(),
  utterances: z.array(z.object({ text: z.string(), start: z.number(), end: z.number(), words: z.number(), clauses: z.array(z.string()), issues: z.array(IssueSchema) })),
  metrics: z.object({ utterances: z.number(), words: z.number(), mlu: z.number(), subordinateClauses: z.number(), verbFinalIssues: z.number(), agreementIssues: z.number() }),
  storyGrammar: z.array(z.object({ panel: z.string(), element: z.string(), mentioned: z.boolean(), evidence: z.array(z.string()) })),
  model: z.string(),
  experimental: z.literal(true),
  latencyMs: z.number().optional(),
});
export type StoryAnalysis = z.infer<typeof StoryAnalysisSchema>;
/** Written by scripts/story-precompute.ts; `source` says whether the transcript came from audio. */
export const PrecomputedSchema = z.object({ source: z.enum(["placeholder", "whisper"]), createdAt: z.string(), analysis: StoryAnalysisSchema });
