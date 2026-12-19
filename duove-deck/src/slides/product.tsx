import { useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { Activity, ArrowRight, Check, Eye, Flower2, ImageIcon, Mails, MessageCircleQuestion, Music, Pizza, Play } from "lucide-react";
import { Avatar, Badge, CardHeader, Seal, iconClass, inset, primaryButton, surface } from "@app/components/Card";
import { Bouquet } from "@app/components/flowers/Bouquet";
import { FlowerIcon } from "@app/components/flowers/FlowerArt";
import { Polaroid } from "@app/components/flowers/Polaroid";
import { countLabel, counts, type Bouquet as BouquetValue, type FlowerId } from "@app/lib/bouquet";
import { categoryFor } from "@app/lib/cravingCategories";
// the photo the app's mock preview tucks into letters
import photo from "../../../frontend/preview/mocks/letter-photo.svg";
import { Cursor, Side, Source, Words } from "../deck/parts";
import { GLIDE, SNAP, snap, usePrint, useProgress } from "../deck/motion";

// ---------- 5. The dashboard ----------

// A dashboard tile as BentoGrid draws it (a card with header, body and an action row), fixed height
function Tile({ icon, title, badge, action, children }: { icon: ReactNode; title: string; badge?: ReactNode; action: string; children: ReactNode }) {
  return (
    <div className={`${surface} p-6 flex flex-col h-[13rem]`}>
      <CardHeader icon={icon} title={title} badge={badge} />
      <div className="flex-1 mt-4">{children}</div>
      <span className="mt-5 pt-4 border-t border-neutral-800 flex items-center justify-between text-sm font-medium text-neutral-400">
        {action}
        <ArrowRight className="w-4 h-4" aria-hidden />
      </span>
    </div>
  );
}

// "Duove brings it together." The dashboard rises into place, tile by tile. On the click a cursor comes in and
// clicks Love letters; on the next slide that tile opens into the letter (they share a layoutId).
export function Dashboard({ step }: { step: number }) {
  const tile = (i: number, node: ReactNode, className?: string) => (
    <motion.div className={className} initial={{ opacity: 0, y: 40, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={snap(0.25 + i * 0.07)}>
      {node}
    </motion.div>
  );
  return (
    <>
      <Side title="Duove brings it together." hot={["together."]} sub="Letters, a daily question, the cycle and cravings, on one dashboard for the two of you." />
      <div className="absolute left-[39rem] top-[5rem] w-[37.5rem] [perspective:50rem]">
        <motion.div style={{ transformOrigin: "50% 60%" }} initial={{ y: 160, z: -900, rotateX: 32, opacity: 0 }} animate={{ y: 0, z: 0, rotateX: 0, opacity: 1 }} transition={GLIDE}>
          <div className="grid grid-cols-2 gap-4">
            {tile(
              0,
              <section className={`${surface} p-6 h-[7rem] flex items-center gap-5`}>
                <div className="flex -space-x-4">
                  <Avatar src={null} name="Maya" />
                  <Avatar src={null} name="Leo" />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-2xl font-bold text-white">Good evening, Maya</h1>
                  <p className="text-neutral-400 text-sm mt-1">
                    Sunday, 13 December · <span className="text-white font-medium tabular-nums">312 days</span> with <span className="text-rose-400 font-semibold">Leo</span>
                  </p>
                </div>
              </section>,
              "col-span-2",
            )}
            {tile(
              1,
              <Tile icon={<MessageCircleQuestion className={iconClass} />} title="Daily question" badge={<Badge tone="rose">Your turn</Badge>} action="Answer now">
                <p className="text-lg font-semibold text-white leading-snug line-clamp-2">What made you smile today?</p>
              </Tile>,
            )}
            {tile(
              2,
              <Tile icon={<Activity className={iconClass} />} title="Cycle" badge={<Badge tone="neutral">Day 23</Badge>} action="Open tracker">
                <p className="flex items-center gap-2 text-lg font-semibold text-white leading-snug">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-300" />
                  Luteal phase
                </p>
                <p className="text-sm text-neutral-400 mt-1">Period in 5 days</p>
              </Tile>,
            )}
            {tile(
              3,
              <motion.div layoutId="letter-card" className="relative rounded-2xl" transition={GLIDE}>
                {step >= 1 && (
                  <motion.span
                    className="absolute -inset-1 rounded-[1.2rem] ring-2 ring-rose-400/50 pointer-events-none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.9, duration: 0.15 }}
                  />
                )}
                <Tile icon={<Mails className={iconClass} />} title="Love letters" action="Write a letter">
                  <p className="text-lg font-semibold text-white leading-snug line-clamp-2">“You make Mondays easy”</p>
                  <p className="text-sm text-neutral-400 mt-1">
                    from <span className="text-rose-400 font-semibold">Leo</span>
                  </p>
                </Tile>
              </motion.div>,
            )}
            {tile(
              4,
              <Tile icon={<Pizza className={iconClass} />} title="Cravings" badge={<Badge tone="rose">2 open</Badge>} action="See all cravings">
                <ul className="space-y-2">
                  {[
                    { cat: "Food", text: "Mango sticky rice" },
                    { cat: "Activity", text: "Movie night, your pick" },
                  ].map((c) => {
                    const cat = categoryFor(c.cat);
                    return (
                      <li key={c.text} className="flex items-start gap-2.5 text-neutral-200 leading-snug">
                        <cat.icon className={`w-4 h-4 mt-0.5 shrink-0 ${cat.iconColor}`} />
                        <span className="line-clamp-1">{c.text}</span>
                      </li>
                    );
                  })}
                </ul>
              </Tile>,
            )}
          </div>
        </motion.div>
      </div>
      {step >= 1 && <Cursor from={{ x: "74rem", y: "47rem" }} to={{ x: "49rem", y: "34.2rem" }} delay={0.05} clickAt={0.9} />}
    </>
  );
}

// ---------- 6. The letter ----------

const STEMS: FlowerId[] = ["garden-rose", "peony", "garden-rose", "ranunculus", "sweet-pea", "garden-rose", "babys-breath"];
const BOUQUET: BouquetValue = { v: 1, stems: STEMS, wrap: "wine", seed: 20261213 };
const HEADING = "For the quiet mornings";
const MESSAGE = "Thank you for the tea you leave by my laptop every morning. I notice, every single time.";

// The postage stamp in a letter's corner (LetterReader's Stamp): yours, so neutral
function Stamp() {
  return (
    <div className="w-14 h-16 shrink-0 -rotate-3 rounded-lg flex flex-col items-center justify-center outline-2 outline-dashed [outline-offset:-5px] bg-neutral-800 text-neutral-200 outline-neutral-600">
      <span className="text-xl font-bold leading-none">M</span>
      <span className="mt-1 text-xs font-medium tabular-nums">13 Dec</span>
    </div>
  );
}

// A part of the letter that takes no room until it arrives, then opens to its height
function Grow({ show, children, className = "" }: { show: boolean; children: ReactNode; className?: string }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div className={`overflow-hidden ${className}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={GLIDE}>
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const LETTER_STEPS = ["Write a love letter", "Attach your song", "Tuck in a photo", "Seal it with flowers"];

// The steps so far, on the left: done ones step back with a check, the current one is white
function Checklist({ step }: { step: number }) {
  const present = useIsPresent();
  return (
    <motion.ol
      className="absolute left-[5rem] top-[13rem] w-[19rem] flex flex-col gap-5"
      animate={{ opacity: present ? 1 : 0 }}
      transition={{ duration: 0.2 }}
    >
      {LETTER_STEPS.map((t, i) =>
        i > step ? null : (
          <motion.li key={t} className="flex items-center gap-4" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={SNAP}>
            <span className={`w-[2.2rem] h-[2.2rem] shrink-0 rounded-full flex items-center justify-center text-[1rem] font-semibold ${i < step ? "bg-neutral-800 text-neutral-400" : "bg-rose-500 text-white"}`}>
              {i < step ? <Check className="w-[1.1rem] h-[1.1rem]" /> : i + 1}
            </span>
            <span className={`text-[1.75rem] font-semibold leading-tight tracking-tight transition-colors duration-300 ${i < step ? "text-neutral-400" : "text-white"}`}>{t}</span>
          </motion.li>
        ),
      )}
    </motion.ol>
  );
}

const typed = (text: string, p: number) => text.slice(0, Math.round(text.length * p));

// The letter writes itself, then the song, the photo and the bouquet arrive one click at a time.
// When the slide leaves, the letter falls back into the distance.
export function Letter({ step }: { step: number }) {
  // type only when the letter first opens, not when coming back to it
  const fresh = useRef(step === 0).current;
  const head = useProgress(500, 600);
  const body = useProgress(2300, 1150);
  const headP = fresh ? head : 1;
  const bodyP = fresh ? body : 1;
  const stemsP = useProgress(1600, 450, step >= 3);
  const stems = step >= 3 ? Math.max(1, Math.ceil(stemsP * STEMS.length)) : 0;
  const shown: BouquetValue = { ...BOUQUET, stems: STEMS.slice(0, stems) };
  const present = useIsPresent();
  const caret = <span className="inline-block w-0.5 h-5 bg-rose-400 align-middle ml-0.5" />;

  return (
    <>
      <Checklist step={step} />
      <div className="absolute left-[25.5rem] top-[2.25rem] w-[51rem] [perspective:50rem]">
        <motion.div
          style={{ transformOrigin: "50% 20%" }}
          animate={present ? { y: 0, z: 0, rotateX: 0, opacity: 1 } : { y: 220, z: -900, rotateX: 28, opacity: 0 }}
          transition={{ type: "spring", damping: 20, stiffness: 150 }}
        >
          <motion.article layoutId="letter-card" className={`${surface} p-6`} transition={GLIDE}>
            <div className="flex items-start gap-4">
              <Stamp />
              <div className="min-w-0">
                <p className="text-sm text-neutral-400">
                  You to <span className="text-rose-400 font-semibold">Leo</span> · 13 December 2026
                </p>
                <h2 className="mt-1 text-xl font-bold text-white leading-snug min-h-7">
                  {typed(HEADING, headP)}
                  {headP > 0 && headP < 1 && caret}
                </h2>
              </div>
            </div>
            <div className="mt-5 text-neutral-200 leading-relaxed min-h-[7.75rem]">
              <p className="text-rose-400 font-semibold">Leo,</p>
              <p className="mt-2">
                {typed(MESSAGE, bodyP)}
                {bodyP > 0 && bodyP < 1 && caret}
              </p>
              <div className="mt-3 flex flex-col items-end transition-opacity duration-300" style={{ opacity: bodyP >= 1 ? 1 : 0 }}>
                <span className="w-10 h-px bg-rose-400/60" />
                <p className="mt-1 font-semibold text-white">Maya</p>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_1.55fr] gap-6 items-start">
              <Grow show={step >= 1}>
                <div className="mt-5 pt-5 border-t border-neutral-800">
                  <CardHeader icon={<Music className={iconClass} />} title="The song you added" />
                  <div className={`${inset} mt-3 flex items-center gap-4`}>
                    <span className="w-10 h-10 shrink-0 rounded-full bg-rose-500 flex items-center justify-center">
                      <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-white font-medium">Kitchen Song</p>
                      <p className="text-sm text-neutral-400">From Spotify</p>
                      <div className="mt-2 h-1 rounded-full bg-neutral-700 overflow-hidden">
                        <motion.div className="h-full bg-rose-400 rounded-full" initial={{ width: "8%" }} animate={{ width: "64%" }} transition={{ duration: 40, ease: "linear" }} />
                      </div>
                    </div>
                  </div>
                </div>
              </Grow>
              <Grow show={step >= 2}>
                <div className="mt-5 pt-5 border-t border-neutral-800">
                  <CardHeader icon={<Flower2 className={iconClass} />} title="The flowers and photo you sent" />
                  <div className="mt-2 grid grid-cols-2 gap-6 items-center">
                    <Bouquet
                      bouquet={shown}
                      to="Leo"
                      from="Maya"
                      className="w-full aspect-square"
                      tucked={
                        <motion.div initial={{ opacity: 0, y: -90 }} animate={{ opacity: 1, y: 0 }} transition={snap(0.35)}>
                          <Polaroid src={photo} alt="" compact />
                        </motion.div>
                      }
                    />
                    <div>
                      <ul className="space-y-3 min-h-[3rem]">
                        {counts(shown.stems).map(({ id, n }) => (
                          <motion.li key={id} layout className="flex items-center gap-3" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={SNAP}>
                            <FlowerIcon id={id} className="w-8 h-8 shrink-0" />
                            <p className="min-w-0 text-white font-medium">{countLabel(id, n)}</p>
                          </motion.li>
                        ))}
                      </ul>
                      {step >= 3 && (
                        <motion.div className="mt-5" style={{ transformOrigin: "left center" }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={snap(2.2)}>
                          <span className={primaryButton}>
                            <Check className="w-4 h-4" />
                            Sealed and sent
                          </span>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>
              </Grow>
            </div>
          </motion.article>
        </motion.div>
      </div>
    </>
  );
}

// ---------- 7. The envelope ----------

// "It arrives like real mail." The letter as Leo finds it (EnvelopeCard, closed): a wine envelope because it's
// from his partner, Maya's rose wax seal stamping down, the heading and what's inside
export function Envelope() {
  return (
    <>
      <Side title="It arrives like real mail." hot={["mail."]} sub="A sealed envelope, opened when they're ready.">
        <Source claim="Gratitude" cite="Algoe, Gable & Maisel, 2010" delay={0.9} className="mt-8" />
      </Side>
      <motion.div
        className="absolute left-[40rem] top-[9rem] w-[34rem]"
        initial={{ y: "-40rem", rotate: -10, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        transition={{ ...SNAP, delay: 0.25, opacity: { duration: 0.15, delay: 0.25 } }}
      >
        <p className="mb-3 flex items-center gap-2 text-[1rem] text-neutral-400">
          <Mails className="w-[1.1rem] h-[1.1rem] text-rose-400" />
          Leo's letters
        </p>
        <div className="relative w-full aspect-[3/2] rounded-2xl">
          <span className="absolute inset-0 z-10 rounded-2xl border bg-rose-950 border-rose-900" />
          <span className="absolute inset-x-px top-px h-[42%] z-20">
            <span className="absolute inset-0 rounded-t-2xl overflow-hidden">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                <polygon points="0,0 100,0 50,100" className="fill-rose-900" />
                <polyline points="0,0 50,100 100,0" fill="none" vectorEffect="non-scaling-stroke" className="stroke-rose-800" />
              </svg>
            </span>
          </span>
          <motion.span
            className="absolute left-1/2 top-[42%] z-30"
            style={{ x: "-50%", y: "-50%" }}
            initial={{ scale: 4, opacity: 0 }}
            animate={{ scale: 2.2, opacity: 1 }}
            transition={{ type: "spring", damping: 12, stiffness: 260, mass: 0.7, delay: 0.95 }}
          >
            <Seal name="Maya" partner className="ring-4 ring-rose-950" />
          </motion.span>
          <span className="absolute inset-x-0 bottom-0 z-20 p-6">
            <span className="block text-[1.5rem] font-semibold text-white leading-snug">For the quiet mornings</span>
            <span className="mt-2 flex items-center gap-x-3 text-[1rem] text-rose-200/80">
              <span>
                From <span className="text-rose-400 font-medium">Maya</span>
              </span>
              <span>·</span>
              <span>13 Dec</span>
              <span>·</span>
              <Music className="w-[1.1rem] h-[1.1rem]" />
              <span>·</span>
              <Flower2 className="w-[1.1rem] h-[1.1rem]" />
              <span>·</span>
              <ImageIcon className="w-[1.1rem] h-[1.1rem]" />
              <motion.span className="ml-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
                <Badge tone="rose">New</Badge>
              </motion.span>
            </span>
          </span>
        </div>
      </motion.div>
    </>
  );
}

// ---------- 8. The daily rituals ----------

// A bento card with the research behind it in its footer; it lights up while it's being talked about
function BentoCard({ icon, title, badge, cite, active, children }: { icon: ReactNode; title: string; badge?: ReactNode; cite: [string, string]; active: boolean; children: ReactNode }) {
  return (
    <motion.section
      className={`${surface} p-6 flex flex-col`}
      animate={{ opacity: active ? 1 : 0.42, borderColor: active ? "rgba(251,113,133,0.4)" : "rgb(38,38,38)", scale: active ? 1 : 0.97 }}
      transition={SNAP}
    >
      <CardHeader icon={icon} title={title} badge={badge} />
      <div className="flex-1 mt-4">{children}</div>
      <p className="mt-5 pt-4 border-t border-neutral-800 text-sm text-neutral-400">
        <span className="text-neutral-200 font-medium">{cite[0]}</span> · {cite[1]}
      </p>
    </motion.section>
  );
}

// One answer: a dashed slot while they haven't answered, face down (wine, their seal) once they have,
// turned over when both have
function Answer({ who, partner, text, flipped, landed, delay = 0 }: { who: string; partner: boolean; text: string; flipped: boolean; landed: boolean; delay?: number }) {
  const face = "absolute inset-0 rounded-xl [backface-visibility:hidden]";
  // a PDF ignores backface-visibility, so on paper only the side facing up is drawn
  const print = usePrint();
  return (
    <div className="relative h-[5.75rem] [perspective:600px]">
      <div className="absolute inset-0 rounded-xl border-2 border-dashed border-neutral-700 flex items-center justify-center text-sm text-neutral-400">Waiting on {who}</div>
      {landed && (
        <motion.div className="absolute inset-0" initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={snap(delay)}>
          <motion.div className="absolute inset-0 [transform-style:preserve-3d]" initial={false} animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: "spring", damping: 16, stiffness: 160, delay: flipped ? 0.15 : 0 }}>
            {!(print && flipped) && <div className={`${face} bg-rose-950 border border-rose-900 p-1.5`}>
              <div className="h-full rounded-lg border border-rose-900 flex items-center justify-center gap-3">
                <Seal name={who} partner={partner} />
                <span className="text-sm text-rose-200/80">{who} answered</span>
              </div>
            </div>}
            {!(print && !flipped) && <div className={`${face} bg-neutral-800 border border-neutral-700 px-4 py-3 [transform:rotateY(180deg)]`}>
              <p className={`text-sm font-medium ${partner ? "text-rose-400" : "text-neutral-200"}`}>{who}</p>
              <p className="text-white leading-snug mt-1">{text}</p>
            </div>}
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

const CRAVINGS = [
  { cat: "Food", text: "Pad thai takeout" },
  { cat: "Activity", text: "Movie night, your pick" },
  { cat: "Emotional", text: "A long hug after work" },
];

const WEEK = [
  { d: "M", dot: "bg-purple-300" },
  { d: "T", dot: "bg-purple-300" },
  { d: "W", dot: "bg-purple-300", today: true },
  { d: "T", dot: "bg-purple-300" },
  { d: "F", dot: "bg-purple-300" },
  { d: "S", dot: "border-2 border-red-500" },
  { d: "S", dot: "border-2 border-red-500" },
];

const BENTO_LINES: [string, string[]][] = [
  ["Answer one question a day.", ["one"]],
  ["Hidden until you both reply.", ["both"]],
  ["Understand each other's cycle.", ["cycle."]],
  ["Share what you're craving.", ["craving."]],
];

// Whips in from the right. Each card lights up on its own click while the others step back.
// Leaving, the three cards fall back into the distance.
export function Bento({ step }: { step: number }) {
  const present = useIsPresent();
  const [line, hot] = BENTO_LINES[step];
  return (
    <>
      <div className="absolute top-[3.5rem] inset-x-0 text-center text-[3rem] font-bold tracking-tight text-white h-[4rem]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={line} exit={{ opacity: 0, y: -20, transition: { duration: 0.15 } }}>
            <Words text={line} hot={hot} />
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="absolute left-[4rem] right-[4rem] top-[11.5rem] [perspective:50rem]">
        <motion.div
          style={{ transformOrigin: "50% 45%" }}
          animate={present ? { y: 0, z: 0, rotateX: 0, opacity: 1 } : { y: -80, z: -900, rotateX: 22, opacity: 0 }}
          transition={{ type: "spring", damping: 20, stiffness: 120 }}
        >
          <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-4 items-stretch">
            <BentoCard
              icon={<MessageCircleQuestion className={iconClass} />}
              title="Daily question"
              badge={step >= 1 ? <Badge tone="emerald">Both answered</Badge> : <Badge tone="rose">Your turn</Badge>}
              cite={["Opening up", "Laurenceau, Barrett & Rovine, 2005"]}
              active={step <= 1}
            >
              <p className="text-lg font-semibold text-white leading-snug">What's a small thing I do that makes your day?</p>
              <div className="grid gap-3 mt-4">
                <Answer who="Maya" partner={false} text="The tea you leave by my laptop." flipped={step >= 1} landed />
                <Answer who="Leo" partner text="When you send me the sky at sunset." flipped={step >= 1} landed delay={1.1} />
              </div>
            </BentoCard>

            <BentoCard icon={<Activity className={iconClass} />} title="Maya's cycle" badge={<Badge tone="neutral">Day 23</Badge>} cite={["Partner understanding", "Ussher & Perz, 2017"]} active={step === 2}>
              <p className="flex items-center gap-2 text-lg font-semibold text-white leading-snug">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-300" />
                Luteal phase
              </p>
              <p className="text-sm text-neutral-400 mt-1">Period in 5 days</p>
              <div className="mt-3 h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                <motion.div className="h-full rounded-full bg-purple-300" initial={false} animate={{ width: step >= 2 ? "82%" : "0%" }} transition={{ type: "spring", damping: 20, stiffness: 60, delay: 0.2 }} />
              </div>
              <div className="mt-4 grid grid-cols-7 gap-1 text-center">
                {WEEK.map((w, i) => (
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
            </BentoCard>

            <BentoCard
              icon={<Pizza className={iconClass} />}
              title="Cravings"
              badge={<Badge tone="rose">{step >= 3 ? 2 : 3} open</Badge>}
              cite={["Responsive support", "Maisel & Gable, 2009"]}
              active={step === 3}
            >
              <ul className="space-y-3">
                {CRAVINGS.map((cr, i) => {
                  const cat = categoryFor(cr.cat);
                  const done = i === 2 && step >= 3;
                  return (
                    <motion.li
                      key={cr.text}
                      className="flex items-start gap-2.5 leading-snug"
                      initial={false}
                      animate={{ opacity: step >= 3 ? 1 : 0.35, x: 0 }}
                      transition={snap(step >= 3 ? i * 0.12 : 0)}
                    >
                      {done ? (
                        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={snap(1.2)}>
                          <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
                        </motion.span>
                      ) : (
                        <cat.icon className={`w-4 h-4 mt-0.5 shrink-0 ${cat.iconColor}`} />
                      )}
                      <span className={done ? "text-white font-medium" : "text-neutral-200"}>{cr.text}</span>
                    </motion.li>
                  );
                })}
              </ul>
              <motion.p className="mt-4 text-sm text-neutral-400" initial={false} animate={{ opacity: step >= 3 ? 1 : 0 }} transition={{ delay: step >= 3 ? 1.3 : 0 }}>
                <span className="text-rose-400 font-semibold">Leo</span>'s on it
              </motion.p>
            </BentoCard>
          </div>
        </motion.div>
      </div>
    </>
  );
}

// ---------- 9. The research ----------

export function Research() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
      <p className="text-[1.75rem] font-medium text-neutral-400">
        <Words text="Research links these" delay={0.15} />
      </p>
      <p className="mt-3 text-[5rem] font-bold leading-[1.05] tracking-tight text-white">
        <Words text="small rituals" delay={0.45} stagger={0.12} />
      </p>
      <p className="text-[5rem] font-bold leading-[1.05] tracking-tight text-rose-400">
        <Words text="to stronger couples." delay={0.75} stagger={0.12} />
      </p>
      <Source claim="Meta-analysis of 35 studies" cite="Ogolsky & Bowers, 2013" delay={1.3} className="mt-10" />
    </div>
  );
}
