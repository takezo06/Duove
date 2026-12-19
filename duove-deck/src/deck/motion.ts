import { createContext, useContext, useEffect, useState } from "react";
import type { Transition } from "motion/react";

// The launch video's motion, in Framer Motion terms
// The spring every reveal uses: fast, with a little overshoot (the video's SNAP)
export const SNAP: Transition = { type: "spring", damping: 14, stiffness: 200, mass: 0.8 };
// A spring for things that must not bounce (camera moves, morphs)
export const GLIDE: Transition = { type: "spring", damping: 26, stiffness: 170, mass: 1 };
// The ease for whip-pans
export const EASE = [0.65, 0, 0.35, 1] as const;

export const snap = (delay = 0): Transition => ({ ...SNAP, delay });

// True while rendering the PDF: every slide shows its finished state, with nothing left to type or count
export const PrintContext = createContext(false);
export const usePrint = () => useContext(PrintContext);

// Goes from 0 to 1 over `ms` after `delay` ms, restarting when `key` changes. Done at once when printing.
export function useProgress(ms: number, delay = 0, key: unknown = 0) {
  const print = usePrint();
  const [p, setP] = useState(print ? 1 : 0);
  useEffect(() => {
    if (print) return;
    setP(0);
    let raf = 0;
    const t0 = performance.now() + delay;
    const tick = (now: number) => {
      const v = Math.max(0, Math.min(1, (now - t0) / ms));
      setP(v);
      if (v < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ms, delay, key, print]);
  return p;
}

// Counts up by one every `ms` while the slide is on screen (the message badge that keeps rising)
export function useTicker(ms: number) {
  const [n, setN] = useState(0);
  const print = usePrint();
  useEffect(() => {
    if (print) return;
    const id = setInterval(() => setN((v) => v + 1), ms);
    return () => clearInterval(id);
  }, [ms, print]);
  return n;
}
