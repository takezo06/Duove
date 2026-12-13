import { useMemo } from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SNAP, f, type Word } from "../timing";

type Page = { words: { text: string; start: number; end: number }[]; start: number; end: number };

// Most people watch with the sound off, so the voice is written out word by word.
// A page is up to 4 words, broken early at a pause; each word pops in as it is said and the
// word being said is rose. `from`..`to` (frames) is where captions show: the hook and the
// outro already put their words on screen as big type.
export function Captions({ words, from, to }: { words: Word[]; from: number; to: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pages = useMemo(() => {
    const out: Page[] = [];
    let cur: Page | null = null;
    words.forEach((w, i) => {
      const start = f(w.start);
      const end = f(w.end);
      const gap = i > 0 ? w.start - words[i - 1].end : 0;
      if (!cur || cur.words.length >= 4 || gap > 0.22) {
        cur = { words: [], start, end };
        out.push(cur);
      }
      cur.words.push({ text: w.word, start, end });
      cur.end = end;
    });
    return out;
  }, [words]);

  if (frame < from || frame >= to) return null;
  const page = [...pages].reverse().find((p) => p.start <= frame && frame < p.end + 24 && p.start >= from - 2);
  if (!page) return null;

  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1150, height: 140 }} className="flex items-center justify-center">
      <p className="text-center text-[46px] font-bold leading-tight tracking-tight">
        {page.words.map((w, i) => {
          const s = spring({ frame: frame - w.start, fps, config: SNAP });
          const said = frame >= w.start;
          const current = said && (frame < w.end || i === page.words.length - 1);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: "0.28em",
                opacity: said ? Math.min(1, s * 1.4) : 0,
                transform: `translateY(${(1 - s) * 18}px) scale(${0.9 + s * 0.1})`,
              }}
              className={current ? "text-rose-400" : "text-white"}
            >
              {w.text}
            </span>
          );
        })}
      </p>
    </div>
  );
}
