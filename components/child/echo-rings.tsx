import { cn } from "@/lib/utils";

/** Expanding "echo" rings while a prompt is playing: shows the child it's time to listen. */
export function EchoRings({ active, color = "rgba(255,255,255,0.55)" }: { active: boolean; color?: string }) {
  if (!active) return null;
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {[0, 0.45, 0.9].map((delay) => (
        <span
          key={delay}
          className={cn("echo-ring absolute left-1/2 top-1/2 aspect-square w-full rounded-full border-4")}
          style={{ borderColor: color, animationDelay: `${delay}s` }}
        />
      ))}
    </span>
  );
}
