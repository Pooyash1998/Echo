/**
 * Demo preflight: one green/yellow/red checklist before the pitch.
 *
 *   pnpm preflight
 *
 * Exit code 1 if any check is red. Yellow means the demo still works through a fallback
 * (browser speech, cached scoring, unverified translation flag).
 */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import de from "../messages/de.json";
import en from "../messages/en.json";
import tr from "../messages/tr.json";
import ar from "../messages/ar.json";
import uk from "../messages/uk.json";
import { allAudioJobs, nwrStimulusPaths } from "../lib/audio-scripts";
import { TtsCacheSchema, type TtsCache } from "../lib/audio/tts-cache";
import { seed, indicatorSet } from "../lib/content/load";
import { loadMessages } from "../lib/messages";

type Level = "ok" | "warn" | "fail";
const rows: Array<{ level: Level; title: string; detail: string }> = [];
const add = (level: Level, title: string, detail = "") => rows.push({ level, title, detail });
const SCORING = process.env.SCORING_URL ?? "http://localhost:8000";
const APP = process.env.PREFLIGHT_APP_URL ?? "http://localhost:3000";
const AUDIO = path.join(process.cwd(), "public", "audio");

async function timed<T>(fn: () => Promise<T>): Promise<{ ms: number; value: T }> {
  const t0 = performance.now();
  const value = await fn();
  return { ms: Math.round(performance.now() - t0), value };
}

async function fetchJson(url: string, init?: RequestInit, timeoutMs = 10000): Promise<{ status: number; json: unknown }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    const text = await res.text();
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    return { status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

/** 1 s of a 220 Hz tone as 16 kHz mono WAV: only used to time the pipeline, not to judge accuracy. */
function toneWav(): Buffer {
  const rate = 16000;
  const n = rate;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(6000 * Math.sin((2 * Math.PI * 220 * i) / rate)), 44 + i * 2);
  return buf;
}

async function checkScoring() {
  try {
    const { ms, value } = await timed(() => fetchJson(`${SCORING}/health`, undefined, 3000));
    const h = value.json as { ok?: boolean; allosaurus?: boolean; whisperModel?: string | null; nwrVariant?: string };
    if (!h?.ok) return add("fail", "Scoring service", `${SCORING}/health not ok`);
    add(h.allosaurus ? "ok" : "fail", "Scoring /health", `${ms} ms · allosaurus=${h.allosaurus} · whisper=${h.whisperModel ?? "not loaded"}`);
    if (!h.whisperModel) add("warn", "Whisper not loaded", "SR suggestions will show 'KI nicht verfügbar'");
    // D (wav2vec2) is the benchmarked default; A means it fell back (model not cached or failed to load).
    if (h.nwrVariant) add(h.nwrVariant === "D" ? "ok" : "warn", "NWR recogniser", h.nwrVariant === "D" ? "D · wav2vec2 phonemes" : `${h.nwrVariant} (expected D: check the scoring log for "wav2vec2 failed to load")`);
  } catch {
    return add("fail", "Scoring service", `unreachable at ${SCORING} — start: cd services/scoring && .venv/bin/uvicorn main:app --port 8000`);
  }
  const real = path.join(AUDIO, "stimuli/nwr/nwr1.mp3");
  const clip = fs.existsSync(real) ? { data: fs.readFileSync(real), name: "nwr1.mp3", type: "audio/mpeg" } : { data: toneWav(), name: "tone.wav", type: "audio/wav" };
  for (const [ep, target, budget] of [
    ["nwr", "t i k u", 3000],
    ["sentence", "Der Junge spielt im Garten.", 5000],
  ] as const) {
    const times: number[] = [];
    let last = 0;
    for (let i = 0; i < 3; i++) {
      const form = new FormData();
      form.append("audio", new Blob([new Uint8Array(clip.data)], { type: clip.type }), clip.name);
      form.append("target", target);
      try {
        const { ms, value } = await timed(() => fetchJson(`${SCORING}/${ep}`, { method: "POST", body: form }, 15000));
        last = value.status;
        if (value.status === 200) times.push(ms);
      } catch {
        last = -1;
      }
    }
    if (times.length === 0) {
      add(ep === "nwr" ? "fail" : "warn", `/${ep} latency`, `no successful request (last status ${last})`);
      continue;
    }
    const worst = Math.max(...times);
    add(worst <= budget ? "ok" : "warn", `/${ep} latency`, `worst of ${times.length}: ${worst} ms (budget ${budget} ms, clip: ${clip.name})`);
  }
}

async function checkDb() {
  const db = new PrismaClient();
  try {
    const children = await db.child.findMany({ where: { isGuest: false }, include: { results: { orderBy: { createdAt: "desc" }, take: 1 } } });
    add(children.length === 26 ? "ok" : "fail", "Seeded children", `${children.length}/26 (reset: /demo or pnpm db:seed)`);
    const guest = await db.child.count({ where: { isGuest: true } });
    add(guest === 1 ? "ok" : "fail", "Jury try-out guest", `${guest} guest profile(s)`);
    const mismatches: string[] = [];
    for (const k of seed.keyChildren) {
      const c = children.find((x) => x.firstName === k.firstName);
      const route = c?.results[0]?.route ?? "none";
      const expected = typeof k.expectedRoute === "string" ? k.expectedRoute : k.expectedRoute.before;
      if (route !== expected) mismatches.push(`${k.firstName}: ${route} (expected ${expected})`);
    }
    add(mismatches.length ? "fail" : "ok", "Key children routes", mismatches.length ? `${mismatches.join("; ")} → reset on /demo` : "Emir recheck (pending), Ayla more_german, Lena refer, Noah on_track, Mia recheck");
    const emir = children.find((x) => x.firstName === "Emir");
    const openCheck = emir ? await db.parentCheck.findFirst({ where: { childId: emir.id, completedAt: null, expiresAt: { gt: new Date() } } }) : null;
    add(openCheck ? "ok" : "fail", "Emir's parent-check QR", openCheck ? "open token ready" : "no open token → /demo → reopen parent check");
    const activeUpload = await db.indicatorSetVersion.findFirst({ where: { active: true } });
    add(activeUpload ? "warn" : "ok", "Indicator set", activeUpload ? `uploaded ${activeUpload.version} is active (restore ${indicatorSet.version} on /settings)` : `${indicatorSet.version} (built in)`);
  } catch (e) {
    add("fail", "Database", e instanceof Error ? e.message.split("\n")[0] : String(e));
  } finally {
    await db.$disconnect();
  }
}

async function checkUrls() {
  const base = (process.env.PUBLIC_BASE_URL ?? "").replace(/\/$/, "");
  try {
    const r = await fetchJson(`${APP}/login`, undefined, 5000);
    add(r.status === 200 ? "ok" : "fail", "Web app", `${APP}/login → ${r.status}`);
  } catch {
    add("fail", "Web app", `${APP} unreachable — start: pnpm build && pnpm start (or pnpm dev)`);
  }
  if (!base.startsWith("https://")) {
    add("fail", "PUBLIC_BASE_URL", `${base || "(unset)"} — phones and the iPad mic need the https tunnel (cloudflared tunnel --url http://localhost:3000)`);
    return;
  }
  const tunnel = /trycloudflare\.com$/.test(new URL(base).hostname);
  try {
    const r = await fetchJson(`${base}/login`, undefined, 8000);
    add(r.status === 200 ? "ok" : "fail", "PUBLIC_BASE_URL", `${base} → ${r.status}${tunnel ? "" : " (not a trycloudflare.com host)"}`);
  } catch {
    add("fail", "PUBLIC_BASE_URL", `${base} unreachable — tunnel down? Restart cloudflared and update .env.local, then restart Next`);
  }
}

const VERBOSE = process.argv.includes("--verbose");

/** Cheap sanity check: an MP3 starts with an ID3 tag or an MPEG frame sync. */
function looksLikeMp3(file: string): boolean {
  try {
    const fd = fs.openSync(file, "r");
    const b = Buffer.alloc(3);
    fs.readSync(fd, b, 0, 3, 0);
    fs.closeSync(fd);
    return b.toString("latin1") === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);
  } catch {
    return false;
  }
}

function loadTtsCache(): TtsCache {
  try {
    return TtsCacheSchema.parse(JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "tts-cache.json"), "utf8")));
  } catch {
    return { version: 1, clips: {}, nwr: {} };
  }
}

function checkAudioFiles() {
  const all: string[] = [];
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".mp3")) all.push(p);
    }
  };
  walk(AUDIO);
  const corrupt = all.filter((f) => !looksLikeMp3(f)).map((f) => path.relative(AUDIO, f));
  if (corrupt.length) add("warn", "Unreadable audio files", `${corrupt.length}: ${corrupt.slice(0, 5).join(", ")} (browser speech takes over; replace them)`);
  // Compare against the newest production build on disk (.next by default).
  const ids = [process.env.NEXT_DIST_DIR, ".next", ".next-build"]
    .filter((d): d is string => Boolean(d))
    .map((d) => path.join(process.cwd(), d, "BUILD_ID"))
    .filter((f) => fs.existsSync(f));
  if (ids.length) {
    const built = Math.max(...ids.map((f) => fs.statSync(f).mtimeMs));
    const newer = all.filter((f) => fs.statSync(f).mtimeMs > built).map((f) => path.relative(AUDIO, f));
    add(newer.length ? "fail" : "ok", "Audio vs. production build", newer.length ? `${newer.length} file(s) added after the build are NOT served by next start (e.g. ${newer[0]}) → run pnpm build, restart` : "all audio files are part of the build");
  }
}

function checkAudio() {
  const cache = loadTtsCache();
  const missingNwr = nwrStimulusPaths().filter((p) => !fs.existsSync(path.join(AUDIO, `${p}.mp3`)));
  const ttsNwr = nwrStimulusPaths().filter((p) => !missingNwr.includes(p) && cache.clips[p]).length;
  const nwrSource = `${9 - missingNwr.length - ttsNwr} recorded, ${ttsNwr} TTS validated by /nwr`;
  add(missingNwr.length ? "warn" : "ok", "NWR stimulus recordings", missingNwr.length ? `missing ${missingNwr.length}/9: ${missingNwr.map((p) => p.split("/").pop()).join(" ")} (browser speech fallback) · ${nwrSource}` : `9/9 present · ${nwrSource}`);
  const jobs = allAudioJobs({ de, en, tr, ar, uk } as unknown as Record<string, Record<string, unknown>>);
  const byKind = new Map<string, { total: number; missing: string[] }>();
  for (const j of jobs) {
    const key = j.kind === "stimulus" ? "stimulus (sr/comp)" : `${j.kind} ${j.locale}`;
    const e = byKind.get(key) ?? { total: 0, missing: [] };
    e.total += 1;
    if (!fs.existsSync(path.join(AUDIO, `${j.rel}.mp3`))) e.missing.push(j.rel);
    byKind.set(key, e);
  }
  const missingTotal = [...byKind.values()].reduce((a, e) => a + e.missing.length, 0);
  add(missingTotal ? "warn" : "ok", "TTS audio files", missingTotal ? `${jobs.length - missingTotal}/${jobs.length} present — run pnpm content:tts (browser speech fallback until then)` : `${jobs.length}/${jobs.length}`);
  for (const [k, e] of byKind) if (e.missing.length && e.missing.length < e.total) add("warn", `  audio ${k}`, `missing ${e.missing.length}/${e.total}, e.g. ${e.missing[0]}`);
  if (VERBOSE) for (const e of byKind.values()) for (const m of e.missing) add("warn", "  missing", `public/audio/${m}.mp3`);
  // A clip whose source text changed since it was generated still plays the old wording.
  const stale = jobs.filter((j) => cache.clips[j.rel] && cache.clips[j.rel].text !== j.text && fs.existsSync(path.join(AUDIO, `${j.rel}.mp3`))).map((j) => j.rel);
  if (stale.length) add("warn", "TTS clips out of date", `${stale.length} clip(s) no longer match their text, e.g. ${stale[0]} → pnpm content:tts`);
  checkAudioFiles();
}

function checkTranslations() {
  for (const l of ["tr", "ar", "uk"] as const) {
    const { status } = loadMessages(l);
    const pf = (k: string) => /^(parent|letter|coaching)\./.test(k);
    const missing = status.untranslated.filter(pf).length;
    const unverified = status.unverified.filter(pf).length;
    add(missing ? "fail" : unverified ? "warn" : "ok", `Translations ${l}`, missing ? `${missing} missing` : unverified ? `${unverified} strings unverified (badge shows in DEMO_MODE)` : "all verified");
  }
}

function checkStory() {
  if (process.env.STORY_ENABLED !== "true") return add("ok", "Story retell (M15)", "disabled (STORY_ENABLED=false)");
  const pre = fs.existsSync(path.join(process.cwd(), "content", "story", "sample-analysis.json"));
  const audio = fs.existsSync(path.join(AUDIO, "story", "sample.mp3"));
  add(pre ? (audio ? "ok" : "warn") : "fail", "Story retell (M15)", `${pre ? "precomputed analysis present" : "run pnpm story:precompute"}${audio ? "" : " · sample recording missing (placeholder transcript)"}`);
}

function checkEnv() {
  add(process.env.DEMO_MODE === "true" ? "ok" : "fail", "DEMO_MODE", String(process.env.DEMO_MODE ?? "(unset)"));
  const cached = process.env.DEMO_CACHED_SCORING === "true";
  add(cached ? "warn" : "ok", "DEMO_CACHED_SCORING", cached ? "true — live AI suggestions are off for seeded children (toggle on /demo)" : "false (live scoring; toggle on /demo if needed)");
}

async function main() {
  checkEnv();
  await checkUrls();
  await checkScoring();
  await checkDb();
  checkAudio();
  checkTranslations();
  checkStory();
  const color = { ok: "\x1b[32m✔\x1b[0m", warn: "\x1b[33m!\x1b[0m", fail: "\x1b[31m✘\x1b[0m" };
  const width = Math.max(...rows.map((r) => r.title.length));
  console.log("\nEcho demo preflight\n");
  for (const r of rows) console.log(` ${color[r.level]} ${r.title.padEnd(width)}  ${r.detail}`);
  const fails = rows.filter((r) => r.level === "fail").length;
  const warns = rows.filter((r) => r.level === "warn").length;
  console.log(`\n ${fails ? "\x1b[31mNOT READY" : warns ? "\x1b[33mREADY WITH FALLBACKS" : "\x1b[32mREADY"}\x1b[0m · ${fails} red, ${warns} yellow\n`);
  if (fails) process.exitCode = 1;
}

void main();
