import type { CycleModel } from '../../lib/cycle';
import type { SymptomLog } from '../../hooks/useCycle';
import { LegendItem, MonthCalendar } from '../MonthCalendar';

export function CycleCalendar({ month, setMonth, selected, onSelect, model, logs, todayIso }: {
  month: string;
  setMonth: (m: string) => void;
  selected: string;
  onSelect: (day: string, tapped?: boolean) => void;
  model: CycleModel;
  logs: Record<string, SymptomLog> | undefined;
  todayIso: string;
}) {
  // On birth control there are no fertile days to mark, and a pack's schedule leaves no possible days
  const natural = !model.summary?.method;

  return (
    <MonthCalendar
      month={month}
      setMonth={setMonth}
      selected={selected}
      onSelect={onSelect}
      todayIso={todayIso}
      look={(day) => {
        const info = model.day(day);
        const logged = !!logs?.[day];
        return {
          words: [
            info?.period === 'logged' && 'period',
            info?.period === 'predicted' && 'predicted period',
            info?.period === 'possible' && 'period possible',
            info?.ovulation ? 'predicted ovulation' : info?.phase === 'fertile' && 'fertile window',
            logged && 'logged',
          ],
          className: info?.period === 'logged'
            ? 'bg-red-500/20 border-red-500/40 text-red-100'
            : info?.period === 'predicted'
              ? 'border-red-500/50 text-red-200'
              : info?.period === 'possible'
                ? 'border-red-500/25 text-neutral-200'
                : info?.ovulation
                  ? 'border-rose-300/60 text-white'
                  : day === todayIso
                    ? 'bg-neutral-800 border-neutral-700 text-white'
                    : 'border-transparent text-neutral-300 hover:bg-neutral-800/60',
          marks: (
            <>
              <span aria-hidden className={`w-1 h-1 rounded-full ${info?.phase === 'fertile' ? 'bg-rose-300' : 'bg-transparent'}`} />
              {logged && <span aria-hidden className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-neutral-300" />}
            </>
          ),
        };
      }}
      legend={
        <>
          <LegendItem swatch="w-3.5 h-3.5 bg-red-500/20 border border-red-500/40">Period</LegendItem>
          {model.summary?.method !== 'irregular' && <LegendItem swatch="w-3.5 h-3.5 border border-red-500/50">Predicted period</LegendItem>}
          {natural && (
            <>
              <LegendItem swatch="w-3.5 h-3.5 border border-red-500/25">Possible</LegendItem>
              <LegendItem swatch="w-1.5 h-1.5 bg-rose-300">Fertile</LegendItem>
              <LegendItem swatch="w-3.5 h-3.5 border border-rose-300/60">Ovulation</LegendItem>
            </>
          )}
          <LegendItem swatch="w-1.5 h-1.5 bg-neutral-300">Logged</LegendItem>
        </>
      }
    />
  );
}
