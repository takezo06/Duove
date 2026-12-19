import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Activity, Check, Database, Eye, EyeOff, FileCode, Globe, Mails, MessageCircleQuestion, Pizza, ServerCog, X } from "lucide-react";
import QRCode from "qrcode";
import { Avatar, Badge, CardHeader, CategoryPill, Seal, focusRing, iconClass, inset, primaryButton, secondaryButton, surface, textLink } from "@app/components/Card";
import { categoryFor } from "@app/lib/cravingCategories";
import logo from "@app-public/duove-logo.svg";
import { Pop, Words } from "../deck/parts";
import { GLIDE, SNAP, snap, usePrint, useTicker } from "../deck/motion";

export const LESSONS: { title: string; hot: string[] }[] = [
  { title: "Start with the user, then the stack.", hot: ["user,"] },
  { title: "Keep the architecture simple.", hot: ["simple."] },
  { title: "Version your database.", hot: ["version"] },
  { title: "Build a design system before more screens.", hot: ["design", "system"] },
  { title: "Accessibility is a requirement, not a feature.", hot: ["requirement,"] },
  { title: "Privacy by design.", hot: ["privacy"] },
  { title: "Test against realistic scenarios.", hot: ["realistic"] },
  { title: "Treat the launch as part of the product.", hot: ["launch"] },
];

// The left column every lesson shares: where you are in the eight (the active dot glides from lesson to
// lesson), the lesson, and one supporting line. The visual goes on the right.
function Lesson({ n, sub, children }: { n: number; sub: ReactNode; children: ReactNode }) {
  const { title, hot } = LESSONS[n - 1];
  return (
    <>
      <div className="absolute left-[5rem] top-0 bottom-0 w-[30rem] flex flex-col justify-center">
        <motion.div layoutId="lesson-kicker" className="flex items-center gap-4 mb-6" transition={GLIDE}>
          <span className="text-[1rem] text-neutral-400 tabular-nums">Lesson {n} of 8</span>
          <span className="flex gap-1.5">
            {LESSONS.map((_, i) => (
              <span key={i} className="relative w-[0.5rem] h-[0.5rem] rounded-full bg-neutral-800">
                {i === n - 1 && <motion.span layoutId="lesson-dot" className="absolute inset-0 rounded-full bg-rose-400" transition={GLIDE} />}
              </span>
            ))}
          </span>
        </motion.div>
        <motion.h2 layoutId={`lesson-${n}`} className="text-[3rem] font-bold leading-[1.08] tracking-tight text-white" transition={GLIDE}>
          <Words text={title} hot={hot} delay={0.1} />
        </motion.h2>
        <Pop delay={0.45} className="mt-6 text-[1.17rem] leading-snug text-neutral-400">
          {sub}
        </Pop>
      </div>
      <div className="absolute left-[39rem] right-[4rem] top-0 bottom-0 flex items-center">{children}</div>
    </>
  );
}

// a row of things popping in one after another, starting at `from` seconds
const pop = (i: number, from = 0.5, gap = 0.1) => ({ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 }, transition: snap(from + i * gap) });

// ---------- 1. Start with the user ----------
const EVIDENCE = [
  { icon: Mails, feature: "Love letters", habit: "Expressing gratitude", cite: "Algoe, Gable & Maisel, 2010" },
  { icon: MessageCircleQuestion, feature: "Daily question", habit: "Opening up to each other", cite: "Laurenceau, Barrett & Rovine, 2005" },
  { icon: Activity, feature: "Cycle", habit: "Understanding your partner", cite: "Ussher & Perz, 2017" },
  { icon: Pizza, feature: "Cravings", habit: "Responding to their needs", cite: "Maisel & Gable, 2009" },
];
export function Lesson1() {
  return (
    <Lesson n={1} sub="Every feature maps to a habit that relationship research links to closer couples. That made deciding what to build much easier.">
      <div className="w-full space-y-4">
        {EVIDENCE.map((e, i) => (
          <motion.div key={e.feature} {...pop(i, 0.55, 0.14)} className={`${surface} px-6 py-5 grid grid-cols-[13rem_1fr] items-center gap-6`}>
            <p className="flex items-center gap-3 text-lg font-semibold text-white">
              <e.icon className="w-5 h-5 text-rose-400" />
              {e.feature}
            </p>
            <div>
              <p className="text-neutral-200 font-medium">{e.habit}</p>
              <p className="text-sm text-neutral-400 mt-0.5">{e.cite}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </Lesson>
  );
}

// ---------- 2. Keep the architecture simple ----------
const FUNCTIONS = ["account", "contraception", "cravings", "cycles", "health", "love-letters", "notifications", "profile", "qa", "relationships"];

function Node({ icon, title, sub, i, children }: { icon: ReactNode; title: string; sub: string; i: number; children?: ReactNode }) {
  return (
    <motion.section {...pop(i, 0.5, 0.35)} className={`${surface} p-5`}>
      <CardHeader icon={icon} title={sub} />
      <p className="mt-2 text-xl font-bold text-white">{title}</p>
      {children}
    </motion.section>
  );
}

// a request travelling down the wire, over and over
function Wire({ i }: { i: number }) {
  const print = usePrint();
  return (
    <motion.div {...pop(i, 0.7, 0.35)} className="relative h-10 ml-10 w-px bg-neutral-700">
      {!print && (
        <motion.span
          className="absolute -left-[3px] w-[7px] h-[7px] rounded-full bg-rose-400"
          animate={{ top: ["0%", "100%"], opacity: [0, 1, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut", delay: 1.2 + i * 0.4, repeatDelay: 0.5 }}
        />
      )}
    </motion.div>
  );
}

export function Lesson2() {
  return (
    <Lesson n={2} sub="React and TypeScript on the frontend, Supabase for the database, sign-in and live updates, and edge functions as the only backend, with every input validated at the API boundary.">
      <div className="w-full">
        <Node i={0} icon={<Globe className={iconClass} />} sub="Frontend, on Vercel" title="React + TypeScript" />
        <Wire i={0} />
        <Node i={1} icon={<ServerCog className={iconClass} />} sub="The only backend" title="Supabase Edge Functions">
          <div className="mt-3 flex flex-wrap gap-2">
            {FUNCTIONS.map((f, j) => (
              <motion.span key={f} {...pop(j, 1.0, 0.05)} className="px-2.5 py-1 rounded-lg bg-neutral-800/60 border border-neutral-800 text-sm text-neutral-200 font-mono">
                {f}
              </motion.span>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm text-neutral-400">
            <Check className="w-4 h-4 text-emerald-400" />
            Every input checked before it reaches the database
          </p>
        </Node>
        <Wire i={1} />
        <Node i={2} icon={<Database className={iconClass} />} sub="Supabase" title="Postgres · Auth · Realtime" />
      </div>
    </Lesson>
  );
}

// ---------- 3. Version your database ----------
const MIGRATIONS = [
  "2026-10-15_love_letters_opened_at.sql",
  "2026-10-17_cycle_rls.sql",
  "2026-10-17_cycle_tracking_choice.sql",
  "2026-10-27_love_letters_bouquet.sql",
  "2026-10-31_letter_photos.sql",
  "2026-11-01_contraception.sql",
  "2026-11-01_cycle_usual_and_tests.sql",
];
export function Lesson3() {
  return (
    <Lesson n={3} sub="Every schema change is a migration, mirrored in one schema file, so any environment can be rebuilt from source.">
      <div className="w-full">
        <div className="space-y-2">
          {MIGRATIONS.map((m, i) => (
            <motion.div key={m} initial={{ opacity: 0, y: -24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={snap(0.5 + i * 0.12)} className={`${inset} py-2.5 flex items-center gap-3`}>
              <FileCode className="w-4 h-4 text-neutral-400 shrink-0" />
              <span className="font-mono text-sm text-neutral-200 whitespace-nowrap">{m}</span>
            </motion.div>
          ))}
        </div>
        <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={snap(1.5)} className={`${surface} mt-4 p-5 flex items-center justify-between gap-4 border-rose-400/40`}>
          <div>
            <CardHeader icon={<Database className={iconClass} />} title="All mirrored in" />
            <p className="mt-1 font-mono text-lg text-white">schema.sql</p>
          </div>
          <Badge tone="emerald">Rebuilds anywhere</Badge>
        </motion.section>
      </div>
    </Lesson>
  );
}

// ---------- 4. Design system ----------
const SWATCHES = [
  ["bg-neutral-950", "neutral-950"],
  ["bg-neutral-900", "neutral-900"],
  ["bg-neutral-800", "neutral-800"],
  ["bg-neutral-400", "neutral-400"],
  ["bg-rose-500", "rose-500"],
  ["bg-rose-400", "rose-400"],
  ["bg-emerald-400", "emerald-400"],
];
export function Lesson4() {
  return (
    <Lesson n={4} sub="One documented spec for color, type, spacing and states, plus shared components. Consistency scales; one-off styling doesn't.">
      <motion.section {...pop(0, 0.4)} className={`${surface} p-6 w-full`}>
        <div className="flex items-center justify-between">
          <p className="text-neutral-400 text-sm">DESIGN.md · Card.tsx</p>
          <Badge tone="neutral">The real components</Badge>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-3">
          {SWATCHES.map(([c, name], i) => (
            <motion.div key={name} {...pop(i, 0.6, 0.06)}>
              <div className={`h-12 rounded-xl border border-neutral-700 ${c}`} />
              <p className="mt-1.5 text-xs text-neutral-400">{name}</p>
            </motion.div>
          ))}
        </div>
        <div className="mt-6 pt-6 border-t border-neutral-800 flex flex-wrap items-center gap-3">
          <motion.span {...pop(0, 1.1)} className={primaryButton}>
            Send letter
          </motion.span>
          <motion.span {...pop(1, 1.1)} className={secondaryButton}>
            Not now
          </motion.span>
          <motion.span {...pop(2, 1.1)}>
            <Badge tone="rose">Your turn</Badge>
          </motion.span>
          <motion.span {...pop(3, 1.1)}>
            <Badge tone="emerald">Both answered</Badge>
          </motion.span>
          <motion.span {...pop(4, 1.1)}>
            <Badge tone="neutral">Day 23</Badge>
          </motion.span>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <motion.span {...pop(0, 1.6)} className="flex -space-x-4">
            <Avatar src={null} name="Maya" />
            <Avatar src={null} name="Leo" />
          </motion.span>
          <motion.span {...pop(1, 1.6)} className="flex gap-2">
            <Seal name="Maya" partner={false} />
            <Seal name="Leo" partner />
          </motion.span>
          <motion.span {...pop(2, 1.6)}>
            <CategoryPill cat={categoryFor("Food")} />
          </motion.span>
          <motion.span {...pop(3, 1.6)}>
            <CategoryPill cat={categoryFor("Emotional")} />
          </motion.span>
          <motion.span {...pop(4, 1.6)}>
            <CategoryPill cat={categoryFor("Activity")} />
          </motion.span>
        </div>
      </motion.section>
    </Lesson>
  );
}

// ---------- 5. Accessibility ----------
function A11yCell({ i, title, children }: { i: number; title: string; children: ReactNode }) {
  return (
    <motion.section {...pop(i, 0.5, 0.15)} className={`${surface} p-5 flex flex-col`}>
      <p className="text-sm text-neutral-400">{title}</p>
      <div className="flex-1 mt-4 flex items-center">{children}</div>
    </motion.section>
  );
}
export function Lesson5() {
  // the keyboard focus moves between the two buttons, as if someone were pressing Tab
  const tick = useTicker(1200);
  const focused = tick % 2;
  const ring = "ring-2 ring-rose-400/50 ring-offset-2 ring-offset-neutral-900";
  return (
    <Lesson n={5} sub="Visible focus states, labels a screen reader can read, reduced-motion support, and never relying on color alone.">
      <div className="w-full grid grid-cols-2 gap-4">
        <A11yCell i={0} title="Focus you can see">
          <div className="flex gap-3">
            <span className={`${primaryButton.replace(focusRing, "")} ${focused === 0 ? ring : ""}`}>Answer</span>
            <span className={`${secondaryButton.replace(focusRing, "")} ${focused === 1 ? ring : ""}`}>Skip</span>
          </div>
        </A11yCell>
        <A11yCell i={1} title="A label on every icon">
          <div className="flex items-center gap-4">
            <span className="w-10 h-10 rounded-lg flex items-center justify-center text-neutral-400 border border-neutral-800">
              <X className="w-5 h-5" />
            </span>
            <code className="font-mono text-sm text-neutral-200">aria-label="Close"</code>
          </div>
        </A11yCell>
        <A11yCell i={2} title="Motion that respects the setting">
          <p className="text-neutral-200">
            <code className="font-mono text-sm text-rose-400">prefers-reduced-motion</code>
            <br />
            turns the animations off
          </p>
        </A11yCell>
        <A11yCell i={3} title="Never color alone">
          <p className="text-neutral-200">
            Read the <span className={textLink}>privacy policy</span>: links are underlined, not just rose.
          </p>
        </A11yCell>
      </div>
    </Lesson>
  );
}

// ---------- 6. Privacy ----------
export function Lesson6({ step }: { step: number }) {
  const on = step >= 1;
  return (
    <Lesson n={6} sub="Cycle tracking is sensitive data. Consent, clear policies and sharing that each partner controls are non-negotiable.">
      <div className="w-full space-y-4">
        <motion.section {...pop(0, 0.5)} className={`${surface} p-6`}>
          <CardHeader icon={<Activity className={iconClass} />} title="Maya's cycle" badge={<Badge tone="neutral">Day 23</Badge>} />
          <div className={`${inset} mt-4 flex items-center justify-between gap-4`}>
            <span className="text-white font-medium">Share my cycle with Leo</span>
            <span className={`relative w-12 h-7 rounded-full transition-colors duration-300 ${on ? "bg-rose-500" : "bg-neutral-700"}`}>
              <motion.span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-white" initial={false} animate={{ x: on ? 20 : 0 }} transition={SNAP} />
            </span>
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-neutral-400">
            {on ? <Eye className="w-4 h-4 text-rose-400" /> : <EyeOff className="w-4 h-4 text-neutral-400" />}
            {on ? (
              <span>
                <span className="text-rose-400 font-semibold">Leo</span> sees this too
              </span>
            ) : (
              <span>Only you can see this</span>
            )}
          </p>
        </motion.section>
        <motion.div {...pop(1, 0.5)} className="grid grid-cols-3 gap-4">
          {[
            ["Privacy policy", "What's collected and why"],
            ["Cookie policy", "Every item, with consent"],
            ["Analytics", "Cookieless, page paths only"],
          ].map(([t, s]) => (
            <div key={t} className={inset}>
              <p className="text-white font-medium">{t}</p>
              <p className="text-sm text-neutral-400 mt-0.5">{s}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </Lesson>
  );
}

// ---------- 7. Realistic scenarios ----------
const SCENARIOS: { id: string; title: string; line: ReactNode; badge: ReactNode }[] = [
  {
    id: "default",
    title: "Good evening, Maya",
    line: (
      <>
        <span className="text-white font-medium tabular-nums">312 days</span> with <span className="text-rose-400 font-semibold">Leo</span>
      </>
    ),
    badge: <Badge tone="rose">Your turn</Badge>,
  },
  { id: "empty", title: "Welcome, Maya", line: "Nothing here yet. Write your first letter.", badge: <Badge tone="neutral">New account</Badge> },
  { id: "returning", title: "Welcome back, Maya", line: "Leo wrote 3 letters while you were away.", badge: <Badge tone="rose">3 new</Badge> },
  { id: "unpaired", title: "Invite your partner", line: "Share your code to start your journal.", badge: <Badge tone="neutral">Not paired</Badge> },
];
export function Lesson7() {
  const tick = useTicker(1700);
  const sc = SCENARIOS[tick % SCENARIOS.length];
  return (
    <Lesson n={7} sub="A mocked preview of the real app let me check every screen as a new, returning or unpaired user, without touching production data.">
      <div className="w-full">
        <motion.div {...pop(0, 0.5)} className="flex items-center gap-2">
          <span className="font-mono text-sm text-neutral-400 mr-1">?scenario=</span>
          {SCENARIOS.map((s) => (
            <span key={s.id} className={`relative px-4 py-2 rounded-full border text-sm whitespace-nowrap ${s.id === sc.id ? "text-white border-transparent" : "text-neutral-400 border-neutral-800"}`}>
              {s.id === sc.id && <motion.span layoutId="scenario-pill" className="absolute inset-0 rounded-full bg-neutral-800 border border-neutral-700" transition={SNAP} />}
              <span className="relative font-mono">{s.id}</span>
            </span>
          ))}
        </motion.div>
        <motion.section {...pop(1, 0.5)} className={`${surface} mt-5 p-6 h-[7.5rem] flex items-center gap-5 overflow-hidden`}>
          <div className="flex -space-x-4">
            <Avatar src={null} name="Maya" />
            {sc.id === "unpaired" ? <Avatar src={null} name="?" dashed /> : <Avatar src={null} name="Leo" />}
          </div>
          <AnimatePresence mode="wait">
            <motion.div key={sc.id} className="min-w-0 flex-1" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.2 }}>
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-2xl font-bold text-white">{sc.title}</h1>
                {sc.badge}
              </div>
              <p className="text-neutral-400 text-sm mt-1">{sc.line}</p>
            </motion.div>
          </AnimatePresence>
        </motion.section>
        <motion.p {...pop(2, 0.5)} className="mt-4 text-sm text-neutral-400">
          Supabase and the backend faked, the app itself untouched
        </motion.p>
      </div>
    </Lesson>
  );
}

// ---------- 8. The launch ----------
const TIMELINE = ["Your", "relationship", "lives", "in", "five", "apps."];
export function Lesson8() {
  const print = usePrint();
  return (
    <Lesson n={8} sub="The launch video was built in code with Remotion, voiced by an open-source model running on my laptop, with music generated in code. Total cost: $0.">
      <div className="w-full min-w-0 grid grid-cols-[14rem_minmax(0,1fr)] gap-5 items-center">
        <motion.div {...pop(0, 0.4)} className="relative aspect-[4/5] rounded-2xl bg-[#09090b] border border-neutral-800 overflow-hidden flex flex-col items-center justify-center p-6 text-center">
          <p className="text-[1.15rem] font-bold leading-tight tracking-tight text-white">
            Your relationship lives in <span className="text-rose-400">five</span> apps.
          </p>
          <div className="mt-4 w-[70%] space-y-2">
            <div className="h-6 rounded-lg bg-neutral-900 border border-neutral-800 -rotate-3" />
            <div className="h-6 rounded-lg bg-neutral-900 border border-neutral-800 rotate-2" />
          </div>
          <span className="absolute bottom-3 inset-x-0 text-center text-xs text-neutral-400 tabular-nums">1080 × 1350 · 60fps</span>
        </motion.div>
        <div className="space-y-4">
          <motion.section {...pop(1, 0.6)} className={`${surface} p-5`}>
            <p className="text-sm text-neutral-400">Every cut lands on a word the voice says</p>
            <div className="relative mt-3 flex flex-wrap gap-1.5">
              {TIMELINE.map((w, i) => (
                <span key={i} className={`px-2 py-1 rounded-md text-sm ${w === "five" ? "bg-rose-500/10 border border-rose-400/20 text-rose-400" : "bg-neutral-800/60 text-neutral-200"}`}>
                  {w}
                </span>
              ))}
              {!print && (
                <motion.span
                  className="absolute -top-1 -bottom-1 w-0.5 bg-rose-400"
                  animate={{ left: ["0%", "100%"] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "linear", delay: 1 }}
                />
              )}
            </div>
          </motion.section>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["Remotion", "Video as React code"],
              ["Kokoro", "Free voice, runs locally"],
              ["Music", "Generated in code"],
              ["Cost", "$0"],
            ].map(([t, s], i) => (
              <motion.div key={t} {...pop(i, 0.9, 0.1)} className={inset}>
                <p className="text-white font-medium">{t}</p>
                <p className="text-sm text-neutral-400 mt-0.5">{s}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Lesson>
  );
}

// ---------- The recap ----------
// The last lesson's title glides into its place in the list (they share a layoutId)
export function Recap() {
  return (
    <div className="absolute inset-0 px-[5rem] flex flex-col justify-center">
      <h2 className="text-[4rem] font-bold leading-none tracking-tight text-white">
        <Words text="Constraints drive creativity." hot={["creativity."]} delay={0.6} stagger={0.1} />
      </h2>
      <ol className="mt-10 grid grid-cols-2 gap-x-10 gap-y-4">
        {LESSONS.map((l, i) => (
          <motion.li key={l.title} className="flex items-baseline gap-4" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={snap(i === 7 ? 0 : 0.1 + i * 0.05)}>
            <span className="text-[1rem] text-neutral-400 tabular-nums w-5 shrink-0">{i + 1}</span>
            <motion.span layoutId={`lesson-${i + 1}`} className="text-[1.35rem] font-semibold text-neutral-200 leading-snug" transition={GLIDE}>
              {l.title}
            </motion.span>
          </motion.li>
        ))}
      </ol>
      <Pop delay={1.4} className="mt-12 text-[1.5rem] text-neutral-400">
        Having no budget pushed me to build, and building pushed me to learn.
      </Pop>
    </div>
  );
}

// ---------- The close ----------
const URL = "https://duove.vercel.app";

// A QR code to the app, drawn offline: dark modules on a light card so every phone camera reads it
function QR() {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(URL, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0a0a0a", light: "#00000000" } }).then(setSvg);
  }, []);
  return <div className="w-full aspect-square [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: svg }} />;
}

export function Close() {
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-[7rem]">
      <div className="flex flex-col items-start">
        <motion.img layoutId="logo" src={logo} alt="" className="w-[6.5rem] h-[6.5rem]" initial={{ scale: 0, rotate: -35 }} animate={{ scale: 1, rotate: 0 }} transition={snap(0.1)} />
        <motion.h1 className="mt-6 text-[5.5rem] font-bold tracking-tight leading-none shine" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={snap(0.25)}>
          Duove
        </motion.h1>
        <Pop delay={0.5} className="mt-4 text-[1.75rem] text-neutral-400">
          A shared journal for two
        </Pop>
        <Pop delay={0.75} className="mt-10">
          <span className="inline-flex items-center justify-center px-8 py-4 bg-rose-500 text-white rounded-2xl text-[1.6rem] font-semibold">Start yours today</span>
        </Pop>
        <Pop delay={1} className="mt-10 text-[1rem] text-neutral-400">
          Jed Somera · linkedin.com/in/jed-somera · github.com/takezo06
        </Pop>
      </div>
      <motion.div className="flex flex-col items-center" initial={{ opacity: 0, rotateY: 30, scale: 0.9 }} animate={{ opacity: 1, rotateY: 0, scale: 1 }} transition={snap(0.6)}>
        <div className="w-[17rem] p-6 rounded-3xl bg-neutral-100">
          <QR />
        </div>
        <p className="mt-5 text-[1.5rem] font-medium text-neutral-200">duove.vercel.app</p>
      </motion.div>
    </div>
  );
}
