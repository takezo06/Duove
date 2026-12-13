import { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";
import "./index.css";
import { Captions } from "./components/Captions";
import { Background } from "./components/Stage";
import { BentoScene } from "./scenes/Bento";
import { Hook } from "./scenes/Hook";
import { LetterScene } from "./scenes/Letter";
import { Outro } from "./scenes/Outro";
import { CuesContext, buildCues, ease, f, type Timeline } from "./timing";

// Duove's UI uses the system sans; Inter stands in for it so the render looks the same on every machine
const { fontFamily } = loadFont("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });

export type LaunchPitchProps = {
  timeline: Timeline;
  sfx: { whoosh: boolean; click: boolean };
};

const WHIP_FRAMES = 16;

export function LaunchPitch({ timeline, sfx }: LaunchPitchProps) {
  const frame = useCurrentFrame();
  const c = useMemo(() => buildCues(timeline), [timeline]);

  // the whip-pan: one shared progress, so the letter leaves exactly as the bento arrives
  const whip = ease(frame, c.whip, c.whip + WHIP_FRAMES);
  const blur = Math.sin(whip * Math.PI) * 46;

  // the music sits low under the voice, then comes up for the logo once the voice is done
  const voiceEnd = f(timeline.duration);
  const music = (fr: number) =>
    interpolate(fr, [0, 20, voiceEnd - 10, voiceEnd + 30, c.end - 50, c.end], [0, 0.16, 0.16, 0.34, 0.34, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  return (
    <CuesContext.Provider value={c}>
      <AbsoluteFill style={{ fontFamily, backgroundColor: "#09090b" }}>
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id="whip-blur" x="-20%" y="0" width="140%" height="100%">
            <feGaussianBlur stdDeviation={`${blur} 0`} />
          </filter>
        </svg>

        <Background />
        <Hook />
        <LetterScene whip={whip} />
        <BentoScene whip={whip} />
        <Outro />
        <Captions words={timeline.words} from={c.duove.start - 2} to={c.collapse} />

        <Audio src={staticFile("voiceover.mp3")} />
        <Audio src={staticFile("music.mp3")} volume={music} />
        {sfx.whoosh &&
          c.whooshes.map((at) => (
            <Sequence key={`w${at}`} from={Math.max(0, at - 8)} durationInFrames={90}>
              <Audio src={staticFile("sfx/whoosh.mp3")} volume={0.5} />
            </Sequence>
          ))}
        {sfx.click &&
          c.clicks.map((at) => (
            <Sequence key={`c${at}`} from={at} durationInFrames={40}>
              <Audio src={staticFile("sfx/click.mp3")} volume={0.7} />
            </Sequence>
          ))}
      </AbsoluteFill>
    </CuesContext.Provider>
  );
}
