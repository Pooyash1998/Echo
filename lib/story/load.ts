import fs from "node:fs";
import path from "node:path";
import storyJson from "@/content/story.json";
import { PrecomputedSchema, StoryConfigSchema } from "./schema";

export const storyConfig = StoryConfigSchema.parse(storyJson);
export const storyEnabled = () => process.env.STORY_ENABLED === "true";

/** The precomputed sample analysis, so the page works without the scoring service. */
export function loadPrecomputed() {
  const file = path.join(process.cwd(), "content", "story", "sample-analysis.json");
  if (!fs.existsSync(file)) return null;
  const parsed = PrecomputedSchema.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
  return parsed.success ? parsed.data : null;
}
