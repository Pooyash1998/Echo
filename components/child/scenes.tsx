import { cn } from "@/lib/utils";

/** x/y are the element centre in % of the tile; s is font size in % of tile width. */
type Glyph = { e: string; x: number; y: number; s: number; rot?: number; flip?: boolean; z?: number };
type Arrow = { arrow: true; x: number; y: number; w: number; rot?: number };
type El = Glyph | Arrow;

const cat = (x: number, y: number, s = 22): Glyph => ({ e: "🐱", x, y, s, z: 2 });
const chair = (x = 50, y = 62, s = 38): Glyph => ({ e: "🪑", x, y, s, z: 1 });
const boy = (x: number, y = 58, s = 34, rot = 0): Glyph => ({ e: "👦", x, y, s, rot });
const girl = (x: number, y = 58, s = 34, rot = 0): Glyph => ({ e: "👧", x, y, s, rot });
const hat = (x: number, y = 30): Glyph => ({ e: "🎩", x, y, s: 20, z: 3 });
const ball = (x: number, y = 66, s = 16): Glyph => ({ e: "⚽", x, y, s, z: 3 });
const arrow = (x: number, y: number, w: number, rot = 0): Arrow => ({ arrow: true, x, y, w, rot });

// Scene IDs come from content/items.json; never rename them here without the content file.
export const SCENES: Record<string, El[]> = {
  apple: [{ e: "🍎", x: 50, y: 50, s: 55 }],
  banana: [{ e: "🍌", x: 50, y: 50, s: 55 }],
  pear: [{ e: "🍐", x: 50, y: 50, s: 55 }],
  grapes: [{ e: "🍇", x: 50, y: 50, s: 55 }],

  cat_under_chair: [chair(50, 48, 52), cat(50, 74, 20)],
  cat_on_chair: [chair(50, 62, 52), cat(52, 34, 20)],
  cat_next_to_chair: [chair(36, 55, 44), cat(78, 66, 20)],
  cat_alone: [cat(50, 55, 36)],

  boy_no_hat: [boy(50, 58, 50)],
  boy_hat: [boy(50, 62, 50), hat(50, 26)],
  girl_no_hat: [girl(50, 58, 50)],
  girl_hat: [girl(50, 62, 50), hat(50, 26)],

  big_dog_small_cat: [{ e: "🐶", x: 35, y: 52, s: 46 }, cat(78, 66, 16)],
  small_dog_big_cat: [{ e: "🐶", x: 25, y: 66, s: 16 }, cat(64, 52, 46)],
  dog_cat_same: [{ e: "🐶", x: 30, y: 55, s: 30 }, cat(72, 55, 30)],
  big_dog_alone: [{ e: "🐶", x: 50, y: 52, s: 50 }],

  girl_gives_boy_ball: [girl(18), ball(46, 50), arrow(50, 66, 28), boy(82)],
  boy_gives_girl_ball: [boy(18), ball(46, 50), arrow(50, 66, 28), girl(82)],
  girl_holds_ball: [girl(42, 55, 44), ball(66, 68, 18)],
  boy_holds_ball: [boy(42, 55, 44), ball(66, 68, 18)],

  girl_pushes_boy: [girl(24), arrow(50, 50, 22), boy(76, 58, 34, 22)],
  boy_pushes_girl: [boy(24), arrow(50, 50, 22), girl(76, 58, 34, 22)],
  girl_boy_standing: [girl(30), boy(70)],
  boy_alone: [boy(50, 58, 50)],

  red_balls: [{ e: "🔴", x: 28, y: 50, s: 22 }, { e: "🔴", x: 50, y: 50, s: 22 }, { e: "🔴", x: 72, y: 50, s: 22 }],
  red_ball: [{ e: "🔴", x: 50, y: 50, s: 30 }],
  blue_balls: [{ e: "🔵", x: 28, y: 50, s: 22 }, { e: "🔵", x: 50, y: 50, s: 22 }, { e: "🔵", x: 72, y: 50, s: 22 }],
  blue_ball: [{ e: "🔵", x: 50, y: 50, s: 30 }],
};

export function Scene({ id, className }: { id: string; className?: string }) {
  const els = SCENES[id] ?? [{ e: "❓", x: 50, y: 50, s: 40 }];
  return (
    // container-type lets glyph sizes scale with the tile (cqw units).
    <div className={cn("relative aspect-square w-full select-none [container-type:inline-size]", className)} aria-hidden>
      {els.map((el, i) =>
        "arrow" in el ? (
          <div
            key={i}
            className="absolute flex items-center"
            style={{ left: `${el.x}%`, top: `${el.y}%`, width: `${el.w}%`, transform: `translate(-50%, -50%) rotate(${el.rot ?? 0}deg)` }}
          >
            <div className="h-[1.6cqw] min-h-1 flex-1 rounded-full bg-slate-700" />
            <div className="h-0 w-0 border-y-[3cqw] border-s-[4.5cqw] border-y-transparent border-s-slate-700" />
          </div>
        ) : (
          <span
            key={i}
            className="absolute leading-none"
            style={{
              left: `${el.x}%`,
              top: `${el.y}%`,
              fontSize: `${el.s}cqw`,
              zIndex: el.z ?? 1,
              transform: `translate(-50%, -50%) rotate(${el.rot ?? 0}deg)${el.flip ? " scaleX(-1)" : ""}`,
            }}
          >
            {el.e}
          </span>
        ),
      )}
    </div>
  );
}
