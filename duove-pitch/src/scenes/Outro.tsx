import type { ReactNode } from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Perspective, Source } from "../components/Stage";
import { SNAP, useCues } from "../timing";

function Pop({ at, children, className = "" }: { at: number; children: ReactNode; className?: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: SNAP });
  return (
    <span
      className={className}
      style={{
        display: "inline-block",
        marginRight: "0.24em",
        opacity: frame < at ? 0 : Math.min(1, s * 1.5),
        transform: `translateY(${(1 - s) * 50}px) rotateX(${(1 - s) * -70}deg)`,
      }}
    >
      {children}
    </span>
  );
}

// Beat 4: "Research links these small rituals to stronger couples. Duove. A shared journal for two. Start yours today."
// The claim lands word by word with its source, then lifts away for the logo lockup (logo turns in,
// a light passes over the wordmark once) and the call to action on "Start".
export function Outro() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const c = useCues();
  if (frame < c.collapse) return null;

  const lift = spring({ frame: frame - (c.duove2.start - 6), fps, config: { damping: 20, stiffness: 160 } });
  const logo = spring({ frame: frame - (c.duove2.start - 4), fps, config: SNAP });
  const word = spring({ frame: frame - (c.duove2.start + 2), fps, config: SNAP });
  const tag = spring({ frame: frame - (c.shared.start - 6), fps, config: SNAP });
  const cta = spring({ frame: frame - (c.start.start - 3), fps, config: SNAP });
  const url = spring({ frame: frame - (c.today.start), fps, config: SNAP });
  // one pass of light over the wordmark, left to right
  const shine = interpolate(frame, [c.duove2.start + 10, c.duove2.start + 58], [130, -30], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      <Perspective>
        {lift < 0.99 && (
          <div
            style={{
              position: "absolute",
              top: 360,
              left: 60,
              right: 60,
              transform: `translate3d(0, ${-lift * 160}px, ${lift * 400}px)`,
              opacity: 1 - lift,
            }}
            className="text-center"
          >
            <p className="text-[40px] font-medium text-neutral-400">
              <Pop at={c.research.start - 2}>Research links these</Pop>
            </p>
            <p className="mt-4 text-[80px] font-bold leading-[1.05] tracking-tight text-white">
              <Pop at={c.small.start - 2}>small</Pop>
              <Pop at={c.rituals.start - 2}>rituals</Pop>
            </p>
            <p className="text-[80px] font-bold leading-[1.05] tracking-tight text-rose-400">
              <Pop at={c.stronger.start - 2}>stronger</Pop>
              <Pop at={c.couples.start - 2}>couples.</Pop>
            </p>
          </div>
        )}
      </Perspective>
      {lift < 0.99 && (
        <div style={{ opacity: 1 - lift }}>
          <Source claim="Meta-analysis of 35 studies" cite="Ogolsky & Bowers, 2013" show={spring({ frame: frame - c.couples.start, fps, config: SNAP })} top={820} />
        </div>
      )}

      {frame >= c.duove2.start - 4 && (
        <AbsoluteFill className="flex flex-col items-center" style={{ paddingTop: 330 }}>
          <Img
            src={staticFile("duove-logo.svg")}
            style={{ width: 200, height: 200, transform: `scale(${logo}) rotate(${(1 - logo) * -35}deg)` }}
          />
          <h1
            className="mt-8 text-[104px] font-bold tracking-tight leading-none"
            style={{
              opacity: Math.min(1, word * 1.5),
              transform: `translateY(${(1 - word) * 40}px)`,
              color: "transparent",
              backgroundImage: "linear-gradient(105deg, #fff 0%, #fff 40%, #fecdd3 50%, #fff 60%, #fff 100%)",
              backgroundSize: "300% 100%",
              backgroundPosition: `${shine}% 0`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
            }}
          >
            Duove
          </h1>
          <p className="mt-5 text-[36px] text-neutral-400" style={{ opacity: Math.min(1, tag * 1.5), transform: `translateY(${(1 - tag) * 30}px)` }}>
            A shared journal for two
          </p>
          <div className="mt-16" style={{ opacity: Math.min(1, cta * 1.5), transform: `translateY(${(1 - cta) * 40}px) scale(${0.9 + cta * 0.1})` }}>
            <span className="inline-flex items-center justify-center px-12 py-6 bg-rose-500 text-white rounded-3xl text-[40px] font-semibold">
              Start yours today
            </span>
          </div>
          <p className="mt-8 text-[34px] font-medium text-neutral-200 tabular-nums" style={{ opacity: Math.min(1, url * 1.5), transform: `translateY(${(1 - url) * 20}px)` }}>
            duove.vercel.app
          </p>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
}
