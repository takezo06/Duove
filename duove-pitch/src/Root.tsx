import { Composition, getStaticFiles, staticFile, type CalculateMetadataFunction } from "remotion";
import { LaunchPitch, type LaunchPitchProps } from "./LaunchPitch";
import { FPS, HEIGHT, OUTRO_HOLD, WIDTH, type Timeline } from "./timing";

// The length comes from the voiceover: its duration plus the logo hold.
// Sound effects play only if their files are in public/sfx/.
const calculateMetadata: CalculateMetadataFunction<LaunchPitchProps> = async ({ props }) => {
  const timeline: Timeline = await fetch(staticFile("voiceover-timestamps.json")).then((r) => r.json());
  const files = new Set(getStaticFiles().map((s) => s.name));
  return {
    durationInFrames: Math.round((timeline.duration + OUTRO_HOLD) * FPS),
    props: { ...props, timeline, sfx: { whoosh: files.has("sfx/whoosh.mp3"), click: files.has("sfx/click.mp3") } },
  };
};

export function RemotionRoot() {
  return (
    <Composition
      id="LaunchPitch"
      component={LaunchPitch}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      durationInFrames={FPS * 24}
      defaultProps={{ timeline: { duration: 0, words: [] }, sfx: { whoosh: false, click: false } }}
      calculateMetadata={calculateMetadata}
    />
  );
}
