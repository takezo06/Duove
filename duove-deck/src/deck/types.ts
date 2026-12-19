import type { ComponentType } from "react";

// How a slide arrives:
// morph: a crossfade where elements that share a layoutId glide from the old slide into the new one
// whip:  a fast pan from the side with motion blur, for a change of section (the video's whip-pan)
export type Enter = "morph" | "whip";

export type Slide = {
  id: string;
  // shown in the presenter window
  title: string;
  // clicks inside the slide: 1 means a single state
  steps: number;
  enter: Enter;
  // what to say, one entry per step (a step without its own entry keeps the last one)
  notes: string[];
  // how long the slide needs to play its exit (ms) before it's removed, for exits like the shatter
  exitMs?: number;
  Render: ComponentType<{ step: number }>;
};

export type Pos = { s: number; k: number };
