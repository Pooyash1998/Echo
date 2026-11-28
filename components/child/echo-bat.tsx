import { cn } from "@/lib/utils";

type Props = { className?: string; mood?: "happy" | "listening"; animate?: boolean };

/** Echo the bat: an original, simple SVG (round body, big ears, dot eyes). */
export function EchoBat({ className, mood = "happy", animate = false }: Props) {
  return (
    <svg viewBox="0 0 120 120" className={cn(animate && "echo-float", className)} role="img" aria-label="Echo">
      {/* wings */}
      <path className={animate ? "echo-wing-left" : undefined} d="M20 62 Q2 50 6 78 Q16 70 22 80 Q28 70 34 78 L40 62 Z" fill="#6d5bd0" />
      <path className={animate ? "echo-wing-right" : undefined} d="M100 62 Q118 50 114 78 Q104 70 98 80 Q92 70 86 78 L80 62 Z" fill="#6d5bd0" />
      {/* ears */}
      <path d="M36 40 L30 8 L54 30 Z" fill="#7c6ae0" />
      <path d="M84 40 L90 8 L66 30 Z" fill="#7c6ae0" />
      <path d="M38 34 L34 16 L49 30 Z" fill="#f3b8d8" />
      <path d="M82 34 L86 16 L71 30 Z" fill="#f3b8d8" />
      {/* body */}
      <circle cx="60" cy="64" r="34" fill="#8b7af0" />
      <ellipse cx="60" cy="76" rx="20" ry="16" fill="#c9c0fa" />
      {/* eyes */}
      <circle cx="48" cy="56" r="5" fill="#1e1b3a" />
      <circle cx="72" cy="56" r="5" fill="#1e1b3a" />
      <circle cx="49.5" cy="54.5" r="1.6" fill="#fff" />
      <circle cx="73.5" cy="54.5" r="1.6" fill="#fff" />
      {/* mouth */}
      {mood === "happy" ? (
        <path d="M52 68 Q60 76 68 68" stroke="#1e1b3a" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <ellipse cx="60" cy="70" rx="4" ry="3" fill="#1e1b3a" />
      )}
      <circle cx="42" cy="66" r="4" fill="#f3b8d8" opacity="0.7" />
      <circle cx="78" cy="66" r="4" fill="#f3b8d8" opacity="0.7" />
    </svg>
  );
}
