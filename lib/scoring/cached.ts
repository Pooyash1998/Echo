import { cachedScores } from "@/lib/content/load";
import type { NwrScore } from "@/lib/content/schemas";

/** FR-5.6: canned suggestion for a seeded child; guests get none (they stay live-only). */
export function cachedNwr(itemId: string): (NwrScore & { cached: true }) | null {
  const hit = cachedScores.nwr[itemId];
  return hit ? { ...hit, cached: true } : null;
}
