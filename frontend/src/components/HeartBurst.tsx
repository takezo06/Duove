// The Instagram-style heart at the end of a progress fill: one heart pops with a little wobble,
// then small hearts float up, scatter and fade. Allowed only on the dashboard year track and the
// Partner monthsary bar (DESIGN.md section 10). Place it in a relative parent at the fill's end.
import type { CSSProperties } from 'react';
import { Heart } from 'lucide-react';

const tones = ['text-rose-500 fill-rose-500', 'text-rose-400 fill-rose-400', 'text-rose-500 fill-rose-500', 'text-rose-300 fill-rose-300'];

export function HeartBurst({ count = 6, delay = 0, style }: { count?: number; delay?: number; style?: CSSProperties }) {
  // An upward fan, spread evenly, at three distances so it doesn't look like a ring
  const hearts = Array.from({ length: count }, (_, i) => {
    const angle = ((-160 + (140 * i) / Math.max(1, count - 1)) * Math.PI) / 180;
    const dist = 26 + (i % 3) * 9;
    return {
      '--heart-x': `${Math.round(Math.cos(angle) * dist)}px`,
      '--heart-y': `${Math.round(Math.sin(angle) * dist) - 8}px`,
      '--heart-r': `${(i % 2 ? 1 : -1) * (10 + (i % 3) * 8)}deg`,
      animationDelay: `${delay + 60 + (i % 4) * 25}ms`,
    } as CSSProperties;
  });

  return (
    <span className="pointer-events-none absolute top-1/2 w-0 h-0 z-10" style={style} aria-hidden>
      {hearts.map((s, i) => (
        <Heart key={i} className={`absolute -left-1.5 -top-1.5 w-3 h-3 animate-heart-float ${tones[i % tones.length]}`} style={s} />
      ))}
      <Heart className="absolute -left-3 -top-3 w-6 h-6 text-rose-500 fill-rose-500 animate-heart-pop" style={{ animationDelay: `${delay}ms` }} />
    </span>
  );
}
