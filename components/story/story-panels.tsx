/** Original 4-panel wordless picture story built from emoji (no image generation, no characters). */
type Glyph = { e: string; x: number; y: number; s: number; rot?: number; z?: number };
type Arrow = { arrow: true; x: number; y: number; w: number; rot?: number };
type El = Glyph | Arrow;

const tree = (x = 72, y = 52, s = 70): Glyph => ({ e: "🌳", x, y, s, z: 1 });

// p1 setting · p2 problem · p3 attempt · p4 resolution
export const STORY_PANELS: Record<string, El[]> = {
  p1: [tree(), { e: "🐱", x: 24, y: 74, s: 24, z: 2 }, { e: "⚽", x: 44, y: 80, s: 12, z: 2 }],
  p2: [tree(), { e: "⚽", x: 70, y: 30, s: 11, z: 3 }, { arrow: true, x: 44, y: 52, w: 34, rot: -40 }, { e: "🙀", x: 24, y: 76, s: 22, z: 2 }],
  p3: [tree(), { e: "🐱", x: 66, y: 66, s: 18, rot: -25, z: 3 }, { e: "⚽", x: 70, y: 30, s: 11, z: 3 }, { e: "🐦", x: 86, y: 22, s: 13, z: 3 }],
  p4: [tree(), { e: "🐦", x: 74, y: 28, s: 13, z: 3 }, { arrow: true, x: 56, y: 52, w: 30, rot: 110 }, { e: "⚽", x: 40, y: 66, s: 11, z: 3 }, { e: "😺", x: 26, y: 78, s: 22, z: 2 }],
};

export function StoryPanel({ id, n }: { id: string; n: number }) {
  const els = STORY_PANELS[id] ?? [];
  return (
    <figure className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border-4 border-white bg-gradient-to-b from-sky-100 to-lime-100 shadow [container-type:inline-size]" aria-label={`Bild ${n}`}>
      <span className="absolute start-2 top-2 z-10 rounded-full bg-white/90 px-2 text-sm font-bold text-slate-700">{n}</span>
      {els.map((el, i) =>
        "arrow" in el ? (
          <div key={i} className="absolute flex items-center" style={{ left: `${el.x}%`, top: `${el.y}%`, width: `${el.w}%`, transform: `translate(-50%, -50%) rotate(${el.rot ?? 0}deg)` }}>
            <div className="h-[1.4cqw] flex-1 rounded-full bg-slate-600/70" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent 0 6px, rgba(255,255,255,.9) 6px 10px)" }} />
            <div className="h-0 w-0 border-y-[2.6cqw] border-s-[4cqw] border-y-transparent border-s-slate-600/70" />
          </div>
        ) : (
          <span key={i} className="absolute leading-none" style={{ left: `${el.x}%`, top: `${el.y}%`, fontSize: `${el.s}cqw`, zIndex: el.z ?? 1, transform: `translate(-50%, -50%) rotate(${el.rot ?? 0}deg)` }} aria-hidden>
            {el.e}
          </span>
        ),
      )}
    </figure>
  );
}
