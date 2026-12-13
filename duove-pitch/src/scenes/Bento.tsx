import type { ReactNode } from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Activity, Check, Eye, MessageCircleQuestion, Pizza } from "lucide-react";
import { Badge, CardHeader, Seal, iconClass, surface } from "../app/components/Card";
import { categoryFor } from "../app/lib/cravingCategories";
import { AppScale, Perspective } from "../components/Stage";
import { SNAP, clamp01, useCues } from "../timing";

// A bento card with the research behind it in its footer, where a dashboard tile has its action
function Card({ icon, title, badge, cite, active, children, className = "" }: { icon: ReactNode; title: string; badge?: ReactNode; cite: [string, string]; active: number; children: ReactNode; className?: string }) {
  return (
    <section
      className={`${surface} p-6 flex flex-col ${className}`}
      style={{
        opacity: 0.42 + active * 0.58,
        borderColor: active > 0.5 ? "rgba(251,113,133,0.4)" : undefined,
      }}
    >
      <CardHeader icon={icon} title={title} badge={badge} />
      <div className="flex-1 mt-4">{children}</div>
      <p className="mt-5 pt-4 border-t border-neutral-800 text-sm text-neutral-400">
        <span className="text-neutral-200 font-medium">{cite[0]}</span> · {cite[1]}
      </p>
    </section>
  );
}

// One answer: a dashed slot while they haven't answered, face down (wine, their seal) once they have,
// turned over when both have
function Answer({ who, partner, text, flip, landed = 1 }: { who: string; partner: boolean; text: string; flip: number; landed?: number }) {
  const face = "absolute inset-0 rounded-xl [backface-visibility:hidden]";
  return (
    <div className="relative h-[92px] [perspective:600px]">
      {landed < 1 && (
        <div className="absolute inset-0 rounded-xl border-2 border-dashed border-neutral-700 flex items-center justify-center text-sm text-neutral-400" style={{ opacity: 1 - landed }}>
          Waiting on {who}
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, landed * 1.5), transform: `scale(${0.85 + landed * 0.15})` }}>
      <div className="absolute inset-0 [transform-style:preserve-3d]" style={{ transform: `rotateY(${flip * 180}deg)` }}>
        <div className={`${face} bg-rose-950 border border-rose-900 p-1.5`}>
          <div className="h-full rounded-lg border border-rose-900 flex items-center justify-center gap-3">
            <Seal name={who} partner={partner} />
            <span className="text-sm text-rose-200/80">{who} answered</span>
          </div>
        </div>
        <div className={`${face} bg-neutral-800/40 border border-neutral-800 px-4 py-3 [transform:rotateY(180deg)]`}>
          <p className={`text-sm font-medium ${partner ? "text-rose-400" : "text-neutral-200"}`}>{who}</p>
          <p className="text-white leading-snug mt-1">{text}</p>
        </div>
      </div>
      </div>
    </div>
  );
}

const CRAVINGS = [
  { cat: "Food", text: "Pad thai takeout" },
  { cat: "Activity", text: "Movie night, your pick" },
  { cat: "Emotional", text: "A long hug after work" },
];

// Beat 3: "Answer one question a day, hidden until you both reply. Understand each other's cycle.
// Share what you're craving, from takeout to a long hug."
// Whips in from the right; each card lights up on its own phrase while the others step back.
// Then on "Research" the three cards fall back into the distance.
export function BentoScene({ whip }: { whip: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = useCues();
  if (whip <= 0 || frame > c.collapse + 40) return null;

  const on = (a: number, b: number) => {
    const inS = spring({ frame: frame - a, fps, config: SNAP });
    const outS = spring({ frame: frame - b, fps, config: SNAP });
    return clamp01(inS - outS);
  };
  const qActive = on(c.answer.start - 4, c.understand.start - 4);
  const cycleActive = on(c.understand.start - 4, c.share.start - 4);
  const craveActive = on(c.share.start - 4, c.collapse);

  // Leo's answer lands face down on "hidden"; both turn over on "reply"
  const leoIn = spring({ frame: frame - (c.hidden.start - 2), fps, config: SNAP });
  const flip = spring({ frame: frame - (c.reply.start - 2), fps, config: { damping: 16, stiffness: 160 } });
  const bothAnswered = frame >= c.reply.start - 2;
  const cycleFill = spring({ frame: frame - c.cycle.start + 6, fps, config: { damping: 20, stiffness: 90 } });
  const items = (i: number) => spring({ frame: frame - (c.share.start - 2 + i * 6), fps, config: SNAP });
  const done = spring({ frame: frame - (c.hug.start - 2), fps, config: SNAP });

  // falls back into the distance
  const fall = spring({ frame: frame - c.collapse, fps, config: { damping: 20, stiffness: 120 } });

  const week = [
    { d: "M", dot: "bg-purple-300" },
    { d: "T", dot: "bg-purple-300" },
    { d: "W", dot: "bg-purple-300", today: true },
    { d: "T", dot: "bg-purple-300" },
    { d: "F", dot: "bg-purple-300" },
    { d: "S", dot: "border-2 border-red-500" },
    { d: "S", dot: "border-2 border-red-500" },
  ];

  return (
    <AbsoluteFill style={{ transform: `translateX(${(1 - whip) * 1400}px)`, filter: whip < 1 ? "url(#whip-blur)" : undefined }}>
      <Perspective>
        <div
          style={{
            position: "absolute",
            inset: 0,
            transformOrigin: "50% 45%",
            transform: `translate3d(0, ${-fall * 80}px, ${-fall * 900}px) rotateX(${fall * 22}deg)`,
            opacity: 1 - fall,
          }}
        >
          <AppScale top={118} scale={1.6}>
            <div className="grid grid-cols-2 gap-4">
              <Card
                className="col-span-2"
                icon={<MessageCircleQuestion className={iconClass} />}
                title="Daily question"
                badge={bothAnswered ? <Badge tone="emerald">Both answered</Badge> : <Badge tone="rose">Your turn</Badge>}
                cite={["Opening up", "Laurenceau, Barrett & Rovine, 2005"]}
                active={qActive}
              >
                <p className="text-lg font-semibold text-white leading-snug">What's a small thing I do that makes your day?</p>
                <div className="grid grid-cols-2 gap-3 mt-4">
                  <Answer who="Maya" partner={false} text="The tea you leave by my laptop." flip={flip} />
                  <Answer who="Leo" partner text="When you send me the sky at sunset." flip={flip} landed={leoIn} />
                </div>
              </Card>

              <Card
                icon={<Activity className={iconClass} />}
                title="Maya's cycle"
                badge={<Badge tone="neutral">Day 23</Badge>}
                cite={["Partner understanding", "Ussher & Perz, 2017"]}
                active={cycleActive}
              >
                <p className="flex items-center gap-2 text-lg font-semibold text-white leading-snug">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-300" />
                  Luteal phase
                </p>
                <p className="text-sm text-neutral-400 mt-1">Period in 5 days</p>
                <div className="mt-3 h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                  <div className="h-full rounded-full bg-purple-300" style={{ width: `${cycleFill * 82}%` }} />
                </div>
                <div className="mt-4 grid grid-cols-7 gap-1 text-center">
                  {week.map((w, i) => (
                    <div key={i} className="flex flex-col items-center gap-1.5">
                      <span className={`text-xs ${w.today ? "text-white font-semibold" : "text-neutral-400"}`}>{w.d}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${w.dot}`} />
                    </div>
                  ))}
                </div>
                <p className="mt-4 flex items-center gap-2 text-sm text-neutral-400">
                  <Eye className="w-4 h-4 text-rose-400" />
                  <span>
                    <span className="text-rose-400 font-semibold">Leo</span> sees this too
                  </span>
                </p>
              </Card>

              <Card
                icon={<Pizza className={iconClass} />}
                title="Cravings"
                badge={<Badge tone="rose">{done > 0.5 ? 2 : 3} open</Badge>}
                cite={["Responsive support", "Maisel & Gable, 2009"]}
                active={craveActive}
              >
                <ul className="space-y-3">
                  {CRAVINGS.map((cr, i) => {
                    const cat = categoryFor(cr.cat);
                    const s = items(i);
                    const isDone = i === 2 && done > 0.05;
                    return (
                      <li
                        key={cr.text}
                        className="flex items-start gap-2.5 leading-snug"
                        style={{ opacity: 0.35 + Math.min(1, s) * 0.65, transform: `translateX(${(1 - s) * 24}px)` }}
                      >
                        {isDone ? (
                          <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" style={{ transform: `scale(${done})` }} />
                        ) : (
                          <cat.icon className={`w-4 h-4 mt-0.5 shrink-0 ${cat.iconColor}`} />
                        )}
                        <span className={isDone ? "text-white font-medium" : "text-neutral-200"}>{cr.text}</span>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 text-sm text-neutral-400" style={{ opacity: done }}>
                  <span className="text-rose-400 font-semibold">Leo</span>'s on it
                </p>
              </Card>
            </div>
          </AppScale>
        </div>
      </Perspective>
    </AbsoluteFill>
  );
}
