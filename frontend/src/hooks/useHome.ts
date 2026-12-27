// The dashboard's data in one request (/home) instead of one per tile. Each piece goes to the hook that
// would have fetched it, so it lands in the same cache the other pages read. If /home fails (or isn't
// deployed yet), each piece asks its own route as before.
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Method } from '../lib/contraception';
import type { Overview } from './useCycle';
import { fetchHormonal, type HormonalSource } from './useHormonal';
import { fetchCravings, fetchOverview, fetchProfile, fetchStats, get, type Craving, type MyProfile, type Stats } from './useShared';

export interface HomeLetter { heading: string; sender_name: string }
export interface HomeQuestion { question_text: string; youAnswered: boolean; partnerAnswered: boolean }
// stats, overview and contraception are null when not paired
interface Home {
  profile: MyProfile | null;
  stats: Stats | null;
  overview: Overview | null;
  cravings: Craving[];
  letter: HomeLetter | null;
  question: HomeQuestion | null; // also null when nobody has opened today's question yet
  contraception: { me: { method: Method | null }; partner: { shared: boolean; method?: Method } } | null;
}

const tzParams = () => ({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone });

async function fetchHome(): Promise<Home> {
  const h = await get<Home>('/home', tzParams());
  // These are cached and read unguarded, so a body without them (an empty "" mid-deploy) is a failure
  if (!h || h.stats === undefined || h.overview === undefined || h.profile === undefined) throw new Error('Unexpected home response');
  return h;
}

const fetchLetter = async (): Promise<HomeLetter | null> => (await get<HomeLetter[]>('/love-letters', { limit: 1 }))[0] ?? null;

// Picks today's question when this is the couple's first look at it
async function fetchQuestion(): Promise<HomeQuestion | null> {
  const qa = await get<{ question?: { question_text: string } | null; yourAnswer?: unknown; partnerAnswered?: boolean }>('/qa/current', tzParams());
  return qa?.question ? { question_text: qa.question.question_text, youAnswered: !!qa.yourAnswer, partnerAnswered: !!qa.partnerAnswered } : null;
}

function startHome() {
  // One request per visit, sent when the first piece asks
  let request: Promise<Home | null> | undefined;
  const home = () =>
    (request ??= fetchHome().catch((err) => {
      console.warn('Home not available, loading each tile on its own', err);
      return null;
    }));
  const piece = <T,>(pick: (h: Home) => T, alone: () => Promise<T>) => async () => {
    const h = await home();
    return h ? pick(h) : alone();
  };
  return {
    profile: piece((h) => h.profile, fetchProfile),
    stats: piece((h) => h.stats, fetchStats),
    overview: piece((h) => h.overview, fetchOverview),
    cravings: piece((h) => h.cravings, fetchCravings),
    letter: piece((h) => h.letter, fetchLetter),
    hormonal: piece<HormonalSource | null>((h) => h.contraception, fetchHormonal),
    question: async () => {
      const h = await home();
      if (h && !h.stats) return null; // not paired
      return h?.question ?? fetchQuestion();
    },
  };
}

// The same fetchers for as long as the page is open: the hooks they go to refetch when they change
export const useHome = () => useState(startHome)[0];

export const signedIn = async () => !!(await supabase.auth.getSession()).data.session;
