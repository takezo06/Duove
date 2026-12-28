import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Badge, Chip, focusRing, primaryButton, surface } from '../Card';
import { useAction } from '../../hooks/useAction';
import { useOffline } from '../../hooks/useOffline';
import type { Who } from '../../hooks/useCycle';
import { daysBetween } from '../../lib/cycle';
import { dayLabel, type EventKind, type Method, type Model } from '../../lib/contraception';

const textAction = `group inline-flex items-center gap-2 text-sm font-medium text-neutral-400 hover:text-rose-400 transition rounded ${focusRing}`;

export function BackToCycle() {
  return (
    <Link to="/cycle" className={textAction}>
      <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transform-none" aria-hidden />
      Cycle tracker
    </Link>
  );
}

// Whose method to show, when both of you track a cycle
export function WhoChips({ who, options, partnerName, setWho }: { who: Who; options: Who[]; partnerName: string; setWho: (w: Who) => void }) {
  if (options.length < 2) return null;
  return (
    <div role="radiogroup" aria-label="Whose contraception" className="flex gap-2">
      {options.map((o) => (
        <Chip key={o} role="radio" aria-checked={who === o} active={who === o} onClick={() => setWho(o)}>
          {o === 'me' ? 'You' : partnerName}
        </Chip>
      ))}
    </div>
  );
}

// Methods with one date ahead (shot, implant, IUD, breastfeeding): how long is left, large, over its track
function span(days: number): [string, string] {
  const a = Math.abs(days);
  if (a > 730) return [String(Math.round(a / 365)), 'years'];
  if (a > 60) return [String(Math.round(a / 30.4)), 'months'];
  return [String(a), a === 1 ? 'day' : 'days'];
}
function TrackObject({ model, todayIso }: { model: Model; todayIso: string }) {
  const track = model.track!;
  const left = daysBetween(todayIso, track.to);
  const [n, unit] = span(left);
  return (
    <div className="w-full lg:w-[23rem]">
      <p className="text-sm text-neutral-400">{left >= 0 ? track.toLabel : `Past ${track.toLabel.toLowerCase()}`}</p>
      <p className="mt-2">
        <span className="text-4xl md:text-5xl font-bold text-white tabular-nums">{n}</span>{' '}
        <span className="text-2xl md:text-3xl font-semibold text-neutral-300">{unit}{left < 0 ? ' late' : ''}</span>
      </p>
      <div role="progressbar" aria-label={track.aria} aria-valuenow={Math.round(track.pct * 100)} aria-valuemin={0} aria-valuemax={100} className="mt-6 flex gap-0.5 h-2">
        <div className="h-full flex-[13] rounded-full bg-neutral-800 overflow-hidden">
          <div className="h-full rounded-full bg-rose-500" style={{ width: `${track.pct * 100}%` }} />
        </div>
        {track.grace && (
          <div className="h-full flex-[2] rounded-full bg-neutral-800 overflow-hidden">
            <div className="h-full rounded-full bg-rose-300" style={{ width: `${track.grace.pct * 100}%` }} />
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-neutral-400">
        <span>{track.fromLabel}</span>
        {track.grace && <span>Grace until {dayLabel(track.grace.to)}</span>}
      </div>
    </div>
  );
}

// Packs, patches, rings and methods logged each time: the count is the object
function CountObject({ model }: { model: Model }) {
  const s = model.stats!;
  const [n, ...rest] = s.value.split(' ');
  return (
    <div className="w-full lg:w-[23rem]">
      <p className="text-sm text-neutral-400">{s.label}</p>
      <p className="mt-2">
        <span className="text-4xl md:text-5xl font-bold text-white tabular-nums">{n}</span>{' '}
        <span className="text-2xl md:text-3xl font-semibold text-neutral-300">{rest.join(' ')}</span>
      </p>
      <p className="mt-3 text-sm text-neutral-400">{s.sub}</p>
    </div>
  );
}

// The first card: what today asks of you on the left, the method's own object on the right
export function ContraHero({ model, method, mine, partnerName, todayIso, onLog }: {
  model: Model;
  method: Method;
  mine: boolean;
  partnerName: string;
  todayIso: string;
  onLog: (kind: EventKind, day: string) => Promise<void>;
}) {
  const offline = useOffline();
  const { busy, run, spin, alert } = useAction();
  const object: ReactNode = model.track ? <TrackObject model={model} todayIso={todayIso} /> : model.stats ? <CountObject model={model} /> : null;

  return (
    <section className={`${surface} p-6 md:p-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:gap-10 ${object ? 'lg:grid-cols-[minmax(0,1fr)_auto]' : ''}`}>
      <div className="min-w-0 flex flex-col">
        <h1 className="text-2xl md:text-3xl font-bold text-white">
          {mine ? 'Your contraception' : <><span className="text-rose-400">{partnerName}</span>'s contraception</>}
        </h1>
        <p className="text-neutral-400 mt-1 tabular-nums">{model.line}</p>
        {/* The stretch's figures, beside the track they belong to */}
        {model.stats && model.track && (
          <div className="mt-8">
            <p className="text-sm text-neutral-400">{model.stats.label}</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-1">{model.stats.value}</p>
            <p className="text-sm text-neutral-400 mt-1 tabular-nums">{model.stats.sub}</p>
          </div>
        )}

        <div className="mt-8 lg:mt-auto lg:pt-10">
          {model.badge && <Badge tone={model.badge.tone}>{model.badge.text}</Badge>}
          <p className="mt-3 text-xl font-bold text-white leading-snug text-balance">{model.sentence}</p>
          {mine && model.hint && <p className="text-sm text-neutral-400 mt-2">{model.hint}</p>}
          {method.method === 'fertility_awareness' && (
            <Link to="/cycle" className={`${textAction} mt-4`}>
              Open the cycle tracker
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden />
            </Link>
          )}
          {mine && model.action && (
            <button type="button" onClick={run('log', () => onLog(model.action!.kind, todayIso))} disabled={!!busy || offline} className={`${primaryButton} mt-6 w-full sm:w-auto`}>
              {spin('log')}
              {model.action.label}
            </button>
          )}
          {alert}
        </div>
      </div>
      {object}
    </section>
  );
}

export function HeroSkeleton() {
  return (
    <section className={`${surface} p-6 md:p-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_23rem]`} aria-busy="true">
      <div>
        <div className="h-8 w-56 rounded bg-neutral-800 animate-pulse" />
        <div className="mt-3 h-4 w-44 rounded bg-neutral-800 animate-pulse" />
        <div className="mt-16 h-5 w-20 rounded-full bg-neutral-800 animate-pulse" />
        <div className="mt-3 h-6 w-64 rounded bg-neutral-800 animate-pulse" />
      </div>
      <div className="h-32 rounded-xl bg-neutral-800/60 animate-pulse" />
    </section>
  );
}

