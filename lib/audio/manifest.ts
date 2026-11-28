import fs from "node:fs";
import path from "node:path";

/** Which pre-generated audio files exist, so the client never requests a 404 (no console errors). */
export function audioManifest(subdir: string): string[] {
  const root = path.join(process.cwd(), "public", "audio", subdir);
  const out: string[] = [];
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".mp3")) out.push("/" + path.relative(path.join(process.cwd(), "public"), p).split(path.sep).join("/"));
    }
  };
  walk(root);
  return out;
}
