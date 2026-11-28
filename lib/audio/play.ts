"use client";

let current: HTMLAudioElement | null = null;

const BCP47: Record<string, string> = { de: "de-DE", en: "en-GB", tr: "tr-TR", ar: "ar-SA", uk: "uk-UA" };

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang.toLowerCase()));
  // On-device voices first: network voices (e.g. Chrome's "Google …") fail offline and send the
  // text to a third party.
  return voices.find((v) => v.localService) ?? voices[0];
}

/** Browser TTS fallback until pre-generated mp3s exist (FR-16.2). */
export function speak(text: string, lang: string, rate = 0.85): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = BCP47[lang] ?? lang;
    const v = pickVoice(lang);
    if (v) u.voice = v;
    u.rate = rate;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopAudio() {
  current?.pause();
  current = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

/**
 * Play an mp3 if the server said it exists, else speak the text. Never rejects:
 * audio problems must never block the flow.
 */
export async function playOrSpeak(opts: { url?: string | null; text: string; lang: string; rate?: number }): Promise<void> {
  stopAudio();
  if (opts.url) {
    try {
      const a = new Audio(opts.url);
      current = a;
      await new Promise<void>((resolve, reject) => {
        a.onended = () => resolve();
        a.onerror = () => reject(new Error("audio error"));
        a.play().catch(reject);
      });
      return;
    } catch {
      // fall through to speech synthesis
    }
  }
  await speak(opts.text, opts.lang, opts.rate);
}
