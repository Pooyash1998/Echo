// Runtime toggle for /demo (FR-14.1). Process memory is enough: the demo runs one server,
// and a restart falls back to the env default.
const g = globalThis as unknown as { echoCachedScoring?: boolean };

export function cachedScoringForced(): boolean {
  return g.echoCachedScoring ?? process.env.DEMO_CACHED_SCORING === "true";
}

export function setCachedScoring(on: boolean) {
  g.echoCachedScoring = on;
}
