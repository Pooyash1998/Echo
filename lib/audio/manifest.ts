import fs from "node:fs";
import path from "node:path";

/** mtime of the current production build, or null in dev (where public/ is served live). */
function buildTime(): number | null {
  if (process.env.NODE_ENV !== "production") return null;
  try {
    return fs.statSync(path.join(process.cwd(), process.env.NEXT_DIST_DIR ?? ".next", "BUILD_ID")).mtimeMs;
  } catch {
    return null;
  }
}

/**
 * Which pre-generated audio files exist, so the client never requests a 404 (no console errors).
 * `next start` only serves public/ files that existed at build time, so in production files added
 * after the build are left out (browser speech takes over until the next build).
 */
export function audioManifest(subdir: string): string[] {
  const root = path.join(process.cwd(), "public", "audio", subdir);
  const built = buildTime();
  const out: string[] = [];
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".mp3") && (built === null || fs.statSync(p).mtimeMs <= built)) out.push("/" + path.relative(path.join(process.cwd(), "public"), p).split(path.sep).join("/"));
    }
  };
  walk(root);
  return out;
}
