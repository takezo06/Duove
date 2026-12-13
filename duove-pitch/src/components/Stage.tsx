import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { WIDTH } from "../timing";

// The canvas: zinc-950 with a slowly drifting dot grid that fades toward the edges,
// and one soft rose light that wanders behind the content.
export function Background() {
  const frame = useCurrentFrame();
  const drift = frame * 0.18;
  const lightX = 50 + Math.sin(frame / 140) * 14;
  const lightY = 42 + Math.cos(frame / 170) * 8;
  return (
    <AbsoluteFill style={{ backgroundColor: "#09090b" }}>
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.075) 1.6px, transparent 2px)",
          backgroundSize: "40px 40px",
          backgroundPosition: `${drift}px ${drift * 0.6}px`,
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 20%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 45%, black 20%, transparent 80%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle 520px at ${lightX}% ${lightY}%, rgba(244,63,94,0.09), transparent 70%)`,
        }}
      />
    </AbsoluteFill>
  );
}

// Lays out app UI at its real size (`width` app pixels) and scales it up for the video,
// so every class copied from the app keeps its proportions. Centered horizontally.
export function AppScale({ width = 600, scale = 1.6, top, children, style }: { width?: number; scale?: number; top: number; children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute",
        left: (WIDTH - width * scale) / 2,
        top,
        width,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// A 3D stage: everything inside shares one camera
export function Perspective({ children }: { children: ReactNode }) {
  return <AbsoluteFill style={{ perspective: 1200, perspectiveOrigin: "50% 45%" }}>{children}</AbsoluteFill>;
}

// The research a feature rests on, in a small line: "Gratitude · Algoe, Gable & Maisel, 2010"
export function Source({ claim, cite, show, top = 1078 }: { claim: string; cite: string; show: number; top?: number }) {
  const s = interpolate(show, [0, 1], [0, 1]);
  return (
    <div
      style={{ position: "absolute", top, left: 0, right: 0, opacity: s, transform: `translateY(${(1 - s) * 16}px)` }}
      className="flex justify-center"
    >
      <p className="text-[22px] text-neutral-400">
        <span className="text-neutral-200 font-medium">{claim}</span>
        <span className="mx-3">·</span>
        {cite}
      </p>
    </div>
  );
}

// The pointer: a plain arrow that presses down when it clicks, with a rose ring spreading from the tip
export function Cursor({ x, y, press, ring }: { x: number; y: number; press: number; ring: number }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 0, height: 0, zIndex: 50 }}>
      {ring > 0 && ring < 1 && (
        <div
          style={{
            position: "absolute",
            left: -40 * ring - 6,
            top: -40 * ring - 6,
            width: 80 * ring + 12,
            height: 80 * ring + 12,
            borderRadius: "50%",
            border: "3px solid rgba(251,113,133,0.8)",
            opacity: 1 - ring,
          }}
        />
      )}
      <svg width={46} height={46} viewBox="0 0 24 24" style={{ transform: `scale(${1 - press * 0.18})`, transformOrigin: "4px 3px" }}>
        <path d="M4 3l14 8.2-6.1 1.3 3.6 6.6-2.6 1.4-3.6-6.6L4.8 18z" fill="white" stroke="#171717" strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </div>
  );
}
