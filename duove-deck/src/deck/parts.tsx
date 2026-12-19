import type { CSSProperties, ReactNode } from "react";
import { motion } from "motion/react";
import { snap } from "./motion";

// A line that lands word by word, each word turning up into place (the video's headline reveal).
// Words in `hot` are rose.
export function Words({ text, hot = [], delay = 0, stagger = 0.07, className = "", style }: { text: string; hot?: string[]; delay?: number; stagger?: number; className?: string; style?: CSSProperties }) {
  const words = text.split(" ");
  const isHot = (w: string) => hot.some((h) => w.toLowerCase().replace(/[^a-z0-9+$]/g, "") === h.toLowerCase());
  return (
    <span className={className} style={{ textWrap: "balance", ...style }}>
      {words.map((w, i) => (
        <motion.span
          key={`${w}-${i}`}
          className={`inline-block ${isHot(w) ? "text-rose-400" : ""}`}
          style={{ marginRight: i < words.length - 1 ? "0.25em" : 0, transformPerspective: 600 }}
          initial={{ opacity: 0, y: "0.6em", rotateX: -70 }}
          animate={{ opacity: 1, y: 0, rotateX: 0 }}
          transition={snap(delay + i * stagger)}
        >
          {w}
        </motion.span>
      ))}
    </span>
  );
}

// Something that pops up into place after `delay` seconds
export function Pop({ delay = 0, y = 24, className = "", style, children }: { delay?: number; y?: number; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <motion.div className={className} style={style} initial={{ opacity: 0, y }} animate={{ opacity: 1, y: 0 }} transition={snap(delay)}>
      {children}
    </motion.div>
  );
}

// The research a feature rests on, in a small line: "Gratitude · Algoe, Gable & Maisel, 2010"
export function Source({ claim, cite, delay = 0, className = "" }: { claim: string; cite: string; delay?: number; className?: string }) {
  return (
    <Pop delay={delay} y={16} className={className}>
      <p className="text-[0.92rem] text-neutral-400">
        <span className="text-neutral-200 font-medium">{claim}</span>
        <span className="mx-3">·</span>
        {cite}
      </p>
    </Pop>
  );
}

// The pointer: a plain arrow that presses down when it clicks, with a rose ring spreading from the tip
export function Cursor({ from, to, delay = 0, clickAt }: { from: { x: string; y: string }; to: { x: string; y: string }; delay?: number; clickAt: number }) {
  return (
    <motion.div
      className="absolute z-40 w-0 h-0"
      initial={{ left: from.x, top: from.y, opacity: 1 }}
      animate={{ left: to.x, top: to.y, opacity: [1, 1, 0] }}
      transition={{
        left: { duration: clickAt - delay, delay, ease: [0.65, 0, 0.35, 1] },
        top: { duration: clickAt - delay, delay, ease: [0.3, 0, 0.35, 1] },
        opacity: { duration: clickAt - delay + 0.7, delay, times: [0, 0.8, 1] },
      }}
    >
      <motion.div
        className="absolute rounded-full border-[0.125rem] border-rose-400/80"
        style={{ left: "-1.667rem", top: "-1.667rem", width: "3.333rem", height: "3.333rem" }}
        initial={{ scale: 0.1, opacity: 0 }}
        animate={{ scale: [0.1, 1], opacity: [1, 0] }}
        transition={{ delay: clickAt, duration: 0.35, ease: "easeOut" }}
      />
      <motion.svg
        width="1.917rem"
        height="1.917rem"
        viewBox="0 0 24 24"
        style={{ transformOrigin: "4px 3px" }}
        animate={{ scale: [1, 0.82, 1] }}
        transition={{ delay: clickAt - 0.06, duration: 0.18 }}
      >
        <path d="M4 3l14 8.2-6.1 1.3 3.6 6.6-2.6 1.4-3.6-6.6L4.8 18z" fill="white" stroke="#171717" strokeWidth={1.4} strokeLinejoin="round" />
      </motion.svg>
    </motion.div>
  );
}

// The left column of a two-column slide: a small line on top, the big statement, a supporting line
export function Side({ kicker, title, hot, sub, className = "", children }: { kicker?: ReactNode; title: string; hot?: string[]; sub?: ReactNode; className?: string; children?: ReactNode }) {
  return (
    <div className={`absolute left-[5rem] top-0 bottom-0 w-[29rem] flex flex-col justify-center ${className}`}>
      {kicker && <Pop className="text-[1rem] text-neutral-400 mb-4">{kicker}</Pop>}
      <h2 className="text-[3rem] font-bold leading-[1.08] tracking-tight text-white">
        <Words key={title} text={title} hot={hot} delay={0.05} />
      </h2>
      {sub && (
        <Pop delay={0.35} className="mt-5 text-[1.17rem] leading-snug text-neutral-400 max-w-[26rem]">
          {sub}
        </Pop>
      )}
      {children}
    </div>
  );
}
