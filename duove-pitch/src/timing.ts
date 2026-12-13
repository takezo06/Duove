import { createContext, useContext } from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const FPS = 60;
export const WIDTH = 1080;
export const HEIGHT = 1350;
// How long the logo holds after the last word
export const OUTRO_HOLD = 1.6;

export type Word = { word: string; start: number; end: number };
export type Timeline = { duration: number; words: Word[] };

// Seconds to a frame on the 60fps timeline
export const f = (s: number) => Math.round(s * FPS);

// The spring every reveal uses: fast, with a little overshoot
export const SNAP = { damping: 14, stiffness: 200, mass: 0.8 } as const;
// The ease for moves that must not bounce (whip-pan, camera)
export const EASE = Easing.bezier(0.65, 0, 0.35, 1);

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

export type Cue = { start: number; end: number };

// Every moment the picture syncs to, as frames, found by the word the voice says there.
// `after` is a word index: the search starts past it, since some words come back ("letter", "question", "Duove").
export function buildCues(t: Timeline) {
  const words = t.words.map((w) => ({ ...w, key: norm(w.word) }));
  const at = (text: string, after = -1): Cue & { index: number } => {
    for (let i = after + 1; i < words.length; i++) {
      if (words[i].key.startsWith(norm(text))) return { start: f(words[i].start), end: f(words[i].end), index: i };
    }
    throw new Error(`No word "${text}" after #${after} in voiceover-timestamps.json`);
  };

  // where each beat starts
  const duove = at("duove");
  const answer = at("answer", duove.index);
  const research = at("research", answer.index);
  const duove2 = at("duove", research.index);
  const none = at("none");

  const cues = {
    five: at("five"),
    apps: at("apps"),
    some: at("some"),
    none,
    drawer: at("letter", none.index),
    asked: at("question", none.index),
    duove,
    together: at("together", duove.index),
    write: at("write", duove.index),
    letter: at("letter", duove.index),
    attach: at("attach", duove.index),
    song: at("song", duove.index),
    photo: at("tuck", duove.index),
    seal: at("seal", duove.index),
    flowers: at("flowers", duove.index),
    arrives: at("arrives", duove.index),
    mail: at("mail", duove.index),
    answer,
    question: at("question", answer.index),
    hidden: at("hidden", answer.index),
    reply: at("reply", answer.index),
    understand: at("understand", answer.index),
    cycle: at("cycle", answer.index),
    share: at("share", answer.index),
    craving: at("craving", answer.index),
    takeout: at("takeout", answer.index),
    hug: at("hug", answer.index),
    research,
    small: at("small", research.index),
    rituals: at("rituals", research.index),
    stronger: at("stronger", research.index),
    couples: at("couples", research.index),
    duove2,
    shared: at("shared", duove2.index),
    start: at("start", duove2.index),
    today: at("today", duove2.index),
    // the hook headline, word by word, up to "none" (the cards say the rest), split where the sentence ends
    hookWords: words.slice(0, none.index + 1).map((w) => ({ word: w.word, start: f(w.start) })),
    hookBreak: at("some").index,
  };

  // Scene changes land a few frames before the word, so the picture arrives with the syllable
  const shatter = duove.start - 6;
  const click = cues.write.start - 4;
  const whip = answer.start - 12;
  const collapse = research.start - 8;
  const end = f(t.duration + OUTRO_HOLD);

  return {
    ...cues,
    shatter,
    click,
    whip,
    collapse,
    end,
    whooshes: [shatter, cues.arrives.start - 6, whip, collapse, duove2.start - 4],
    clicks: [click],
  };
}

export type Cues = ReturnType<typeof buildCues>;
export const CuesContext = createContext<Cues | null>(null);
export const useCues = () => {
  const c = useContext(CuesContext);
  if (!c) throw new Error("useCues outside LaunchPitch");
  return c;
};

// A spring that starts at `from` (a global frame); 0 before it
export function useSnap(from: number, config: Partial<typeof SNAP> = {}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - from, fps, config: { ...SNAP, ...config } });
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// 0 → 1 between two frames on the no-bounce ease
export function ease(frame: number, a: number, b: number) {
  return interpolate(frame, [a, b], [0, 1], { easing: EASE, extrapolateLeft: "clamp", extrapolateRight: "clamp" });
}
