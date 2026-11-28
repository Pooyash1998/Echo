/**
 * FR-16.2 build-time TTS. Runs on a laptop with internet, never at request time.
 * Only generic strings are sent: no child names, no answers (NFR-4).
 *
 *   pnpm content:tts                 # all locales, skip existing files
 *   pnpm content:tts --force         # regenerate
 *   pnpm content:tts --only=tr,ar    # subset
 *   pnpm content:tts --dry-run       # list what would be generated
 *
 * Env (.env.local): TTS_API_KEY, TTS_PROVIDER=openai|elevenlabs (default openai),
 * TTS_BASE_URL, TTS_MODEL, TTS_VOICE (provider-specific defaults below).
 */
import fs from "node:fs";
import path from "node:path";
import de from "../messages/de.json";
import en from "../messages/en.json";
import tr from "../messages/tr.json";
import ar from "../messages/ar.json";
import uk from "../messages/uk.json";
import lettersJson from "../content/letters.json";
import { letterAudioText, parentAudioEntries, stimulusEntries } from "../lib/audio-scripts";

const LOCALES = { de, en, tr, ar, uk } as const;
type Locale = keyof typeof LOCALES;
const args = process.argv.slice(2);
const force = args.includes("--force");
const dryRun = args.includes("--dry-run");
const only = args.find((a) => a.startsWith("--only="))?.slice(7).split(",") as Locale[] | undefined;
const OUT = path.join(process.cwd(), "public", "audio");

const provider = process.env.TTS_PROVIDER ?? "openai";
const key = process.env.TTS_API_KEY;

async function synthesize(text: string, locale: string): Promise<Buffer> {
  if (!key) throw new Error("TTS_API_KEY missing (put it in .env.local)");
  if (provider === "elevenlabs") {
    const voice = process.env.TTS_VOICE ?? "21m00Tcm4TlvDq8ikWAM";
    const res = await fetch(`${process.env.TTS_BASE_URL ?? "https://api.elevenlabs.io"}/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: process.env.TTS_MODEL ?? "eleven_multilingual_v2", language_code: locale }),
    });
    if (!res.ok) throw new Error(`elevenlabs ${res.status}: ${await res.text()}`);
    return Buffer.from(await res.arrayBuffer());
  }
  const res = await fetch(`${process.env.TTS_BASE_URL ?? "https://api.openai.com"}/v1/audio/speech`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.TTS_MODEL ?? "gpt-4o-mini-tts", voice: process.env.TTS_VOICE ?? "coral", input: text, response_format: "mp3" }),
  });
  if (!res.ok) throw new Error(`openai ${res.status}: ${await res.text()}`);
  return Buffer.from(await res.arrayBuffer());
}

async function write(rel: string, text: string, locale: string) {
  const file = path.join(OUT, `${rel}.mp3`);
  if (!force && fs.existsSync(file)) return "skip";
  if (dryRun) {
    console.log(`would write ${rel}.mp3  (${text.length} chars)`);
    return "dry";
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, await synthesize(text, locale));
  console.log(`wrote ${rel}.mp3`);
  return "ok";
}

async function main() {
  const jobs: Array<{ rel: string; text: string; locale: string }> = [];
  for (const locale of (only ?? (Object.keys(LOCALES) as Locale[]))) {
    const messages = LOCALES[locale] as unknown as Record<string, unknown>;
    for (const e of parentAudioEntries(messages)) jobs.push({ rel: `${locale}/${e.key}`, text: e.text, locale });
    // A German letter is assumed to go to a German-only family; other languages include the multilingual lines.
    for (const [route, def] of Object.entries(lettersJson.routes)) {
      jobs.push({ rel: `${locale}/${def.audioKey}`, text: letterAudioText(messages, route as keyof typeof lettersJson.routes, locale !== "de"), locale });
    }
  }
  if (!only || only.includes("de")) for (const s of stimulusEntries()) jobs.push({ rel: s.path, text: s.text, locale: "de" });

  let failed = 0;
  for (const j of jobs) {
    try {
      await write(j.rel, j.text, j.locale);
    } catch (e) {
      failed += 1;
      console.error(`FAILED ${j.rel}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  console.log(`${jobs.length} clips, ${failed} failed. NWR stimuli (stimuli/nwr/*.mp3) must be recorded by a person.`);
  if (failed) process.exitCode = 1;
}

void main();
