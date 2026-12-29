import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { focusRing, iconButton, surface } from './Card';
import { addDays, parseDay } from '../lib/cycle';
import { shiftMonth } from './cycle/constants';

const monthTitle = (month: string) => parseDay(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
// Sunday first, in the viewer's language (2026-10-04 is a Sunday)
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => parseDay(addDays('2026-10-04', i)).toLocaleDateString(undefined, { weekday: 'short' }));
const KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export interface DayLook {
  words: (string | false | null | undefined)[]; // what the day means, for screen readers
  className: string; // fill, border and text color
  marks?: ReactNode; // the dots
}

// A month grid card: arrow keys move the day across months, a swipe changes month on phones.
// The cycle and contraception pages decide what a day looks like and what the legend says.
export function MonthCalendar({ month, setMonth, selected, onSelect, todayIso, look, legend, min, max, ring = 'ring-rose-400', busy }: {
  month: string; // 'YYYY-MM'
  setMonth: (m: string) => void;
  selected: string;
  onSelect: (day: string, tapped?: boolean) => void;
  todayIso: string;
  look: (day: string) => DayLook;
  legend: ReactNode; // LegendItems
  min?: string; // the first and last month it goes to
  max?: string;
  ring?: string; // the selected day's ring color
  busy?: boolean;
}) {
  const first = `${month}-01`;
  const count = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
  const days = Array.from({ length: count }, (_, i) => addDays(first, i));
  const grid = useRef<HTMLDivElement>(null);
  const keyboard = useRef(false);
  const swipeX = useRef<number | null>(null);
  const reaches = (m: string) => (!min || m >= min) && (!max || m <= max);
  const turn = (n: number) => {
    const to = shiftMonth(month, n);
    if (reaches(to)) setMonth(to);
  };

  // After an arrow key, keep focus on the day it moved to (possibly in the next month)
  useEffect(() => {
    if (!keyboard.current) return;
    keyboard.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${selected}"]`)?.focus();
  }, [selected, month]);

  const go = (day: string) => {
    if (day.slice(0, 7) !== month) setMonth(day.slice(0, 7));
    onSelect(day);
  };
  const onKey = (e: KeyboardEvent, day: string) => {
    const step = KEYS[e.key];
    const target = step ? addDays(day, step) : e.key === 'Home' ? first : e.key === 'End' ? days[count - 1] : null;
    if (!target) return;
    e.preventDefault();
    if (!reaches(target.slice(0, 7))) return;
    keyboard.current = true;
    go(target);
  };
  const tabbable = selected.slice(0, 7) === month ? selected : first;

  return (
    <section
      aria-label="Calendar"
      aria-busy={busy}
      // Edge to edge on phones so each day is a 40px target beside the icon rail
      className={`${surface} px-1 py-4 sm:p-4 md:p-6`}
      onTouchStart={(e) => (swipeX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (swipeX.current ?? e.changedTouches[0].clientX);
        swipeX.current = null;
        if (Math.abs(dx) > 60) turn(dx < 0 ? 1 : -1);
      }}
    >
      <div className="px-3 sm:px-0 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white" aria-live="polite">{monthTitle(month)}</h2>
        <div className="flex items-center gap-1">
          {month !== todayIso.slice(0, 7) && (
            <button
              onClick={() => go(todayIso)}
              className={`px-3 min-h-10 rounded-lg text-sm font-medium text-neutral-400 hover:text-rose-400 transition cursor-pointer ${focusRing}`}
            >
              Today
            </button>
          )}
          <button onClick={() => turn(-1)} disabled={!reaches(shiftMonth(month, -1))} aria-label="Previous month" className={iconButton}>
            <ChevronLeft className="w-5 h-5" aria-hidden />
          </button>
          <button onClick={() => turn(1)} disabled={!reaches(shiftMonth(month, 1))} aria-label="Next month" className={iconButton}>
            <ChevronRight className="w-5 h-5" aria-hidden />
          </button>
        </div>
      </div>

      <div ref={grid} role="group" aria-label={monthTitle(month)} className="mt-4 grid grid-cols-7 gap-y-1 sm:gap-1">
        {WEEKDAYS.map((d) => (
          <div key={d} aria-hidden className="pb-1 text-center text-xs text-neutral-400">
            {d}
          </div>
        ))}
        {Array.from({ length: parseDay(first).getDay() }, (_, i) => (
          <div key={`pad${i}`} aria-hidden />
        ))}
        {days.map((day) => {
          const { words, className, marks } = look(day);
          const isToday = day === todayIso;
          const isSelected = day === selected;
          const label = [
            parseDay(day).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }),
            isToday && 'today',
            ...words,
          ].filter(Boolean).join(', ');
          return (
            <button
              key={day}
              data-day={day}
              aria-pressed={isSelected}
              aria-current={isToday ? 'date' : undefined}
              aria-label={label}
              tabIndex={day === tabbable ? 0 : -1}
              onClick={() => onSelect(day, true)}
              onKeyDown={(e) => onKey(e, day)}
              className={`relative h-11 md:h-12 rounded-xl border flex flex-col items-center justify-center gap-1 text-sm tabular-nums transition active:bg-neutral-700 active:duration-0 cursor-pointer ${focusRing} ${className} ${isToday ? 'font-bold' : ''} ${isSelected ? `ring-2 ring-inset ${ring}` : ''}`}
            >
              {+day.slice(8)}
              {marks}
            </button>
          );
        })}
      </div>

      <ul className="mx-3 sm:mx-0 mt-4 pt-4 border-t border-neutral-800 flex flex-wrap gap-x-4 gap-y-2 text-xs text-neutral-400">{legend}</ul>
    </section>
  );
}

export function LegendItem({ swatch, children }: { swatch: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-1.5">
      <span aria-hidden className={`rounded-full ${swatch}`} />
      {children}
    </li>
  );
}
