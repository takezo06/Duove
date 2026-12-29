// Run: node scripts/cycle.check.ts
import assert from 'node:assert/strict';
import { addDays, cycleModel, daysBetween, isoDay, showsCycle, spreadOf } from '../src/lib/cycle.ts';
import { hormonalOf, type Method } from '../src/lib/contraception.ts';

const p = (id: string, start_date: string, end_date: string | null = null) => ({ id, start_date, end_date });

// Local calendar days, never UTC: 23:30 local is still that day
assert.equal(isoDay(new Date(2026, 9, 17, 23, 30)), '2026-10-17');
assert.equal(isoDay(new Date(2026, 9, 17, 0, 5)), '2026-10-17');
assert.equal(addDays('2026-10-30', 3), '2026-11-02');
assert.equal(addDays('2026-03-01', -1), '2026-02-28');
assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2); // across a DST change
assert.equal(daysBetween('2026-10-17', '2026-10-10'), -7);

// No periods: nothing to predict
assert.equal(cycleModel([], '2026-10-17').summary, null);

// Two logged periods, 27 days apart, 5 days each
const two = [p('b', '2026-09-21', '2026-09-25'), p('a', '2026-08-25', '2026-08-29')]; // unsorted on purpose
let m = cycleModel(two, '2026-10-17');
let s = m.summary!;
assert.equal(s.length, 27); assert.equal(s.bleed, 5); assert.equal(s.basedOn, 1);
assert.equal(s.start, '2026-09-21'); assert.equal(s.day, 27);
assert.equal(s.nextStart, '2026-10-18'); assert.equal(s.daysUntil, 1);
assert.equal(s.late, false); assert.equal(s.stale, false);
assert.equal(s.phase, 'luteal');
// Ovulation 14 days before the next period (day 13), fertile window the 6 days ending on it
assert.deepEqual(s.layout, { length: 27, bleed: 5, fertileStart: 8, ovulation: 13 });
// This cycle's window has passed, so it shows the next one
assert.deepEqual(s.fertile, { start: '2026-10-25', end: '2026-10-30', ovulation: '2026-10-30' });
assert.equal(s.openPeriod, null);

// Days: logged period, predicted period, phases, ovulation, before any data
assert.deepEqual(m.day('2026-09-23'), { day: 3, phase: 'menstrual', ovulation: false, period: 'logged' });
assert.deepEqual(m.day('2026-10-18'), { day: 1, phase: 'menstrual', ovulation: false, period: 'predicted' });
assert.deepEqual(m.day('2026-10-22'), { day: 5, phase: 'menstrual', ovulation: false, period: 'predicted' });
// The window either side of the likely start: 2 days with one cycle to go on
assert.equal(s.earliest, '2026-10-16'); assert.equal(s.latest, '2026-10-20'); assert.equal(s.due, false);
assert.equal(s.source, 'history'); assert.equal(s.method, null);
assert.equal(m.day('2026-10-16')!.period, null); // before today: no predictions in the past
assert.deepEqual(m.day('2026-10-17'), { day: 27, phase: 'luteal', ovulation: false, period: 'possible' }); // could come early
assert.deepEqual(m.day('2026-10-23'), { day: 6, phase: 'follicular', ovulation: false, period: 'possible' }); // or late
assert.equal(m.day('2026-10-24')!.period, 'possible');
assert.deepEqual(m.day('2026-10-25'), { day: 8, phase: 'fertile', ovulation: false, period: null });
assert.deepEqual(m.day('2026-10-30'), { day: 13, phase: 'fertile', ovulation: true, period: null });
assert.deepEqual(m.day('2026-10-31'), { day: 14, phase: 'luteal', ovulation: false, period: null });
assert.deepEqual(m.day('2026-11-14'), { day: 1, phase: 'menstrual', ovulation: false, period: 'predicted' }); // two cycles ahead
assert.equal(m.day('2026-11-12')!.period, 'possible');
// Three cycles ahead and no further: the fourth has no predictions
assert.deepEqual(m.day('2027-01-06'), { day: 27, phase: 'luteal', ovulation: false, period: null });
assert.deepEqual(m.day('2027-01-07'), { day: 1, phase: null, ovulation: false, period: null });
assert.equal(m.day('2026-08-24'), null);
// A past cycle uses its own length (27), not a projection from today
assert.equal(m.day('2026-09-06')!.ovulation, true);
assert.equal(m.day('2026-09-07')!.phase, 'luteal');

// Today inside the fertile window shows this cycle's window
s = cycleModel(two, '2026-09-30').summary!;
assert.deepEqual(s.fertile, { start: '2026-09-28', end: '2026-10-03', ovulation: '2026-10-03' });
assert.equal(s.phase, 'fertile');

// Predicted start day: due today, not late
m = cycleModel(two, '2026-10-18');
s = m.summary!;
assert.equal(s.daysUntil, 0); assert.equal(s.late, false); assert.equal(s.due, true);
assert.deepEqual(m.day('2026-10-18'), { day: 28, phase: null, ovulation: false, period: 'predicted' }); // same count as the header
assert.deepEqual(m.day('2026-10-19'), { day: 2, phase: 'menstrual', ovulation: false, period: 'predicted' });

// Past the likely day but inside the window: not late, it could start any day, predictions move to today
m = cycleModel(two, '2026-10-19');
s = m.summary!;
assert.equal(s.daysUntil, -1); assert.equal(s.late, false); assert.equal(s.due, true);
assert.deepEqual(m.day('2026-10-18'), { day: 28, phase: null, ovulation: false, period: null }); // yesterday: nothing logged
assert.deepEqual(m.day('2026-10-19'), { day: 29, phase: null, ovulation: false, period: 'predicted' });
assert.deepEqual(m.day('2026-10-20'), { day: 2, phase: 'menstrual', ovulation: false, period: 'predicted' });
assert.deepEqual(s.fertile, { start: '2026-10-26', end: '2026-10-31', ovulation: '2026-10-31' });
// The last day of the window is still not late; the day after is
assert.equal(cycleModel(two, '2026-10-20').summary!.late, false);
assert.equal(cycleModel(two, '2026-10-21').summary!.late, true);

// One open period: defaults, and it can be ended
m = cycleModel([p('a', '2026-10-10')], '2026-10-17');
s = m.summary!;
assert.equal(s.length, 28); assert.equal(s.bleed, 5); assert.equal(s.basedOn, 0);
assert.equal(s.day, 8); assert.equal(s.phase, 'menstrual'); // still open on day 8: still a period
assert.equal(s.openPeriod?.id, 'a');
assert.equal(m.day('2026-10-17')!.period, 'logged');
assert.equal(m.day('2026-10-18')!.period, null);
assert.deepEqual(m.actions('2026-10-16'), { end: 'a', remove: 'a' });
// Ten days in, it stops asking and falls back to the average
m = cycleModel([p('a', '2026-10-10')], '2026-10-20');
assert.equal(m.summary!.openPeriod, null);
assert.equal(m.day('2026-10-15')!.period, null);
// An open period that starts today is still in progress: today logged, the rest predicted
m = cycleModel([p('a', '2026-10-17')], '2026-10-17');
assert.equal(m.day('2026-10-17')!.period, 'logged');
assert.equal(m.day('2026-10-18')!.period, 'predicted');

// Late (past the window): days counted on, and only the period itself shows, from today, as possible
const late = [p('a', '2026-08-04', '2026-08-08'), p('b', '2026-09-01', '2026-09-05')];
m = cycleModel(late, '2026-10-17');
s = m.summary!;
assert.equal(s.nextStart, '2026-09-29'); assert.equal(s.daysUntil, -18);
assert.equal(s.late, true); assert.equal(s.stale, false);
assert.equal(s.day, 47); assert.equal(s.phase, null); assert.equal(s.fertile, null);
assert.deepEqual(m.day('2026-10-05'), { day: 35, phase: null, ovulation: false, period: null });
assert.deepEqual(m.day('2026-10-17'), { day: 47, phase: null, ovulation: false, period: 'possible' });
assert.deepEqual(m.day('2026-10-20'), { day: 50, phase: null, ovulation: false, period: 'possible' });
assert.deepEqual(m.day('2026-10-22'), { day: 52, phase: null, ovulation: false, period: null });
// A whole cycle overdue reads as stale
assert.equal(cycleModel(late, '2026-12-20').summary!.stale, true);

// Gaps from a missed log don't count toward the average, and a long gap has no phases past the average
const gap = [p('a', '2026-03-01', '2026-03-05'), p('b', '2026-05-01', '2026-05-05'), p('c', '2026-05-29', '2026-06-02')];
m = cycleModel(gap, '2026-06-10');
assert.equal(m.summary!.length, 28); assert.equal(m.summary!.basedOn, 1);
assert.equal(m.day('2026-04-10')!.phase, null); // day 41 of a 61-day gap
assert.equal(m.day('2026-03-08')!.phase, 'follicular'); // day 8 of an assumed 28

// Average uses the last 6 cycles, bleeding uses closed periods of 1 to 10 days
// 44 days, then six of 26: all seven would average 29
const many = ['2025-11-01', '2025-12-15', '2026-01-10', '2026-02-05', '2026-03-03', '2026-03-29', '2026-04-24', '2026-05-20']
  .map((d, i) => p(`m${i}`, d, addDays(d, i === 7 ? 11 : 3))); // last one 12 days: ignored
s = cycleModel(many, '2026-05-22').summary!;
assert.equal(s.length, 26); assert.equal(s.basedOn, 6); assert.equal(s.bleed, 4);
// Six cycles of the same length: the narrowest window, one day either side
assert.equal(s.earliest, '2026-06-14'); assert.equal(s.latest, '2026-06-16');
assert.equal(spreadOf([26, 27]), 2); // too few to tell
assert.equal(spreadOf([26, 26, 26]), 1);
assert.equal(spreadOf([26, 29, 30]), 2);
assert.equal(spreadOf([22, 40, 30]), 4); // capped
// Futures don't count
s = cycleModel([...two, p('f', '2026-10-30')], '2026-10-17').summary!;
assert.equal(s.start, '2026-09-21');

// Short cycle: the fertile window starts after bleeding, ovulation never inside it
assert.deepEqual(cycleModel([p('a', '2026-09-01', '2026-09-07'), p('b', '2026-09-22', '2026-09-28')], '2026-09-30').summary!.layout,
  { length: 21, bleed: 7, fertileStart: 8, ovulation: 8 });

// What you can do on a day
m = cycleModel([p('a', '2026-09-21', '2026-09-25')], '2026-10-17');
assert.deepEqual(m.actions('2026-10-18'), {}); // the future
assert.deepEqual(m.actions('2026-10-10'), { start: 'new' });
assert.deepEqual(m.actions('2026-09-21'), { remove: 'a' });
assert.deepEqual(m.actions('2026-09-23'), { end: 'a', remove: 'a' });
assert.deepEqual(m.actions('2026-09-25'), { remove: 'a' }); // already the end
assert.deepEqual(m.actions('2026-09-30'), { end: 'a' }); // just after: extend it
assert.deepEqual(m.actions('2026-09-15'), { start: 'a' }); // just before: move the start
assert.deepEqual(m.actions('2026-09-12'), { start: 'a' }); // 14 days with the end
assert.deepEqual(m.actions('2026-09-11'), {}); // open, it would reach past 21 Sep, and moving would make 15 days
assert.deepEqual(m.actions('2026-09-08'), {});
assert.deepEqual(m.actions('2026-09-07'), { start: 'new' });
// Moving the start can't make a period longer than 14 days
m = cycleModel([p('a', '2026-09-21', '2026-09-30')], '2026-10-17');
assert.deepEqual(m.actions('2026-09-15'), {});
// An open period can be ended on any of its first 14 days
m = cycleModel([p('a', '2026-10-10')], '2026-10-30');
assert.deepEqual(m.actions('2026-10-23'), { end: 'a' });
assert.deepEqual(m.actions('2026-10-24'), { start: 'new' });

// Past cycles, newest first
assert.deepEqual(cycleModel(two, '2026-10-17').history, [
  { start: '2026-09-21', length: null, bleed: 5, counted: true },
  { start: '2026-08-25', length: 27, bleed: 5, counted: true },
]);

// A gap from a missed log isn't counted
assert.deepEqual(cycleModel(gap, '2026-06-10').history.map((h) => h.counted), [true, true, false]);

// Birth control. hormonalOf turns a method into what cycleModel needs
const method = (over: Partial<Method>): Method =>
  ({ id: 'x', method: 'pill_combined', details: { pack: '21_7' }, started_on: '2026-09-01', ended_on: null, shared: false, ...over });
assert.deepEqual(hormonalOf(method({}), '2026-10-17'), { breaks: { from: '2026-09-01', every: 28, days: 7 } });
assert.deepEqual(hormonalOf(method({ details: { pack: '84_7' } }), '2026-10-17'), { breaks: { from: '2026-09-01', every: 91, days: 7 } });
assert.deepEqual(hormonalOf(method({ details: { pack: '28' } }), '2026-10-17'), { breaks: null }); // no break, no bleed to place
assert.deepEqual(hormonalOf(method({ method: 'ring_monthly', details: {} }), '2026-10-17'), { breaks: { from: '2026-09-01', every: 28, days: 7 } });
assert.deepEqual(hormonalOf(method({ method: 'iud_hormonal', details: {} }), '2026-10-17'), { breaks: null });
assert.equal(hormonalOf(method({ method: 'iud_copper', details: {} }), '2026-10-17'), null); // no hormones: a natural cycle
assert.equal(hormonalOf(method({ ended_on: '2026-10-01' }), '2026-10-17'), null);
assert.equal(hormonalOf(method({ started_on: '2026-10-20' }), '2026-10-17'), null); // not started yet
assert.equal(hormonalOf(null, '2026-10-17'), null);

// A 21+7 pack from 1 Sep: the bleed comes in the break week (20 to 26 Oct), no fertile days or ovulation
m = cycleModel(two, '2026-10-17', hormonalOf(method({}), '2026-10-17'));
s = m.summary!;
assert.equal(s.nextStart, '2026-10-20'); assert.equal(s.earliest, '2026-10-20'); assert.equal(s.latest, '2026-10-20');
assert.equal(s.length, 28); assert.equal(s.bleed, 7); assert.equal(s.source, 'method'); assert.equal(s.method, 'breaks');
assert.equal(s.fertile, null); assert.equal(s.layout, null); assert.equal(s.phase, null); assert.equal(s.late, false);
// The bar is the pack today falls in, on its first day, its last and the next pack's first; none without breaks
const packAt = (day: string, breaks: { from: string; every: number; days: number } | null = { from: '2026-12-26', every: 28, days: 7 }) =>
  cycleModel([p('a', '2026-12-22', '2026-12-25')], day, { breaks }).summary!.pack;
const firstPack = { from: '2026-12-26', breakFrom: '2027-01-16', to: '2027-01-22' };
for (const day of ['2026-12-26', '2026-12-29', '2027-01-16', '2027-01-22']) assert.deepEqual(packAt(day), firstPack);
assert.equal(packAt('2027-01-23')!.from, '2027-01-23');
assert.equal(packAt('2026-12-29', null), null);
assert.equal(cycleModel([p('a', '2026-12-22', '2026-12-25')], '2026-12-29').summary!.pack, null);
assert.deepEqual(m.day('2026-10-19'), { day: 29, phase: null, ovulation: false, period: null });
assert.deepEqual(m.day('2026-10-20'), { day: 30, phase: 'menstrual', ovulation: false, period: 'predicted' });
assert.equal(m.day('2026-10-26')!.period, 'predicted');
assert.equal(m.day('2026-10-27')!.period, null);
assert.deepEqual(m.day('2026-09-23'), { day: 3, phase: 'menstrual', ovulation: false, period: 'logged' }); // logged stays
assert.equal(m.day('2026-09-28')!.phase, null); // no follicular or fertile phase on the pill
assert.equal(m.day('2026-12-15')!.period, 'predicted'); // third break
assert.equal(m.day('2027-01-12')!.period, null); // fourth: too far
// In the break, not logged yet: due; once its bleed is logged, the next break is next
s = cycleModel(two, '2026-10-21', hormonalOf(method({}), '2026-10-21')).summary!;
assert.equal(s.nextStart, '2026-10-20'); assert.equal(s.due, true); assert.equal(s.late, false);
s = cycleModel([...two, p('w', '2026-10-21')], '2026-10-22', hormonalOf(method({}), '2026-10-22')).summary!;
assert.equal(s.nextStart, '2026-11-17');
// A missed break bleed is never "late"
assert.equal(cycleModel(two, '2026-11-05', hormonalOf(method({}), '2026-11-05')).summary!.late, false);
// 84+7 extended pack: a 91-day cycle, as Flo does
s = cycleModel(two, '2026-10-17', hormonalOf(method({ details: { pack: '84_7' } }), '2026-10-17')).summary!;
assert.equal(s.length, 91); assert.equal(s.nextStart, '2026-11-24');

// Hormonal IUD (or mini pill, shot, implant): logged periods only, nothing predicted
m = cycleModel(two, '2026-10-17', hormonalOf(method({ method: 'iud_hormonal', details: {} }), '2026-10-17'));
s = m.summary!;
assert.equal(s.method, 'irregular'); assert.equal(s.nextStart, null); assert.equal(s.daysUntil, null);
assert.equal(s.fertile, null); assert.equal(s.late, false); assert.equal(s.stale, false); assert.equal(s.due, false);
assert.equal(m.day('2026-10-18')!.period, null);
assert.equal(m.day('2026-10-30')!.ovulation, false);
assert.deepEqual(m.day('2026-09-23'), { day: 3, phase: 'menstrual', ovulation: false, period: 'logged' });
// Months later it still doesn't call anything late or stale
s = cycleModel(two, '2027-02-01', hormonalOf(method({ method: 'iud_hormonal', details: {} }), '2027-02-01')).summary!;
assert.equal(s.late, false); assert.equal(s.stale, false);

// Usual lengths from the profile: they stand in until there's history, then count as one more cycle until there are 6
s = cycleModel([p('a', '2026-10-10')], '2026-10-17', null, { usual: { cycle: 32, period: 6 } }).summary!;
assert.equal(s.length, 32); assert.equal(s.bleed, 6); assert.equal(s.source, 'usual'); assert.equal(s.withUsual, true);
assert.equal(s.nextStart, '2026-11-11');
s = cycleModel(two, '2026-10-17', null, { usual: { cycle: 31, period: null } }).summary!;
assert.equal(s.length, 29); assert.equal(s.basedOn, 1); assert.equal(s.source, 'history'); assert.equal(s.withUsual, true);
s = cycleModel(many, '2026-05-22', null, { usual: { cycle: 40, period: 9 } }).summary!;
assert.equal(s.length, 26); assert.equal(s.bleed, 4); assert.equal(s.withUsual, false); // 6 logged cycles: history only

// A positive ovulation test: ovulation the next day, the next period about 14 days after it, a narrower window
m = cycleModel(two, '2026-10-05', null, { positiveTests: ['2026-10-01'] });
s = m.summary!;
assert.equal(s.tested, 12);
assert.deepEqual(s.layout, { length: 26, bleed: 5, fertileStart: 7, ovulation: 12 });
// This cycle's window (27 Sep to 2 Oct) is over by 5 Oct, so the card shows the next one, from 17 Oct
assert.deepEqual(s.fertile, { start: '2026-10-24', end: '2026-10-29', ovulation: '2026-10-29' });
// On the day of the test, the window ends tomorrow, on the tested ovulation
assert.deepEqual(cycleModel(two, '2026-10-01', null, { positiveTests: ['2026-10-01'] }).summary!.fertile, { start: '2026-09-27', end: '2026-10-02', ovulation: '2026-10-02' });
assert.equal(s.nextStart, '2026-10-17'); assert.equal(s.earliest, '2026-10-16'); assert.equal(s.latest, '2026-10-18');
assert.equal(s.length, 27); // the average itself doesn't change
assert.equal(m.day('2026-10-02')!.ovulation, true);
assert.equal(m.day('2026-10-03')!.phase, 'luteal');
// A test during the period, one in the future, or on birth control: ignored
assert.equal(cycleModel(two, '2026-10-05', null, { positiveTests: ['2026-09-23'] }).summary!.tested, null);
assert.equal(cycleModel(two, '2026-10-05', null, { positiveTests: ['2026-10-09'] }).summary!.tested, null);
assert.equal(cycleModel(two, '2026-10-05', hormonalOf(method({}), '2026-10-05'), { positiveTests: ['2026-10-01'] }).summary!.tested, null);
// Only the first positive test in a cycle counts
assert.equal(cycleModel(two, '2026-10-05', null, { positiveTests: ['2026-10-03', '2026-10-01'] }).summary!.tested, 12);
// A finished cycle shows its tested ovulation too
m = cycleModel(two, '2026-10-17', null, { positiveTests: ['2026-08-30'] });
assert.equal(m.day('2026-08-31')!.ovulation, true);
assert.equal(m.day('2026-09-06')!.ovulation, false);
assert.equal(m.summary!.tested, null); // not in this cycle

// Whose cycle shows: anyone who said yes; without an answer, only with 2 or more logged periods
assert.equal(showsCycle(true, 0), true);
assert.equal(showsCycle(false, 5), false);
assert.equal(showsCycle(null, 0), false);
assert.equal(showsCycle(null, 1), false);
assert.equal(showsCycle(null, 2), true);

console.log('cycle: all checks passed');
