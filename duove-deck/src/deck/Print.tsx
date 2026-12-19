import { useEffect } from "react";
import { LayoutGroup, MotionConfig, MotionGlobalConfig } from "motion/react";
import type { Slide } from "./types";
import { Canvas } from "./Deck";
import { PrintContext } from "./motion";

// ?print: every click of every slide as its own 1920 x 1080 page, finished, for the PDF
export function Print({ slides }: { slides: Slide[] }) {
  MotionGlobalConfig.skipAnimations = true;
  useEffect(() => {
    document.documentElement.classList.add("fixed-size");
  }, []);
  return (
    <PrintContext.Provider value={true}>
      <MotionConfig reducedMotion="always">
        {slides.flatMap((s) =>
          Array.from({ length: s.steps }, (_, k) => (
            // each page its own group, so the same layoutId on two pages never tries to morph
            <LayoutGroup key={`${s.id}-${k}`} id={`${s.id}-${k}`}>
              <div className="print-page">
                <Canvas>
                  <div className="absolute inset-0">
                    <s.Render step={k} />
                  </div>
                </Canvas>
              </div>
            </LayoutGroup>
          )),
        )}
      </MotionConfig>
    </PrintContext.Provider>
  );
}
