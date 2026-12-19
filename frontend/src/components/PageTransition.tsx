import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { PageLandedContext } from '../hooks/usePageLanded';
import { prefersReducedMotion } from '../lib/celebrate';

// Page entrance (DESIGN.md section 10, eighth exception): every time a different page opens, or
// the current page's nav item is clicked again, the page fades in and rises 8px; everything after
// its first block (the header) trails 40ms behind. The scroll area jumps to the top first.
// A query or hash change on the same page doesn't play it. Only opacity and `translate` animate.
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const RISE_MS = 320;
const TRAIL_MS = 40;
export const PAGE_MS = RISE_MS + TRAIL_MS;

type Seen = { key: string; path: string; rest: string; n: number };

export function PageTransition({ children }: { children: ReactNode }) {
  const location = useLocation();
  const ref = useRef<HTMLDivElement>(null);

  // Count entrances: a new path, or the same URL navigated to again (a fresh history key)
  const rest = location.search + location.hash;
  const [seen, setSeen] = useState<Seen>({ key: location.key, path: location.pathname, rest, n: 0 });
  if (location.key !== seen.key) {
    const enter = location.pathname !== seen.path || rest === seen.rest;
    setSeen({ key: location.key, path: location.pathname, rest, n: enter ? seen.n + 1 : seen.n });
  }
  const entrance = seen.n;

  const [reduce] = useState(prefersReducedMotion);
  const [landedAt, setLandedAt] = useState(-1);
  const landed = reduce || landedAt === entrance;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.closest('main')?.scrollTo({ top: 0 });

    const animations: Animation[] = [];
    if (reduce) {
      animations.push(el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' }));
    } else {
      animations.push(
        el.animate(
          [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
          { duration: RISE_MS, easing: EASE },
        ),
      );
      const trailing = Array.from(el.firstElementChild?.children ?? []).slice(1);
      for (const child of trailing) {
        animations.push(
          child.animate(
            [{ translate: '0 6px' }, { translate: '0 0' }],
            { duration: RISE_MS, delay: TRAIL_MS, easing: EASE, fill: 'backwards' },
          ),
        );
      }
    }
    const timer = setTimeout(() => setLandedAt(entrance), reduce ? 0 : PAGE_MS);
    return () => {
      clearTimeout(timer);
      for (const a of animations) a.cancel();
    };
  }, [entrance, reduce]);

  return (
    <PageLandedContext.Provider value={landed}>
      <div ref={ref}>{children}</div>
    </PageLandedContext.Provider>
  );
}
