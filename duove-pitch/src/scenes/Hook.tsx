import type { ComponentType, ReactNode } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Bell, Droplet, Mail, MessageCircle, MessageCircleQuestion, Music, StickyNote } from "lucide-react";
import { Badge } from "../app/components/Card";
import { Perspective } from "../components/Stage";
import { SNAP, clamp01, useCues } from "../timing";

type Icon = ComponentType<{ className?: string }>;

// Where the relationship lives today: five apps that each hold a piece
const APPS: { icon: Icon; name: string; line: string; x: number; y: number; r: number; badge?: string }[] = [
  { icon: Droplet, name: "Period tracker", line: "Day 23, luteal", x: -230, y: -215, r: -7 },
  { icon: StickyNote, name: "Notes", line: "Things Leo likes", x: 235, y: -245, r: 6 },
  { icon: Music, name: "Music", line: "Our song, somewhere", x: -255, y: -15, r: 5 },
  { icon: MessageCircle, name: "Messages", line: "Leo: dinner at 8?", x: 250, y: -40, r: -5, badge: "new" },
  { icon: Bell, name: "Reminders", line: "Anniversary in 9 days", x: -10, y: 165, r: 3, badge: "Overdue" },
];

// ...and the parts no app holds, each landing as the voice names it
const GHOSTS: { icon: Icon; name: string; line: string; x: number; y: number; r: number }[] = [
  { icon: Mail, name: "Not in any app", line: "A letter in a drawer", x: -225, y: 330, r: -4 },
  { icon: MessageCircleQuestion, name: "Not in any app", line: "A question you meant to ask", x: 230, y: 345, r: 5 },
];

const CENTER = { x: 540, y: 690 };
const CARD = { w: 380, h: 150 };

// Four shards meeting at an off-center point, so the break looks like a real crack
const SHARDS = [
  { clip: "polygon(0 0, 100% 0, 100% 18%, 54% 44%)", v: [0.2, -1.4] },
  { clip: "polygon(100% 18%, 100% 100%, 70% 100%, 54% 44%)", v: [1.4, 0.4] },
  { clip: "polygon(70% 100%, 0 100%, 0 60%, 54% 44%)", v: [-0.3, 1.3] },
  { clip: "polygon(0 60%, 0 0, 54% 44%)", v: [-1.4, -0.3] },
];

function AppCard({ icon: I, name, line, badge, ghost }: { icon: Icon; name: string; line: string; badge?: string; ghost?: boolean }) {
  return (
    <div
      style={{ width: CARD.w, minHeight: CARD.h }}
      className={
        ghost
          ? "rounded-2xl border-2 border-dashed border-neutral-700 p-6 flex flex-col justify-between gap-3"
          : "rounded-2xl bg-neutral-900 border border-neutral-800 p-6 flex flex-col justify-between"
      }
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-3 text-[24px] text-neutral-400">
          <I className="w-7 h-7 text-neutral-400" />
          {name}
        </span>
        {badge && (
          <span style={{ transform: "scale(1.5)", transformOrigin: "right center" }}>
            <Badge tone="rose">{badge}</Badge>
          </span>
        )}
      </div>
      <p className={`text-[30px] font-semibold leading-tight ${ghost ? "text-neutral-400" : "text-white"}`}>{line}</p>
    </div>
  );
}

// One card: tossed onto the pile on its beat, floating a little, then cracking into four shards
function Tossed({ enter, index, x, y, r, shatter, children }: { enter: number; index: number; x: number; y: number; r: number; shatter: number; children: ReactNode }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - enter, fps, config: SNAP });
  if (frame < enter) return null;

  // from off to the side and close to the camera, into its place on the pile
  const dir = Math.sign(x || 1);
  const tx = x + (1 - s) * dir * 520;
  const ty = y + (1 - s) * 260;
  const tz = (1 - s) * 500;
  const rot = r + (1 - s) * dir * 25;
  const float = Math.sin((frame + index * 23) / 34) * 5;

  // a beat of tension (the pile tightens) before it breaks
  const tense = interpolate(frame, [shatter - 8, shatter], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const t = clamp01((frame - shatter) / 30);
  const place = (extra: string) =>
    `translate(-50%, -50%) translate3d(${tx}px, ${ty + float}px, ${tz}px) rotate(${rot}deg) scale(${1 - tense * 0.05}) ${extra}`;

  const base = { position: "absolute" as const, left: CENTER.x, top: CENTER.y, opacity: Math.min(1, s * 1.5) };

  if (frame < shatter) return <div style={{ ...base, transform: place("") }}>{children}</div>;
  if (t >= 1) return null;

  // shards fly out from the middle of the frame, faster the further out the card sat, and spin in 3D
  const out = [x / 260, y / 260];
  const k = t * (2 - t); // fast start, settling
  return (
    <>
      {SHARDS.map((sh, i) => {
        const vx = (sh.v[0] + out[0]) * 520;
        const vy = (sh.v[1] + out[1]) * 520 + t * t * 260;
        return (
          <div
            key={i}
            style={{
              ...base,
              opacity: 1 - t * t,
              clipPath: sh.clip,
              transform: place(
                `translate3d(${vx * k}px, ${vy * k}px, ${k * 380}px) rotateX(${sh.v[1] * 130 * k}deg) rotateY(${sh.v[0] * 130 * k}deg) rotate(${(i % 2 ? 1 : -1) * 50 * k}deg)`,
              ),
            }}
          >
            {children}
          </div>
        );
      })}
    </>
  );
}

// Beat 1: "Your relationship lives in five apps. Some of it lives in none: a letter in a drawer, a question you meant to ask."
// The headline lands word by word; five app cards are tossed onto a pile on "five apps", two dashed
// cards (what no app holds) on "letter" and "question", the camera creeps in, and on "Duove" the pile shatters.
export function Hook() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = useCues();
  if (frame > c.shatter + 40) return null;

  const spread = Math.max(6, Math.round((c.apps.end - c.five.start) / APPS.length));
  const lines = [c.hookWords.slice(0, c.hookBreak), c.hookWords.slice(c.hookBreak)];
  const exit = clamp01((frame - c.shatter) / 22);

  const push = 1 + Math.min(frame, c.shatter) / Math.max(1, c.shatter) * 0.05;

  return (
    <Perspective>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, transformOrigin: "50% 50%" }}>
      <div
        style={{ position: "absolute", top: 120, left: 70, right: 70, transform: `translate3d(0, ${-exit * exit * 260}px, ${exit * 300}px)`, opacity: 1 - exit }}
        className="text-center"
      >
        {lines.map((ws, li) => (
          <p key={li} style={{ textWrap: "balance" }} className={`text-[60px] font-bold leading-[1.12] tracking-tight ${li ? "text-neutral-400" : "text-white"}`}>
            {ws.map((w, i) => {
              const s = spring({ frame: frame - w.start + 2, fps, config: SNAP });
              const hot = /^(five|none)$/i.test(w.word.replace(/[^a-z]/gi, ""));
              return (
                <span
                  key={i}
                  style={{
                    display: "inline-block",
                    marginRight: "0.25em",
                    opacity: frame < w.start - 2 ? 0 : Math.min(1, s * 1.5),
                    transform: `translateY(${(1 - s) * 40}px) rotateX(${(1 - s) * -70}deg)`,
                  }}
                  className={hot ? "text-rose-400" : undefined}
                >
                  {w.word}
                </span>
              );
            })}
          </p>
        ))}
      </div>

      {APPS.map((a, i) => (
        <Tossed key={a.name} index={i} enter={c.five.start + i * spread - 4} x={a.x} y={a.y} r={a.r} shatter={c.shatter}>
          <AppCard {...a} badge={a.badge === "new" ? `${12 + Math.max(0, Math.floor((frame - c.five.start) / 40))} new` : a.badge} />
        </Tossed>
      ))}
      {GHOSTS.map((g, i) => (
        <Tossed key={g.line} index={i + 5} enter={(i ? c.asked.start : c.drawer.start) - 4} x={g.x} y={g.y} r={g.r} shatter={c.shatter}>
          <AppCard {...g} ghost />
        </Tossed>
      ))}
      </div>
    </Perspective>
  );
}
