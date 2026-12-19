import type { ComponentType, ReactNode } from "react";
import { motion, useIsPresent } from "motion/react";
import { Bell, Droplet, Mail, MessageCircle, MessageCircleQuestion, Music, StickyNote } from "lucide-react";
import { Avatar, Badge, surface } from "@app/components/Card";
import logo from "@app-public/duove-logo.svg";
import { Pop, Words } from "../deck/parts";
import { SNAP, snap, useTicker } from "../deck/motion";

type Icon = ComponentType<{ className?: string }>;

// Where the relationship lives today: five apps that each hold a piece (offsets in rem from the pile's middle)
const APPS: { icon: Icon; name: string; line: string; x: number; y: number; r: number; badge?: string }[] = [
  { icon: Droplet, name: "Period tracker", line: "Day 23, luteal", x: -21, y: -6.5, r: -7 },
  { icon: StickyNote, name: "Notes", line: "Things Leo likes", x: 0, y: -8.5, r: 4 },
  { icon: Music, name: "Music", line: "Our song, somewhere", x: 21, y: -6, r: 6 },
  { icon: MessageCircle, name: "Messages", line: "Leo: dinner at 8?", x: -10.5, y: 2, r: -5, badge: "new" },
  { icon: Bell, name: "Reminders", line: "Anniversary in 9 days", x: 10.5, y: 2.5, r: 3, badge: "Overdue" },
];

// ...and the parts no app holds
const GHOSTS: { icon: Icon; name: string; line: string; x: number; y: number; r: number }[] = [
  { icon: Mail, name: "Not in any app", line: "A letter in a drawer", x: -24, y: 10, r: -4 },
  { icon: MessageCircleQuestion, name: "Not in any app", line: "A question you meant to ask", x: 24, y: 10.5, r: 5 },
];

const PILE = { x: 40, y: 29 };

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
      className={`w-[15.8rem] min-h-[6.25rem] rounded-2xl p-[1rem] flex flex-col justify-between gap-2 ${
        ghost ? "border-2 border-dashed border-neutral-700 bg-[#09090b]" : "bg-neutral-900 border border-neutral-800"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[1rem] text-neutral-400">
          <I className="w-[1.17rem] h-[1.17rem] text-neutral-400" />
          {name}
        </span>
        {badge && <Badge tone="rose">{badge}</Badge>}
      </div>
      <p className={`text-[1.25rem] font-semibold leading-tight ${ghost ? "text-neutral-400" : "text-white"}`}>{line}</p>
    </div>
  );
}

// One card: tossed onto the pile, floating a little, and cracking into four shards when the slide leaves
function Tossed({ index, x, y, r, delay, children }: { index: number; x: number; y: number; r: number; delay: number; children: ReactNode }) {
  const present = useIsPresent();
  const dir = Math.sign(x || 1);
  const place = { left: `${PILE.x + x}rem`, top: `${PILE.y + y}rem` };
  return (
    <div className="absolute" style={{ ...place, transform: "translate(-50%, -50%)", transformStyle: "preserve-3d" }}>
    <motion.div
      style={{ transformStyle: "preserve-3d" }}
      initial={{ opacity: 0, x: `${dir * 22}rem`, y: "11rem", z: 480, rotate: r + dir * 25 }}
      animate={{ opacity: 1, x: 0, y: 0, z: 0, rotate: r }}
      transition={{ ...SNAP, delay, opacity: { duration: 0.2, delay } }}
    >
      <motion.div animate={present ? { y: [0, -5, 0] } : undefined} transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut", delay: index * 0.4 }}>
        {present ? (
          children
        ) : (
          // the break: the card splits along the crack and the pieces fly out from the middle of the slide,
          // faster the further out the card sat, spinning in 3D
          <div className="relative">
            <div className="invisible">{children}</div>
            {SHARDS.map((sh, i) => {
              const vx = (sh.v[0] + x / 11) * 14;
              const vy = (sh.v[1] + y / 11) * 14 + 6;
              return (
                <motion.div
                  key={i}
                  className="absolute inset-0"
                  style={{ clipPath: sh.clip }}
                  initial={{ x: 0, y: 0, z: 0, rotateX: 0, rotateY: 0, rotate: 0, opacity: 1 }}
                  animate={{ x: `${vx}rem`, y: `${vy}rem`, z: 260, rotateX: sh.v[1] * 130, rotateY: sh.v[0] * 130, rotate: (i % 2 ? 1 : -1) * 50, opacity: 0 }}
                  transition={{ duration: 0.65, ease: [0.2, 0.7, 0.4, 1], opacity: { duration: 0.65, ease: "easeIn" } }}
                >
                  {children}
                </motion.div>
              );
            })}
          </div>
        )}
      </motion.div>
    </motion.div>
    </div>
  );
}

// 1. "Your relationship lives in five apps. Some of it lives in none."
// The headline lands word by word while five app cards are tossed onto a pile; on the click, two dashed cards
// (what no app holds) land too. The camera creeps in the whole time. Leaving, the pile shatters.
export function Hook({ step }: { step: number }) {
  const ticks = useTicker(700);
  return (
    <motion.div className="absolute inset-0 [perspective:50rem]" initial={{ scale: 1 }} animate={{ scale: 1.05 }} transition={{ duration: 30, ease: "linear" }}>
      <div className="absolute top-[2.6rem] inset-x-0 text-center text-[3rem] font-bold leading-[1.12] tracking-tight">
        <p className="text-white">
          <Words text="Your relationship lives in five apps." hot={["five"]} delay={0.1} />
        </p>
        <p className="text-neutral-400 min-h-[3.4rem]">{step >= 1 && <Words text="Some of it lives in none." hot={["none"]} />}</p>
      </div>
      {APPS.map((a, i) => (
        <Tossed key={a.name} index={i} x={a.x} y={a.y} r={a.r} delay={0.55 + i * 0.16}>
          <AppCard {...a} badge={a.badge === "new" ? `${12 + ticks} new` : a.badge} />
        </Tossed>
      ))}
      {step >= 1 &&
        GHOSTS.map((g, i) => (
          <Tossed key={g.line} index={i + 5} x={g.x} y={g.y} r={g.r} delay={0.5 + i * 0.45}>
            <AppCard {...g} ghost />
          </Tossed>
        ))}
    </motion.div>
  );
}

// 2. Who's talking, as a Duove profile card
export function Intro() {
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-[5rem] px-[5rem]">
      <div className="w-[30rem]">
        <p className="text-[1.25rem] text-neutral-400">
          <Words text="Hi, I'm" />
        </p>
        <h1 className="mt-1 text-[4.5rem] font-bold tracking-tight leading-none text-white">
          <Words text="Jed Somera" delay={0.15} stagger={0.1} />
        </h1>
        <Pop delay={0.5} className="mt-6 text-[1.25rem] leading-snug text-neutral-200">
          Fullstack Developer &amp; Tech Lead,
          <br />
          AWS Student Builder Group UP Mindanao
        </Pop>
        <Pop delay={0.65} className="mt-3 text-[1.08rem] text-neutral-400">
          Computer Science, University of the Philippines
        </Pop>
      </div>
      <motion.section
        className={`${surface} w-[24rem] p-6`}
        initial={{ opacity: 0, rotateY: -28, x: "4rem", z: -200 }}
        animate={{ opacity: 1, rotateY: -8, x: 0, z: 0 }}
        transition={snap(0.35)}
      >
        <div className="flex items-center gap-4">
          <Avatar src={null} name="Jed" />
          <div className="min-w-0">
            <p className="text-lg font-semibold text-white">Jed Somera</p>
            <p className="text-sm text-neutral-400">Davao, Philippines</p>
          </div>
        </div>
        <ul className="mt-5 space-y-3">
          {[
            ["LinkedIn", "linkedin.com/in/jed-somera"],
            ["GitHub", "github.com/takezo06"],
          ].map(([k, v], i) => (
            <motion.li key={k} className="rounded-xl bg-neutral-800/40 border border-neutral-800 px-4 py-3" initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={snap(0.7 + i * 0.12)}>
              <p className="text-sm text-neutral-400">{k}</p>
              <p className="text-white font-medium">{v}</p>
            </motion.li>
          ))}
        </ul>
      </motion.section>
    </div>
  );
}

// 3. Why it exists
export function Why({ step }: { step: number }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-[6rem] text-center">
      <p className="text-[3.5rem] font-bold leading-[1.1] tracking-tight text-white max-w-[62rem]">
        <Words text="I was broke, and my girlfriend deserved a gift." hot={["gift."]} delay={0.1} />
      </p>
      <p className="mt-6 text-[3.5rem] font-bold leading-[1.1] tracking-tight text-rose-400 min-h-[4rem]">{step >= 1 && <Words text="So I built her one." />}</p>
    </div>
  );
}

// 4. Duove: the logo turns in, a light passes over the wordmark, then what the name means.
// The logo is the app's own file (frontend/public/duove-logo.svg): revise it there and the deck follows.
export function Brand() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center">
      <motion.img layoutId="logo" src={logo} alt="" className="w-[8rem] h-[8rem]" initial={{ scale: 0, rotate: -35 }} animate={{ scale: 1, rotate: 0 }} transition={snap(0.1)} />
      <motion.h1 className="mt-6 text-[6rem] font-bold tracking-tight leading-none shine" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={snap(0.3)}>
        Duove
      </motion.h1>
      <Pop delay={0.6} className="mt-5 text-[1.5rem] text-neutral-400">
        <span className="text-neutral-200 font-medium">duo</span> + <span className="text-rose-400 font-medium">love</span>
        <span className="mx-3">·</span>said DOO-wuv
      </Pop>
      <Pop delay={0.85} className="mt-10 text-[2rem] font-semibold text-white">
        A shared journal for two.
      </Pop>
    </div>
  );
}
