"use client";

import { useEffect, useState } from "react";
import { Pause, Volume2 } from "lucide-react";
import { playOrSpeak, stopAudio } from "@/lib/audio/play";
import { unlockAudio } from "@/lib/audio/unlock";

export function LetterAudio({ url, text, lang, label, hint }: { url: string | null; text: string; lang: string; label: string; hint: string | null }) {
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => stopAudio(), []);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        onClick={async () => {
          if (playing) {
            stopAudio();
            return setPlaying(false);
          }
          unlockAudio();
          setPlaying(true);
          await playOrSpeak({ url, text, lang, rate: 0.9 });
          setPlaying(false);
        }}
        className="inline-flex h-12 items-center gap-2 rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700"
      >
        {playing ? <Pause className="size-5" /> : <Volume2 className="size-5" />} {label}
      </button>
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </div>
  );
}
