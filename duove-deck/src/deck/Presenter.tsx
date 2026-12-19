import { useEffect, useRef, useState } from "react";
import { Badge, secondaryButton, surface } from "@app/components/Card";
import type { Pos, Slide } from "./types";
import { CHANNEL, step, type Message } from "./Deck";

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// The presenter window (press P on the deck): what to say now, what comes next, and a timer.
// It follows the deck and drives it: arrow keys and clickers work here too.
export function Presenter({ slides }: { slides: Slide[] }) {
  const [pos, setPos] = useState<Pos>({ s: 0, k: 0 });
  const [black, setBlack] = useState(false);
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const ch = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    document.documentElement.style.fontSize = "16px";
    document.body.style.overflow = "auto";
    const c = new BroadcastChannel(CHANNEL);
    ch.current = c;
    c.onmessage = (e: MessageEvent<Message>) => {
      if (e.data.type === "pos") {
        const p = e.data.pos;
        setPos(p);
        // the timer starts with the first move past the opening slide, wherever it's made
        if (p.s > 0 || p.k > 0) setStarted((t) => t ?? Date.now());
        setBlack(e.data.black);
      }
    };
    c.postMessage({ type: "hello" } satisfies Message);
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => {
      c.close();
      clearInterval(id);
    };
  }, []);

  const nav = (d: 1 | -1) => {
    setStarted((t) => t ?? Date.now());
    ch.current?.postMessage({ type: "nav", d } satisfies Message);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(e.key)) nav(1);
      else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) nav(-1);
      else if (e.key === "b" || e.key === "B" || e.key === ".") ch.current?.postMessage({ type: "black" } satisfies Message);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const slide = slides[pos.s];
  const note = slide.notes[Math.min(pos.k, slide.notes.length - 1)];
  const nextPos = step(slides, pos, 1);
  const last = nextPos.s === pos.s && nextPos.k === pos.k;
  const next = slides[nextPos.s];
  const nextNote = next.notes[Math.min(nextPos.k, next.notes.length - 1)];
  const totalClicks = slides.reduce((n, s) => n + s.steps, 0);
  const click = slides.slice(0, pos.s).reduce((n, s) => n + s.steps, 0) + pos.k + 1;

  return (
    <div className="min-h-screen bg-neutral-950 text-white p-8 font-sans">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold">{slide.title}</h1>
          <span className="text-neutral-400 tabular-nums">
            Slide {pos.s + 1} of {slides.length}
            {slide.steps > 1 && ` · click ${pos.k + 1} of ${slide.steps}`}
          </span>
          {black && <Badge tone="rose">Screen is black</Badge>}
        </div>
        <div className="flex items-center gap-4">
          <span className="text-2xl font-semibold tabular-nums">{started ? clock(now - started) : "0:00"}</span>
          <button className={secondaryButton} onClick={() => setStarted(Date.now())}>
            Restart timer
          </button>
        </div>
      </header>

      <div className="mt-3 h-1.5 rounded-full bg-neutral-800 overflow-hidden">
        <div className="h-full bg-rose-400 rounded-full transition-all duration-300" style={{ width: `${(click / totalClicks) * 100}%` }} />
      </div>

      <section className={`${surface} mt-6 p-8`}>
        <p className="text-sm text-neutral-400">Say</p>
        <p className="mt-3 text-[1.6rem] leading-relaxed text-white">{note}</p>
      </section>

      <section className="mt-6 rounded-2xl border border-neutral-800 p-6">
        <p className="text-sm text-neutral-400">{last ? "That's the end" : `Next: ${next.title}${next.steps > 1 ? ` (click ${nextPos.k + 1} of ${next.steps})` : ""}`}</p>
        {!last && <p className="mt-2 text-lg leading-relaxed text-neutral-400">{nextNote}</p>}
      </section>

      <footer className="mt-6 flex items-center justify-between text-sm text-neutral-400">
        <span>Arrows, Space or a clicker move the slides · B blacks out the screen</span>
        <div className="flex gap-3">
          <button className={secondaryButton} onClick={() => nav(-1)}>
            Back
          </button>
          <button className={secondaryButton} onClick={() => nav(1)}>
            Next
          </button>
        </div>
      </footer>
    </div>
  );
}
