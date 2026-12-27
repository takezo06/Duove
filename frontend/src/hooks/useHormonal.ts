import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { supabase } from '../lib/supabase';
import { hormonalOf, type Method } from '../lib/contraception';
import type { Hormonal } from '../lib/cycle';

const api = import.meta.env.VITE_BACKEND_URL;

// The part of the contraception overview the predictions need
export interface HormonalSource {
  me: { method: Method | null };
  partner: { shared: boolean; method?: Method };
}
export async function fetchHormonal(): Promise<HormonalSource | null> {
  const token = (await supabase.auth.getSession()).data.session?.access_token;
  return (await axios.get<HormonalSource>(`${api}/contraception/overview`, { headers: { Authorization: `Bearer ${token}` } })).data;
}

// Birth control that changes each person's cycle predictions: yours, and your partner's only while they share it.
// Loads fresh each visit and is never kept on the device (health data). undefined while loading. If it can't
// load, predictions fall back to a natural cycle rather than blocking the page. `fetch` must be stable.
export function useHormonal(enabled: boolean, todayIso: string, fetch = fetchHormonal) {
  const [data, setData] = useState<HormonalSource | null | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    (async () => {
      try {
        const source = await fetch();
        if (live) setData(source);
      } catch (err) {
        console.warn('Contraception not available, predicting a natural cycle', err);
        if (live) setData(null);
      }
    })();
    return () => { live = false; };
  }, [enabled, fetch]);

  return useMemo(
    (): Record<'me' | 'partner', Hormonal | null> | undefined =>
      data === undefined ? undefined : {
        me: hormonalOf(data?.me.method, todayIso),
        partner: data?.partner.shared ? hormonalOf(data.partner.method, todayIso) : null,
      },
    [data, todayIso],
  );
}
