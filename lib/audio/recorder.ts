"use client";

export const MAX_CLIP_MS = 6000;

/** Safari cannot record webm; fall back to mp4 (CLAUDE.md §8). */
export function pickMimeType(): string | undefined {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return candidates.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t));
}

export function extensionFor(mime: string | undefined): string {
  if (!mime) return "webm";
  if (mime.includes("mp4")) return "mp4";
  if (mime.includes("ogg")) return "ogg";
  return "webm";
}

/** One clip at a time; auto-stops after MAX_CLIP_MS. The blob lives only in memory until upload. */
export class ClipRecorder {
  private rec: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private resolveStop: ((b: Blob) => void) | null = null;
  readonly mime = pickMimeType();

  constructor(private stream: MediaStream) {}

  start(onAutoStop: (b: Blob) => void) {
    this.chunks = [];
    this.rec = new MediaRecorder(this.stream, this.mime ? { mimeType: this.mime } : undefined);
    this.rec.ondataavailable = (e) => e.data.size > 0 && this.chunks.push(e.data);
    this.rec.onstop = () => {
      const blob = new Blob(this.chunks, { type: this.rec?.mimeType || this.mime || "audio/webm" });
      this.chunks = [];
      if (this.resolveStop) this.resolveStop(blob);
      else onAutoStop(blob);
      this.resolveStop = null;
    };
    this.rec.start();
    this.timer = setTimeout(() => this.rec?.state === "recording" && this.rec.stop(), MAX_CLIP_MS);
  }

  stop(): Promise<Blob> {
    if (this.timer) clearTimeout(this.timer);
    return new Promise((resolve) => {
      if (!this.rec || this.rec.state !== "recording") return resolve(new Blob());
      this.resolveStop = resolve;
      this.rec.stop();
    });
  }

  cancel() {
    if (this.timer) clearTimeout(this.timer);
    this.resolveStop = () => undefined;
    if (this.rec?.state === "recording") this.rec.stop();
  }
}
