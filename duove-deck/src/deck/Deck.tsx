import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, MotionConfig, motion, type Variants } from "motion/react";
import type { Enter, Pos, Slide } from "./types";
import { EASE } from "./motion";

export const CHANNEL = "duove-deck";

export type Message =
  | { type: "pos"; pos: Pos; black: boolean }
  | { type: "go"; pos: Pos }
  | { type: "nav"; d: 1 | -1 }
  | { type: "black" }
  | { type: "hello" };

// The next and previous position: through a slide's steps, then on to the next slide.
// Going back lands on the previous slide's last step, like PowerPoint.
export function step(slides: Slide[], p: Pos, d: 1 | -1): Pos {
  if (d === 1) {
    if (p.k < slides[p.s].steps - 1) return { s: p.s, k: p.k + 1 };
    return p.s < slides.length - 1 ? { s: p.s + 1, k: 0 } : p;
  }
  if (p.k > 0) return { s: p.s, k: p.k - 1 };
  return p.s > 0 ? { s: p.s - 1, k: slides[p.s - 1].steps - 1 } : p;
}

// #4.2 is slide 4, step 2 (both from 1), so a reload keeps your place
function fromHash(slides: Slide[]): Pos {
  const m = location.hash.match(/^#(\d+)(?:\.(\d+))?$/);
  if (!m) return { s: 0, k: 0 };
  const s = Math.min(slides.length - 1, Math.max(0, Number(m[1]) - 1));
  const k = Math.min(slides[s].steps - 1, Math.max(0, Number(m[2] ?? 1) - 1));
  return { s, k };
}

// The 16:9 canvas with the video's background behind the content
export function Canvas({ children }: { children: ReactNode }) {
  return (
    <div className="canvas font-sans">
      <div aria-hidden className="bg-dots" />
      <div aria-hidden className="bg-light" />
      {children}
    </div>
  );
}

// The whip-pan's motion blur: horizontal only, as in the video
export function WhipBlur() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <filter id="whip-blur" x="-20%" y="0" width="140%" height="100%">
        <feGaussianBlur stdDeviation="40 0" />
      </filter>
    </svg>
  );
}

type Custom = { dir: 1 | -1; enter: Enter };

const variantsFor = (exitMs = 0): Variants => ({
  initial: ({ dir, enter }: Custom) =>
    enter === "whip" ? { x: `${dir * 100}%`, opacity: 1, filter: "url(#whip-blur)" } : { opacity: 0 },
  show: ({ enter }: Custom) => ({
    x: 0,
    opacity: 1,
    transition: enter === "whip" ? { duration: 0.6, ease: EASE } : { duration: 0.45, ease: "easeOut" },
    transitionEnd: { filter: "none" },
  }),
  // a slide leaves the way the next one arrives
  // (a slide with its own exit, like the shatter, stays up for exitMs while it plays)
  exit: ({ dir, enter }: Custom) =>
    enter === "whip" && !exitMs
      ? { x: `${-dir * 100}%`, filter: "url(#whip-blur)", transition: { duration: 0.6, ease: EASE } }
      : { opacity: 0, transition: { duration: 0.35, ease: "easeIn", delay: exitMs / 1000 } },
});

export function Deck({ slides }: { slides: Slide[] }) {
  const [pos, setPos] = useState<Pos>(() => fromHash(slides));
  const [dir, setDir] = useState<1 | -1>(1);
  const [black, setBlack] = useState(false);
  const channel = useRef<BroadcastChannel | null>(null);

  const posRef = useRef(pos);
  const blackRef = useRef(black);
  const go = useCallback((next: Pos) => {
    const cur = posRef.current;
    setDir(next.s > cur.s || (next.s === cur.s && next.k >= cur.k) ? 1 : -1);
    posRef.current = next;
    setPos(next);
  }, []);
  const nav = useCallback((d: 1 | -1) => go(step(slides, posRef.current, d)), [go, slides]);

  // keyboard and clickers (they send arrows or Page Up/Down)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) nav(1);
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) nav(-1);
      else if (e.key === "Home") go({ s: 0, k: 0 });
      else if (e.key === "End") go({ s: slides.length - 1, k: slides[slides.length - 1].steps - 1 });
      else if (e.key === "f" || e.key === "F") {
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen().catch(() => {});
      } else if (e.key === "b" || e.key === "B" || e.key === ".") setBlack((b) => !b);
      else if (e.key === "p" || e.key === "P") window.open(`${location.pathname}?presenter${location.hash}`, "duove-presenter", "width=1100,height=720");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nav, go, slides]);

  // the presenter window drives this one, and hears where it is
  useEffect(() => {
    const ch = new BroadcastChannel(CHANNEL);
    channel.current = ch;
    ch.onmessage = (e: MessageEvent<Message>) => {
      const m = e.data;
      if (m.type === "nav") nav(m.d);
      else if (m.type === "go") go(m.pos);
      else if (m.type === "black") setBlack((b) => !b);
      else if (m.type === "hello") ch.postMessage({ type: "pos", pos: posRef.current, black: blackRef.current } satisfies Message);
    };
    return () => ch.close();
  }, [nav, go]);

  useEffect(() => {
    posRef.current = pos;
    blackRef.current = black;
    history.replaceState(null, "", `#${pos.s + 1}${slides[pos.s].steps > 1 ? `.${pos.k + 1}` : ""}`);
    channel.current?.postMessage({ type: "pos", pos, black } satisfies Message);
  }, [pos, black, slides]);

  const slide = slides[pos.s];
  const custom: Custom = { dir, enter: slide.enter };

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-screen h-screen flex items-center justify-center bg-black select-none" onClick={() => nav(1)} onContextMenu={(e) => { e.preventDefault(); nav(-1); }}>
        <WhipBlur />
        <Canvas>
          <LayoutGroup>
            <AnimatePresence custom={custom} initial={false}>
              <motion.div
                key={slide.id}
                custom={custom}
                variants={variantsFor(slide.exitMs)}
                initial="initial"
                animate="show"
                exit="exit"
                className="absolute inset-0"
              >
                <SlideBody slide={slide} step={pos.k} />
              </motion.div>
            </AnimatePresence>
          </LayoutGroup>
          <motion.div className="absolute inset-0 bg-black z-50 pointer-events-none" initial={false} animate={{ opacity: black ? 1 : 0 }} transition={{ duration: 0.3 }} />
        </Canvas>
      </div>
    </MotionConfig>
  );
}

function SlideBody({ slide, step }: { slide: Slide; step: number }) {
  const R = slide.Render;
  return <R step={step} />;
}
