// The progress celebration (DESIGN.md section 10): the fill timing shared by the dashboard year
// track and the Partner monthsary bar, and the confetti the dashboard fires on the day itself.
import type { Shape } from 'canvas-confetti';

// How long the fill takes to grow to today. The hearts start when it lands.
export const FILL_MS = 900;

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// When the fill (eased like .fill-grow in index.css) reaches point t of a bar filled to progress,
// so a monthsary dot lights up as the fill passes it. Inverse of ease-out cubic.
export const fillDelay = (t: number, progress: number) =>
  progress > 0 ? Math.round(FILL_MS * (1 - Math.cbrt(1 - Math.min(1, t / progress)))) : 0;

// Once per day per kind, so a reload or a second visit doesn't rain confetti again
export function claimToday(kind: 'anniversary' | 'monthsary') {
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const key = `duove:confetti:${kind}:${day}`;
  try {
    if (localStorage.getItem(key)) return false;
    localStorage.setItem(key, '1');
  } catch {
    // Storage blocked: still celebrate, just without the memory
  }
  return true;
}

// The only place rainbow colors are allowed
const RAINBOW = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];
const ROSE = ['#f43f5e', '#fb7185'];

// canvas-confetti is loaded only on the day it's needed
async function load() {
  const { default: confetti } = await import('canvas-confetti');
  const strip = confetti.shapeFromPath({ path: 'M0 0h4v14H0z' });
  const heart = confetti.shapeFromPath({
    path: 'M12 21C12 21 2 15 2 8.5 2 5.4 4.4 3 7.5 3c1.8 0 3.4.9 4.5 2.3C13.1 3.9 14.7 3 16.5 3 19.6 3 22 5.4 22 8.5 22 15 12 21 12 21z',
  });
  const paper: Shape[] = ['square', strip];
  return { confetti, paper, heart };
}

// Full screen, about 2.5s: two cannons from the bottom corners and a burst in the middle
export async function confettiAnniversary() {
  const { confetti, paper, heart } = await load();
  const base = { colors: RAINBOW, shapes: paper, ticks: 160, disableForReducedMotion: true };
  confetti({ ...base, particleCount: 80, angle: 60, spread: 60, startVelocity: 55, origin: { x: 0, y: 0.9 } });
  confetti({ ...base, particleCount: 80, angle: 120, spread: 60, startVelocity: 55, origin: { x: 1, y: 0.9 } });
  confetti({ ...base, particleCount: 60, spread: 100, startVelocity: 35, origin: { x: 0.5, y: 0.4 } });
  confetti({ colors: ROSE, shapes: [heart], scalar: 0.9, flat: true, particleCount: 12, spread: 90, startVelocity: 30, ticks: 160, origin: { x: 0.5, y: 0.4 }, disableForReducedMotion: true });
}

// A small burst (about 40 pieces) from the middle of one element, not the whole screen
export async function confettiFrom(el: Element) {
  const { confetti, paper, heart } = await load();
  const r = el.getBoundingClientRect();
  const origin = { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight };
  const base = { origin, spread: 70, startVelocity: 22, gravity: 0.9, ticks: 110, disableForReducedMotion: true };
  confetti({ ...base, colors: RAINBOW, shapes: paper, particleCount: 34, scalar: 0.8 });
  confetti({ ...base, colors: ROSE, shapes: [heart], scalar: 0.7, flat: true, particleCount: 6 });
}
