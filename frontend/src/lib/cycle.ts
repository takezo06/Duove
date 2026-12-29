// Cycle math in local calendar days ('YYYY-MM-DD'), shared by the tracker and the dashboard.
// Verify changes with `node scripts/cycle.check.ts` (from frontend/).

export interface Period {
  id: string;
  start_date: string;
  end_date: string | null;
}
export type Phase = 'menstrual' | 'follicular' | 'fertile' | 'luteal';
export interface DayInfo {
  day: number;
  phase: Phase | null;
  ovulation: boolean;
  // 'possible': a day the next period could also fall on, either side of the likely days
  period: 'logged' | 'predicted' | 'possible' | null;
}
// Birth control that changes the cycle (built by hormonalOf in lib/contraception.ts). `breaks`: a pack, patch or
// ring schedule whose break week brings the bleed (`every` days from `from`, the last `days` of them off).
// Without breaks (mini pill, shot, implant, hormonal IUD, no-break packs) bleeding is too irregular to predict.
export interface Hormonal {
  breaks: { from: string; every: number; days: number } | null;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDay(new Date());
export const parseDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (day: string, n: number) => {
  const d = parseDay(day);
  d.setDate(d.getDate() + n);
  return isoDay(d);
};
// Rounded so a DST change (a 23 or 25 hour day) still counts as one day
export const daysBetween = (a: string, b: string) => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000);

const DEFAULT_LENGTH = 28;
const DEFAULT_BLEED = 5;
// ponytail: a gap outside 21-45 days is read as a missed log, not one cycle; very irregular cycles fall back to the average
const MIN_LENGTH = 21;
const MAX_LENGTH = 45;
const RECENT = 6; // averages use the last 6 cycles, so they follow changes
const AHEAD = 3; // predictions reach 3 cycles ahead: further out they're too unsure to draw
export const MAX_PERIOD = 14;
const inRange = (d: number) => d >= MIN_LENGTH && d <= MAX_LENGTH;
// How many days either side of the likely start the next period could come: half the spread of the recent
// cycles, 1 to 4 days, and 2 until there are 3 cycles to go on
export const spreadOf = (lengths: number[]) =>
  lengths.length < 3 ? 2 : Math.min(4, Math.max(1, Math.round((Math.max(...lengths) - Math.min(...lengths)) / 2)));

// Whose cycle Duove shows. `hasPeriods` is the answer to "Do you have periods?" (null until asked).
// Without an answer, 2 or more logged periods count as a yes. The cycles function shares a partner's
// data by the same rule.
export const MIN_PERIODS_TO_SHOW = 2;
export const showsCycle = (hasPeriods: boolean | null, periods: number) =>
  hasPeriods === true || (hasPeriods === null && periods >= MIN_PERIODS_TO_SHOW);

// Index of the last period starting on or before a day, or -1
const lastStartOnOrBefore = (ps: Period[], date: string) => {
  let i = ps.length - 1;
  while (i >= 0 && ps[i].start_date > date) i--;
  return i;
};
const mean = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);
const periodDays = (p: Period) => (p.end_date ? daysBetween(p.start_date, p.end_date) + 1 : null);

// Where each phase falls: ovulation 14 days before the next period, the fertile window the
// 6 days ending on it, and neither inside the bleed
// `at`: a known ovulation day (the day after a positive test) in place of the estimate
export function layout(length: number, bleed: number, at = length - 14) {
  const ovulation = Math.max(at, bleed + 1);
  return { length, bleed, fertileStart: Math.max(ovulation - 5, bleed + 1), ovulation };
}
type Layout = ReturnType<typeof layout>;

function info(day: number, l: Layout, period: DayInfo['period']): DayInfo {
  const phase: Phase | null =
    day > l.length ? null : day <= l.bleed ? 'menstrual' : day < l.fertileStart ? 'follicular' : day <= l.ovulation ? 'fertile' : 'luteal';
  return { day, phase, ovulation: day === l.ovulation, period };
}
// On hormonal birth control there's no ovulation to place: a day is a bleed or nothing
const bare = (day: number, period: DayInfo['period']): DayInfo => ({
  day,
  phase: period === 'logged' || period === 'predicted' ? 'menstrual' : null,
  ovulation: false,
  period,
});

// What the tracker told Duove beyond their periods: their usual lengths (from the profile, null when not set)
// and the days they logged a positive ovulation test
export interface Signs {
  usual?: { cycle: number | null; period: number | null };
  positiveTests?: string[];
}

// `hormonal`: the tracker's own birth control (hormonalOf in lib/contraception.ts), null without one
export function cycleModel(periods: Period[], todayIso: string, hormonal: Hormonal | null = null, signs: Signs = {}) {
  const ps = periods.filter((p) => p.start_date <= todayIso).sort((a, b) => a.start_date.localeCompare(b.start_date));

  const lengths = ps
    .slice(1)
    .map((p, i) => daysBetween(ps[i].start_date, p.start_date))
    .filter(inRange)
    .slice(-RECENT);
  const bleeds = ps
    .map(periodDays)
    .filter((d): d is number => d !== null && d >= 1 && d <= 10)
    .slice(-RECENT);
  const breaks = hormonal?.breaks ?? null;
  // The usual length someone told Duove counts as one more cycle until there are 6 logged ones
  const usual = signs.usual ?? { cycle: null, period: null };
  const withUsual = (xs: number[], u: number | null) => (u !== null && xs.length < RECENT ? [...xs, u] : xs);
  const cycleSamples = withUsual(lengths, usual.cycle);
  const bleedSamples = withUsual(bleeds, usual.period);
  // On a pack, patch or ring the schedule sets the cycle (an 84+7 pack is 91 days), not the history
  const length = breaks ? breaks.every : cycleSamples.length ? mean(cycleSamples) : DEFAULT_LENGTH;
  const bleed = breaks ? breaks.days : bleedSamples.length ? mean(bleedSamples) : DEFAULT_BLEED;
  // A positive ovulation test places ovulation the day after it. Tests in the first 5 days of a cycle (during
  // the period) are ignored, and only the first positive one in a cycle counts.
  const tests = [...(signs.positiveTests ?? [])].sort();
  const testedOvulation = (start: string, end: string | null) => {
    if (hormonal) return null;
    const t = tests.find((d) => d >= addDays(start, 5) && d <= todayIso && (!end || d < end));
    return t ? daysBetween(start, t) + 2 : null;
  };
  const last = ps[ps.length - 1] as Period | undefined;
  // The latest period, still open in its first 10 days: it can be ended, and counts as bleeding through today
  const open = last && !last.end_date && daysBetween(last.start_date, todayIso) <= 9 ? last : null;
  const bleedOf = (p: Period) => periodDays(p) ?? (p === open ? Math.max(bleed, daysBetween(p.start_date, todayIso) + 1) : bleed);

  // The span a period blocks for another start: at least 10 days, 14 while it's still open
  const blocked = (p: Period): [string, string] => [
    p.start_date,
    p.end_date ? [p.end_date, addDays(p.start_date, 9)].sort()[1] : addDays(p.start_date, MAX_PERIOD - 1),
  ];

  // What can be logged on a day: start a period (new, or move a nearby one's start), end one, remove one
  function actions(date: string) {
    const out: { start?: string; end?: string; remove?: string } = {};
    if (date > todayIso) return out;
    const clash = ps.filter((p) => {
      const [a, b] = blocked(p);
      return date <= b && a <= addDays(date, MAX_PERIOD - 1); // a new period starts open
    });
    if (!clash.length) out.start = 'new';
    else if (clash.length === 1 && date < clash[0].start_date && daysBetween(date, clash[0].end_date ?? clash[0].start_date) < MAX_PERIOD)
      out.start = clash[0].id;
    const p = ps[lastStartOnOrBefore(ps, date)];
    if (p) {
      if (date > p.start_date && date <= blocked(p)[1] && daysBetween(p.start_date, date) < MAX_PERIOD && date !== p.end_date) out.end = p.id;
      if (date <= (p.end_date ?? addDays(p.start_date, bleedOf(p) - 1))) out.remove = p.id;
    }
    return out;
  }

  if (!last) return { summary: null, day: () => null, actions, history: [] };

  // Irregular-bleeding birth control: logged periods only, nothing predicted
  const predicts = !hormonal || !!breaks;
  // Ovulation confirmed by a test in this cycle: the next period comes about 14 days after it
  const tested = testedOvulation(last.start_date, null);
  const curLength = tested ? tested + 14 : length;
  // A schedule is exact; a natural cycle comes as a window around the likely day, narrower once ovulation is known
  const spread = hormonal ? 0 : tested ? 1 : spreadOf(lengths);

  let nextStart = addDays(last.start_date, curLength);
  if (breaks) {
    // The first break week not over yet, skipping the one whose bleed is already logged
    const off = breaks.every - breaks.days;
    nextStart = addDays(breaks.from, Math.floor(daysBetween(breaks.from, todayIso) / breaks.every) * breaks.every + off);
    if (addDays(nextStart, breaks.days - 1) < todayIso || last.start_date >= addDays(nextStart, -3)) nextStart = addDays(nextStart, breaks.every);
  }
  const earliest = addDays(nextStart, -spread);
  const latest = addDays(nextStart, spread);
  const daysUntil = daysBetween(todayIso, nextStart);
  // Late only once the whole window has passed; a missed break bleed isn't "late" (the contraception page covers it)
  const late = !hormonal && todayIso > latest;
  // Between the likely day and the end of the window: it could start any day now
  const due = predicts && daysUntil <= 0 && !late;
  const stale = !hormonal && -daysUntil >= length;
  // Where predictions pick up: the expected start, or today once that has passed
  const firstFuture = breaks || nextStart > todayIso ? nextStart : todayIso;

  function day(date: string): DayInfo | null {
    const i = lastStartOnOrBefore(ps, date);
    if (i < 0) return null;
    const p = ps[i];
    const next = ps[i + 1];
    const n = daysBetween(p.start_date, date) + 1;
    const b = bleedOf(p);
    const period: DayInfo['period'] = n <= b ? (date <= todayIso ? 'logged' : 'predicted') : null;
    if (next) {
      // A finished cycle keeps its own length, unless the gap was a missed log
      const actual = daysBetween(p.start_date, next.start_date);
      const own = inRange(actual) ? actual : length;
      return hormonal ? bare(n, period) : info(n, layout(own, b, testedOvulation(p.start_date, next.start_date) ?? own - 14), period);
    }
    const nothing: DayInfo = { day: n, phase: null, ovulation: false, period };
    const here = layout(curLength, b, tested ?? curLength - 14);
    if (!predicts || stale) return hormonal ? bare(n, period) : n <= curLength ? info(n, here, period) : nothing;

    if (breaks) {
      // Bleeds come in the break week of each pack or ring cycle, as far as AHEAD cycles out
      if (period || date < todayIso) return bare(n, period);
      const d = daysBetween(nextStart, date);
      const k = Math.floor(d / breaks.every);
      return bare(n, d >= 0 && k < AHEAD && d - k * breaks.every < breaks.days ? 'predicted' : null);
    }

    if (date < firstFuture) {
      // This cycle. Past the expected start (and before today): nothing to show
      if (n > curLength) return nothing;
      const out = info(n, here, period);
      // The days before the likely start that it could come early
      if (!period && date >= todayIso && date >= earliest) out.period = 'possible';
      return out;
    }
    // Due today: keep counting this cycle, nothing is logged yet
    if (date === todayIso && !period) return { ...nothing, period: late ? 'possible' : 'predicted' };
    // Late: the period could come any day, so only its days from today show, as possible
    if (late) return { ...nothing, period: period ?? (daysBetween(todayIso, date) < bleed ? 'possible' : null) };

    // The projected cycles, from where predictions pick up
    const d = daysBetween(firstFuture, date);
    const k = Math.floor(d / length);
    const projected = d - k * length + 1;
    if (k >= AHEAD) return { day: projected, phase: null, ovulation: false, period: null };
    const out = info(projected, layout(length, bleed), projected <= bleed ? 'predicted' : null);
    // Either side of each predicted period: the days it could also fall on
    if (!out.period && (projected <= bleed + spread || (projected > length - spread && k + 1 < AHEAD))) out.period = 'possible';
    return out;
  }

  // The pack, patch or ring cycle today falls in: active days up to `breakFrom`, then the break through `to`
  const packStart = breaks && addDays(breaks.from, Math.floor(daysBetween(breaks.from, todayIso) / breaks.every) * breaks.every);
  const pack = breaks && packStart
    ? { from: packStart, breakFrom: addDays(packStart, breaks.every - breaks.days), to: addDays(packStart, breaks.every - 1) }
    : null;

  const current = layout(curLength, bleedOf(last), tested ?? curLength - 14);
  const windowFrom = (start: string, l: Layout) => ({
    start: addDays(start, l.fertileStart - 1),
    end: addDays(start, l.ovulation - 1),
    ovulation: addDays(start, l.ovulation - 1),
  });
  const thisWindow = windowFrom(last.start_date, current);

  return {
    summary: {
      length,
      bleed,
      basedOn: breaks ? 0 : lengths.length,
      // Where the length comes from: the birth control schedule, the logged cycles, the usual length they gave, or a typical 28
      source: (breaks ? 'method' : lengths.length ? 'history' : usual.cycle !== null ? 'usual' : 'typical') as 'method' | 'history' | 'usual' | 'typical',
      // Their usual length is part of the average (fewer than 6 logged cycles)
      withUsual: !breaks && usual.cycle !== null && lengths.length < RECENT,
      // This cycle's ovulation day, from a positive test; null when it's an estimate
      tested,
      start: last.start_date,
      day: daysBetween(last.start_date, todayIso) + 1,
      phase: day(todayIso)!.phase,
      // null on birth control that makes bleeding irregular: no next period is predicted
      nextStart: predicts ? nextStart : null,
      earliest: predicts ? earliest : null,
      latest: predicts ? latest : null,
      daysUntil: predicts ? daysUntil : null,
      late,
      due,
      stale,
      // The phase layout; null on hormonal birth control (no ovulation to place)
      layout: hormonal ? null : current,
      // What the header's bar shows instead on a schedule with breaks; null otherwise
      pack,
      fertile: hormonal || late ? null : todayIso <= thisWindow.end ? thisWindow : windowFrom(firstFuture, layout(length, bleed)),
      openPeriod: open,
      // Birth control shaping the predictions: a pack, patch or ring's breaks, or irregular bleeding
      method: (hormonal ? (breaks ? 'breaks' : 'irregular') : null) as 'breaks' | 'irregular' | null,
    },
    day,
    actions,
    history: ps
      .map((p, i) => {
        const length = ps[i + 1] ? daysBetween(p.start_date, ps[i + 1].start_date) : null;
        // A gap outside 21-45 days is most likely a missed log, so it isn't counted in the average
        return { start: p.start_date, length, bleed: periodDays(p), counted: length === null || inRange(length) };
      })
      .reverse(),
  };
}

export type CycleModel = ReturnType<typeof cycleModel>;
export type CycleSummary = NonNullable<CycleModel['summary']>;
