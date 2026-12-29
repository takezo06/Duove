// Stands in for axios: answers backend calls from mocks/data.ts, keyed by path.
// Unknown paths resolve to an empty object and log a warning so gaps are easy to spot.
import * as d from './data';
import { addDays, showsCycle, today } from '../../src/lib/cycle';
import { cycleStart, type ContraEvent, type Method } from '../../src/lib/contraception';

type Res = { data: unknown };
const ok = (data: unknown): Res => ({ data });
const notFound = () => Promise.reject({ response: { status: 404, data: { error: 'No active relationship' } } });
const forbidden = () => Promise.reject({ response: { status: 403, data: { error: 'Only the partner with periods sets contraception here.' } } });
const tracksCycle = (p: typeof d.me | typeof d.partner) => showsCycle(p.has_periods, d.periods[p.id].length);
const contraOf = () => d.contraception[d.me.id];
// push preferences per event kind, all on by default
const pushPrefs: Record<string, boolean> = { letter: true, craving_added: true, craving_fulfilled: true, qa_answered: true, qa_revealed: true, partner_joined: true };
const pathOf = (url: string) => new URL(url, location.origin).pathname.replace(/^.*\/functions\/v1/, '');

// ?slow: every GET waits a random 1-3s so loading states can be checked
const slow = new URLSearchParams(location.search).has('slow');

async function get(url: string, config: { params?: Record<string, unknown> } = {}): Promise<Res> {
  const path = pathOf(url);
  if (slow) await new Promise((r) => setTimeout(r, 1000 + Math.random() * 2000));
  const q = { ...Object.fromEntries(new URL(url, location.origin).searchParams), ...config.params };
  if (path.startsWith('/relationships/pending')) return ok(d.paired ? null : { invite_code: 'K7Q2M9XD' });
  if (!d.paired && /^\/(relationships|cycles|contraception|cravings|qa|love-letters)/.test(path)) return notFound();
  if (path === '/home') {
    // like the function: every piece its own route would answer, or nulls when not paired
    const { display_name, avatar_url } = d.me;
    const profile = { display_name, avatar_url };
    if (!d.paired) return ok({ profile, stats: null, overview: null, cravings: [], letter: null, question: null, contraception: null });
    const base = url.replace(/\/home.*$/, '');
    const piece = async (p: string) => (await get(base + p)).data as never;
    const [overview, contraception]: [unknown, { me: { method: unknown }; partner: { shared: boolean; method?: unknown } }] = await Promise.all([piece('/cycles/overview'), piece('/contraception/overview')]);
    const letter = d.letters[0];
    const q0 = d.question;
    return ok({
      profile, stats: d.stats, overview, cravings: d.cravings,
      letter: letter ? { heading: letter.heading, sender_name: letter.sender_name } : null,
      question: q0 ? { question_text: q0.question.question_text, youAnswered: !!q0.yourAnswer, partnerAnswered: q0.partnerAnswered } : null,
      contraception: { me: { method: contraception.me.method }, partner: contraception.partner.shared ? { shared: true, method: contraception.partner.method } : { shared: false } },
    });
  }
  if (path === '/relationships/stats') return ok(d.stats);
  if (path === '/relationships/me') return ok({ relationship: d.relationship, partner: d.partner });
  if (path === '/cravings') return ok(d.cravings);
  if (path === '/love-letters') {
    if (q.id) return ok(d.letters.filter((l) => l.id === q.id));
    const older = q.before ? d.letters.filter((l) => l.created_at < String(q.before)) : d.letters;
    if (q.before) await new Promise((r) => setTimeout(r, 400)); // let the "loading more" state show
    return ok(older.slice(0, Number(q.limit) || 20));
  }
  if (path === '/love-letters/search-song')
    return ok([
      { id: '4iV5W9uYEdYUVa79Axb7Rh', name: 'Here Comes the Sun', artist: 'The Beatles', albumArt: '' },
      { id: '3n3Ppam7vgaVa1iaRUc9Lp', name: 'Mr. Brightside', artist: 'The Killers', albumArt: '' },
    ]);
  if (path === '/qa/current')
    return d.question ? ok(d.question) : Promise.reject({ response: { status: 404, data: { error: 'No questions available' } } });
  if (path === '/qa/history') {
    const older = q.before ? d.qaHistory.filter((h) => h.assigned_date < String(q.before)) : d.qaHistory;
    const page = older.slice(0, Number(q.limit) || 20);
    const hasMore = older.length > page.length;
    const { display_name, avatar_url } = d.partner;
    return ok({ items: page, hasMore, nextCursor: hasMore ? page[page.length - 1].assigned_date : null, partner: q.before ? null : { display_name, avatar_url } });
  }
  if (path === '/qa/categories') return ok(d.qaCategories);
  if (path === '/cycles/overview') {
    // copies, like a real response, so later writes don't change what the page already holds
    const periodsOf = (p: typeof d.me | typeof d.partner) => d.periods[p.id].map((x) => ({ ...x }));
    const theirs = periodsOf(d.partner);
    const shared = showsCycle(d.partner.has_periods, theirs.length);
    const testsOf = (id: string) => d.symptomLogs[id].filter((l) => l.ovulation_test === 'positive').map((l) => l.log_date).sort();
    const usualOf = (p: { usual_cycle_length?: number | null; usual_period_length?: number | null }) => ({ cycle: p.usual_cycle_length ?? null, period: p.usual_period_length ?? null });
    return ok({
      me: { name: d.me.display_name, hasPeriods: d.me.has_periods, periods: periodsOf(d.me), usual: usualOf(d.me), positiveTests: testsOf(d.me.id) },
      // same rule as the function: a partner's cycle data only when their cycle is shared
      partner: {
        name: d.partner.display_name, hasPeriods: d.partner.has_periods, periods: shared ? theirs : [],
        usual: shared ? usualOf(d.partner) : { cycle: null, period: null }, positiveTests: shared ? testsOf(d.partner.id) : [],
      },
    });
  }
  if (path === '/cycles/symptoms' || path === '/cycles/partner/symptoms') {
    const owner = path === '/cycles/symptoms' ? d.me : d.partner;
    if (owner === d.partner && !showsCycle(d.partner.has_periods, d.periods[d.partner.id].length)) return ok([]);
    return ok(d.symptomLogs[owner.id].filter((l) => (!q.from || l.log_date >= String(q.from)) && (!q.to || l.log_date <= String(q.to))));
  }
  if (path === '/contraception/overview') {
    const mine = d.contraception[d.me.id];
    const theirs = d.contraception[d.partner.id];
    const current = theirs.methods.find((m) => !m.ended_on);
    // same rules as the function: the partner's method only while shared and they track; never uses or emergency contraception
    const shared = !!current?.shared && tracksCycle(d.partner);
    // and only the logs of the pack or cycle in use now, nothing older
    const theirStart = current ? cycleStart(current as Method, theirs.events as ContraEvent[], today()) : '';
    const method = mine.methods.find((m) => !m.ended_on) ?? null;
    const from = addDays(today(), -180);
    return ok(structuredClone({
      me: {
        method, past: mine.methods.filter((m) => m.ended_on), events: mine.events.filter((e) => e.on_date >= from), from,
        first: mine.events.filter((e) => e.method_id === method?.id).map((e) => e.on_date).sort()[0] ?? null,
      },
      partner: shared ? { shared, method: current, events: theirs.events.filter((e) => e.method_id === current!.id && e.on_date >= theirStart && !['used', 'emergency'].includes(e.kind)) } : { shared: false },
    }));
  }
  if (path === '/contraception/events') {
    await new Promise((r) => setTimeout(r, 400)); // let the loading days show
    return ok(contraOf().events.filter((e) => e.on_date >= String(q.from) && e.on_date <= String(q.to)).sort((a, b) => a.on_date.localeCompare(b.on_date)));
  }
  if (path === '/notifications/unread-count') return ok({ count: d.notifications.filter((n) => !n.read).length });
  if (path === '/notifications') {
    if (!d.paired) return notFound();
    const older = q.before ? d.notifications.filter((n) => n.created_at < String(q.before)) : d.notifications;
    return ok(older.slice(0, Number(q.limit) || 30));
  }
  if (path === '/push/prefs') return ok({ ...pushPrefs });
  if (path === '/push/key') return ok({ publicKey: '' });
  if (path === '/profile') return ok({ ...d.me, created_at: d.stats.user.account_created });
  console.warn('[mock axios] unmocked GET', path);
  return ok({});
}

async function patch(url: string, body: Record<string, string | null> = {}): Promise<Res> {
  const contraMethod = pathOf(url).match(/^\/contraception\/method\/(.+)$/);
  if (contraMethod) {
    const v = body as unknown as Record<string, unknown>;
    if (('details' in v || 'started_on' in v || v.shared === true) && !tracksCycle(d.me)) return forbidden();
    const m = contraOf().methods.find((x) => x.id === contraMethod[1])!;
    Object.assign(m, v);
    return ok({ ...m });
  }
  const period = pathOf(url).match(/^\/cycles\/log\/(.+)$/);
  if (period) {
    const mine = d.periods[d.me.id];
    const i = mine.findIndex((p) => p.id === period[1]);
    mine[i] = { ...mine[i], ...body };
    return ok(mine[i]);
  }
  if (pathOf(url) === '/push/prefs') {
    // like the function: only known kinds with boolean values count, the rest is ignored
    const incoming = body as unknown as Record<string, unknown>;
    for (const k of Object.keys(pushPrefs)) if (typeof incoming[k] === 'boolean') pushPrefs[k] = incoming[k] as boolean;
    return ok({ ...pushPrefs });
  }
  if (pathOf(url) === '/profile') {
    if (body.avatar_url) body = { ...body, avatar_url: photos.get(new URL(body.avatar_url).pathname) ?? body.avatar_url };
    return ok({ ...Object.assign(d.me, body), created_at: d.stats.user.account_created });
  }
  if (pathOf(url) === '/qa/preferred-category' && d.question) d.question.preferredCategoryId = body.category_id;
  const m = pathOf(url).match(/^\/cravings\/(.+)\/toggle$/);
  if (m) d.setCravings(d.cravings.map((c) => (c.id === m[1] ? { ...c, fulfilled: !c.fulfilled, fulfilled_at: c.fulfilled ? null : new Date().toISOString() } : c)));
  return ok({});
}

// Photo uploads: the bytes stay in the browser as a blob address, with progress over about 1.2s
const photos = new Map<string, string>();
async function uploadPhoto(path: string, blob: Blob, onUploadProgress?: (e: { loaded: number; total: number }) => void) {
  for (let i = 1; i <= 12; i++) {
    await new Promise((r) => setTimeout(r, 100));
    onUploadProgress?.({ loaded: (blob.size * i) / 12, total: blob.size });
  }
  photos.set(path.replace('/storage/v1/object/', '/storage/v1/object/public/'), URL.createObjectURL(blob));
  return ok({ Key: path });
}

async function post(url: string, body: Record<string, string> = {}, config: { onUploadProgress?: (e: { loaded: number; total: number }) => void } = {}): Promise<Res> {
  const path = pathOf(url);
  if (path.startsWith('/storage/v1/object/avatars/') || path.startsWith('/storage/v1/object/letter-images/'))
    return uploadPhoto(path, body as unknown as Blob, config.onUploadProgress);
  if (path === '/push/subscribe' || path === '/push/unsubscribe') return ok({ ok: true });
  if (path === '/cravings')
    d.setCravings([{ id: crypto.randomUUID(), content: body.content, category: body.category, fulfilled: false, user_id: d.me.id, created_at: new Date().toISOString() }, ...d.cravings]);
  const opening = path.match(/^\/love-letters\/(.+)\/open$/);
  if (opening) {
    const opened_at = new Date().toISOString();
    d.setLetters(d.letters.map((l) => (l.id === opening[1] && !l.opened_at ? { ...l, opened_at } : l)));
    return ok({ id: opening[1], opened_at });
  }
  if (path === '/love-letters') {
    // like the function: the photo's path becomes a link to read it, and the path itself isn't returned
    const { photo_path, ...fields } = body;
    const photo_url = photo_path ? photos.get(`/storage/v1/object/public/letter-images/${photo_path}`) ?? null : null;
    const letter = { id: crypto.randomUUID(), ...fields, photo_url, sender_id: d.me.id, created_at: new Date().toISOString(), opened_at: null };
    d.setLetters([letter as (typeof d.letters)[number], ...d.letters]);
    return ok(letter);
  }
  if (path === '/qa/submit' && d.question) {
    const q = d.question;
    q.yourAnswer = { answer_text: body.answer_text, submitted_at: new Date().toISOString() };
    q.bothAnswered = q.revealed = q.partnerAnswered;
    q.partnerAnswer = q.partnerAnswered ? d.qaPartnerAnswer : null;
    return ok({ answer: q.yourAnswer, bothAnswered: q.bothAnswered, message: '' });
  }
  if (path === '/qa/skip' && d.question)
    d.question.question = { id: 'q2', question_text: 'If we could spend one whole day doing nothing together, what would it look like?', category_id: 'cat-dreams' };
  if (path === '/contraception/method' || path === '/contraception/events') {
    if (!tracksCycle(d.me)) return forbidden();
    const c = contraOf();
    const current = c.methods.find((m) => !m.ended_on);
    const v = body as unknown as Record<string, unknown>;
    if (path === '/contraception/method') {
      if (current) current.ended_on = [current.started_on, String(v.started_on)].sort()[1];
      const row = { id: crypto.randomUUID(), method: String(v.method), details: (v.details ?? {}) as Record<string, unknown>, started_on: String(v.started_on), ended_on: null, shared: current?.shared ?? false };
      c.methods.push(row);
      return ok({ method: { ...row }, ended: current?.id ?? null });
    }
    const method_id = v.kind === 'emergency' ? current?.id ?? null : current!.id;
    const pillDay = ['taken', 'missed'];
    if (pillDay.includes(String(v.kind))) c.events = c.events.filter((e) => !(e.method_id === method_id && e.on_date === v.on_date && pillDay.includes(e.kind)));
    const row = { id: crypto.randomUUID(), method_id, kind: String(v.kind), on_date: String(v.on_date), at_time: (v.at_time as string) ?? null, detail: (v.detail as Record<string, unknown>) ?? null };
    c.events.push(row);
    return ok({ ...row });
  }
  if (path === '/relationships/invite') return ok({ invite_code: 'K7Q2M9XD' });
  if (path === '/cycles/log') {
    const row = { id: crypto.randomUUID(), start_date: body.start_date, end_date: body.end_date ?? null };
    d.periods[d.me.id].push(row);
    return ok(row);
  }
  if (path === '/cycles/symptoms') {
    // Same as the function: one log per day, and an empty one clears the day
    const logs = d.symptomLogs[d.me.id];
    const rest = logs.filter((l) => l.log_date !== body.log_date);
    const v = body as unknown as Record<string, unknown> & { lifestyle?: { sleep_hours?: unknown; stress?: unknown; alcohol?: unknown } };
    const empty = !v.bleeding_intensity && !v.discharge && !v.ovulation_test && !v.sex_drive && !(v.physical_symptoms as string[])?.length && !(v.moods as string[])?.length &&
      !(v.sexual_activity as string[])?.length && v.lifestyle?.sleep_hours == null && !v.lifestyle?.stress && !v.lifestyle?.alcohol;
    d.symptomLogs[d.me.id] = empty ? rest : [...rest, body as unknown as (typeof logs)[number]];
    return ok(empty ? null : body);
  }
  return ok({});
}

async function del(url: string): Promise<Res> {
  const contraEvent = pathOf(url).match(/^\/contraception\/events\/(.+)$/);
  if (contraEvent) {
    contraOf().events = contraOf().events.filter((e) => e.id !== contraEvent[1]);
    return ok({ id: contraEvent[1] });
  }
  const period = pathOf(url).match(/^\/cycles\/log\/(.+)$/);
  if (period) d.periods[d.me.id] = d.periods[d.me.id].filter((p) => p.id !== period[1]);
  const m = pathOf(url).match(/^\/cravings\/(.+)$/);
  if (m) d.setCravings(d.cravings.filter((c) => c.id !== m[1]));
  return ok({});
}

// Offline (DevTools, or `playwright-cli network-state-set offline`) every call fails like a real network error
const online = <A extends unknown[]>(call: (...args: A) => Promise<Res>) => (...args: A) =>
  navigator.onLine ? call(...args) : Promise.reject(Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' }));

const axios = { get: online(get), post: online(post), patch: online(patch), put: online(patch), delete: online(del), isAxiosError: () => false };
export default axios;
