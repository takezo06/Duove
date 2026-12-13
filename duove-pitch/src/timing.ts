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

// Every moment the picture syncs to, as frames, found by the word the voice says there
export function buildCues(t: Timeline) {
  const words = t.words.map((w) => ({ ...w, key: norm(w.word) }));
  const at = (text: string, nth = 0): Cue & { index: number } => {
    let seen = 0;
    for (let i = 0; i < words.length; i++) {
      if (words[i].key.startsWith(norm(text))) {
        if (seen === nth) return { start: f(words[i].start), end: f(words[i].end), index: i };
        seen++;
      }
    }
    throw new Error(`No word "${text}" (#${nth}) in voiceover-timestamps.json`);
  };

  const duove = at("duove");
  const answer = at("answer");
  const research = at("research");
  const duove2 = at("duove", 1);

  const cues = {
    five: at("five"),
    apps: at("apps"),
    some: at("some"),
    none: at("none"),
    duove,
    together: at("together"),
    write: at("write"),
    letter: at("letter"),
    attach: at("attach"),
    song: at("song"),
    seal: at("seal"),
    flowers: at("flowers"),
    answer,
    question: at("question"),
    understand: at("understand"),
    cycle: at("cycle"),
    share: at("share"),
    craving: at("craving"),
    research,
    small: at("small"),
    rituals: at("rituals"),
    stronger: at("stronger"),
    couples: at("couples"),
    duove2,
    start: at("start"),
    today: at("today"),
    // the hook headline, word by word, split where the sentence ends
    hookWords: words.slice(0, duove.index).map((w) => ({ word: w.word, start: f(w.start) })),
    hookBreak: at("some").index,
  };

  // Scene changes land a few frames before the word, so the picture arrives with the syllable
  const shatter = duove.start - 6;
  const click = cues.write.start - 4;
  const whip = answer.start - 12;
  const collapse = research.start - 8;
  const end = f(t.duration + OUTRO_HOLD);

  return { ...cues, shatter, click, whip, collapse, end, whooshes: [shatter, whip, collapse, duove2.start - 4], clicks: [click] };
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
