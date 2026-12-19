import { createContext, useContext, useState } from 'react';

// True once the page's entrance (PageTransition, DESIGN.md section 10) has finished. Outside a
// PageTransition, and under prefers-reduced-motion, it's true from the start.
export const PageLandedContext = createContext(true);

// Latched: once true it stays true while the component is mounted, so replaying the entrance on
// the same page (clicking its nav item again) doesn't restart animations that wait for it.
export function usePageLanded() {
  const landed = useContext(PageLandedContext);
  const [latched, setLatched] = useState(landed);
  if (landed && !latched) setLatched(true);
  return latched || landed;
}
