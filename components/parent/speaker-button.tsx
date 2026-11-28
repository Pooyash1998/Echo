"use client";

import { Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function SpeakerButton({ onPlay, label, className, size = "md" }: { onPlay: () => void; label: string; className?: string; size?: "md" | "lg" }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPlay();
      }}
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-800 hover:bg-indigo-200 focus-visible:outline-3 focus-visible:outline-indigo-500",
        size === "lg" ? "size-14" : "size-11",
        className,
      )}
    >
      <Volume2 className={size === "lg" ? "size-7" : "size-5"} aria-hidden />
    </button>
  );
}
