import { useRef, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { Badge, CardHeader, InlineBar, iconClass, secondaryButton, surface } from '../Card';
import { LegendItem, MonthCalendar } from '../MonthCalendar';
import { longDay, relativeDay } from '../cycle/constants';
import { useAction } from '../../hooks/useAction';
import { useOffline } from '../../hooks/useOffline';
import { eventLabel, methodInfo, type ContraCalendar as Calendar, type DayState, type EventKind, type Method } from '../../lib/contraception';

// Done is a soft rose fill (a solid one would drown out the primary button), missed a thick rose ring, not logged a light outline, worn (patch or ring days) and the
// shot's window a mid fill, the break a quiet fill, and something due a dashed outline
const looks: Record<DayState, string> = {
  done: 'bg-rose-500/25 border-rose-400/40 text-rose-100',
  missed: 'border-2 border-rose-400 text-rose-300',
  unlogged: 'border-neutral-500 text-neutral-200',
  worn: 'bg-neutral-700 border-neutral-700 text-neutral-200',
  window: 'bg-neutral-700 border-neutral-700 text-neutral-200',
  break: 'bg-neutral-800 border-neutral-800 text-neutral-400',
  due: 'border-dashed border-neutral-300 text-white',
};
const plain = 'border-transparent text-neutral-300 hover:bg-neutral-800/60';
const logLabel: Partial<Record<EventKind, string>> = {
  taken: 'Taken', missed: 'Missed', changed: 'Patch changed', removed: 'Patch off', ring_in: 'Ring in', ring_out: 'Ring out', shot: 'Shot done',
};
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The month grid with the picked day's card beside it (under it below lg), like the cycle tracker's
export function ContraCalendar({ calendar, method, month, setMonth, todayIso, mine, partnerName, loadedFrom, loadError, onRetry, onLog, onRemove }: {
  calendar: Calendar;
  method: Method;
  month: string;
  setMonth: (m: string) => void;
  todayIso: string;
  mine: boolean;
  partnerName: string;
  loadedFrom: string; // logs before this day haven't been read yet
  loadError: string | null;
  onRetry: () => void;
  onLog: (kind: EventKind, day: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [selected, setSelected] = useState(todayIso);
  const panel = useRef<HTMLDivElement>(null);
  const ready = (day: string) => day >= loadedFrom;
  const hidden = (day: string) => !mine && day < calendar.from;
  const loading = !ready(`${month}-01`) && !loadError;

  const select = (day: string, tapped?: boolean) => {
    setSelected(day);
    // Below lg the day sits under the calendar: bring it up after a tap
    if (tapped && window.matchMedia('(max-width: 1023px)').matches)
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }));
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] gap-6 items-start">
      <MonthCalendar
        month={month}
        setMonth={setMonth}
        min={calendar.from.slice(0, 7)}
        max={calendar.to.slice(0, 7)}
        selected={selected}
        onSelect={select}
        todayIso={todayIso}
        ring="ring-white"
        busy={loading}
        look={(day) => {
          const dot = <span aria-hidden className={`w-1 h-1 rounded-full ${day === todayIso ? 'bg-white' : 'bg-transparent'}`} />;
          // Unread days stay blank: "not logged" would be a guess
          if (!ready(day) || hidden(day)) return { words: [!hidden(day) && 'not loaded yet'], className: plain, marks: dot };
          const { state, text, emergency } = calendar.day(day);
          return {
            words: [state && calendar.word(state).toLowerCase(), text, emergency.length > 0 && 'emergency contraception'],
            className: state ? looks[state] : plain,
            marks: (
              <>
                {dot}
                {emergency.length > 0 && <span aria-hidden className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-neutral-300" />}
              </>
            ),
          };
        }}
        legend={
          <>
            {calendar.legend.map((s) => <LegendItem key={s} swatch={`w-3.5 h-3.5 border ${looks[s]}`}>{calendar.word(s)}</LegendItem>)}
            <LegendItem swatch="w-1 h-1 bg-white">Today</LegendItem>
          </>
        }
      />
      <div ref={panel} className="scroll-mt-4">
        <DayCard
          key={selected}
          day={selected}
          calendar={calendar}
          method={method}
          todayIso={todayIso}
          mine={mine}
          ready={ready(selected)}
          hiddenFor={hidden(selected) ? partnerName : null}
          loadError={loadError}
          onRetry={onRetry}
          onLog={onLog}
          onRemove={onRemove}
        />
      </div>
    </div>
  );
}

function DayCard({ day, calendar, method, todayIso, mine, ready, hiddenFor, loadError, onRetry, onLog, onRemove }: {
  day: string;
  calendar: Calendar;
  method: Method;
  todayIso: string;
  mine: boolean;
  ready: boolean;
  hiddenFor: string | null;
  loadError: string | null;
  onRetry: () => void;
  onLog: (kind: EventKind, day: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const offline = useOffline();
  const { busy, run, spin, alert } = useAction();
  const { state, text, logs, emergency, can } = calendar.day(day);
  const future = day > todayIso;
  const known = ready && !hiddenFor;
  const last = logs[logs.length - 1];
  const editable = mine && known && !future && day >= method.started_on;

  return (
    <section aria-label="Selected day" className={`${surface} p-6`}>
      <CardHeader
        icon={<CalendarDays className={iconClass} aria-hidden />}
        title={relativeDay(day, todayIso)}
        badge={known && state ? <Badge tone={state === 'missed' ? 'rose' : state === 'done' ? 'emerald' : 'neutral'}>{calendar.word(state)}</Badge> : undefined}
      />
      <h3 className="text-lg font-semibold text-white leading-snug mt-4">{longDay(day)}</h3>
      {known && text && <p className="text-sm text-neutral-400 mt-1 tabular-nums">{text}</p>}

      <div className="mt-5">
        {hiddenFor ? (
          <p className="text-neutral-300">Only what {hiddenFor} is using now is shared, not the days before it.</p>
        ) : !ready ? (
          loadError ? (
            <>
              <p role="alert" className="text-sm text-rose-300">{loadError}</p>
              <button type="button" onClick={onRetry} className={`${secondaryButton} mt-3`}>Try again</button>
            </>
          ) : (
            <div className="flex flex-col gap-2" aria-busy="true"><InlineBar w="w-40" /><InlineBar w="w-28" /></div>
          )
        ) : logs.length || emergency.length ? (
          <ul className="space-y-2 text-neutral-200">
            {[...logs, ...emergency].map((e) => <li key={e.id}>{eventLabel(e)}</li>)}
          </ul>
        ) : future ? (
          <p className="text-sm text-neutral-400">This day hasn't come yet, so it shows the plan only.</p>
        ) : (
          <p className="text-neutral-300">Nothing logged.</p>
        )}
        {mine && known && day < method.started_on && <p className="text-sm text-neutral-400 mt-3">Before your current start date, so it can't be changed here.</p>}
      </div>

      {editable && (can.length > 0 || last) && (
        <div className="mt-6 pt-6 border-t border-neutral-800">
          <div className="flex flex-wrap gap-3">
            {can.map((k) => (
              <button key={k} type="button" disabled={!!busy || offline || (k !== 'used' && logs.some((e) => e.kind === k))} onClick={run(k, () => onLog(k, day))} className={secondaryButton}>
                {spin(k)}
                {logLabel[k] ?? methodInfo(method.method).use}
              </button>
            ))}
            {last && (
              <button type="button" disabled={!!busy || offline} onClick={run('clear', () => onRemove(last.id))} className={secondaryButton}>
                {spin('clear')}
                {logs.length > 1 ? 'Clear the last one' : 'Clear'}
              </button>
            )}
          </div>
          {alert}
        </div>
      )}
    </section>
  );
}
