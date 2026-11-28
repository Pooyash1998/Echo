import { hashString } from "@/lib/rng";

const COLORS = ["#ff8fab", "#7bdff2", "#b2f7a5", "#ffd166", "#c3a6ff", "#ff9f68", "#80ffdb", "#f6a6ff", "#a0c4ff"];

/** A coloured blob with eyes; its "name" is the nonword the child repeats (said by audio, never shown). */
export function SpaceFriend({ seed, className }: { seed: string; className?: string }) {
  const h = hashString(seed);
  const color = COLORS[h % COLORS.length];
  const antennae = (h >> 4) % 3;
  const eyes = 1 + ((h >> 8) % 3);
  const wobble = 40 + ((h >> 12) % 20);
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      {antennae > 0 && (
        <>
          <line x1="80" y1="50" x2="65" y2="18" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <circle cx="65" cy="16" r="9" fill={color} />
          {antennae > 1 && (
            <>
              <line x1="120" y1="50" x2="135" y2="18" stroke={color} strokeWidth="6" strokeLinecap="round" />
              <circle cx="135" cy="16" r="9" fill={color} />
            </>
          )}
        </>
      )}
      <path
        d={`M100 40 C ${150 + wobble / 4} 40, 180 ${80 + wobble / 3}, 170 130 C 160 180, 40 185, 30 130 C ${20 - wobble / 6} 80, 50 40, 100 40 Z`}
        fill={color}
        stroke="#1e1b3a"
        strokeOpacity="0.15"
        strokeWidth="4"
      />
      {Array.from({ length: eyes }).map((_, i) => {
        const cx = eyes === 1 ? 100 : 70 + (60 / (eyes - 1)) * i;
        return (
          <g key={i}>
            <circle cx={cx} cy="100" r="16" fill="#fff" />
            <circle cx={cx + 3} cy="103" r="8" fill="#1e1b3a" />
            <circle cx={cx + 6} cy="99" r="3" fill="#fff" />
          </g>
        );
      })}
      <path d="M78 140 Q100 158 122 140" stroke="#1e1b3a" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
