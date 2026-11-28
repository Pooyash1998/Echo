/**
 * M15: precompute the sample retell analysis so /story never depends on a live service.
 * If public/audio/story/sample.mp3 exists (a team member's recording), it is transcribed with
 * faster-whisper first; otherwise the placeholder transcript from content/story.json is used.
 *
 *   pnpm story:precompute      (scoring service must be running)
 */
import fs from "node:fs";
import path from "node:path";
import storyJson from "../content/story.json";
import { StoryAnalysisSchema, StoryConfigSchema } from "../lib/story/schema";

const SCORING = process.env.SCORING_URL ?? "http://localhost:8000";
const story = StoryConfigSchema.parse(storyJson);

async function main() {
  const audio = path.join(process.cwd(), "public", story.sample.audio);
  let transcript = story.sample.placeholderTranscript;
  let source: "placeholder" | "whisper" = "placeholder";
  if (fs.existsSync(audio)) {
    const form = new FormData();
    form.append("audio", new Blob([new Uint8Array(fs.readFileSync(audio))], { type: "audio/mpeg" }), "sample.mp3");
    const res = await fetch(`${SCORING}/story/transcribe`, { method: "POST", body: form });
    if (!res.ok) throw new Error(`transcribe ${res.status}`);
    transcript = ((await res.json()) as { transcript: string }).transcript;
    source = "whisper";
  }
  const res = await fetch(`${SCORING}/story/analyze`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ transcript, panels: story.panels }) });
  if (!res.ok) throw new Error(`analyze ${res.status}: ${await res.text()}`);
  const analysis = StoryAnalysisSchema.parse(await res.json());
  const out = path.join(process.cwd(), "content", "story", "sample-analysis.json");
  fs.writeFileSync(out, JSON.stringify({ source, createdAt: new Date().toISOString(), analysis }, null, 2) + "\n");
  console.log(`wrote ${path.relative(process.cwd(), out)} (${source}, ${analysis.metrics.utterances} utterances, MLU ${analysis.metrics.mlu})`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
