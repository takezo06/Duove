import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { supabase } from '../lib/supabase';
import { hormonalOf } from '../lib/contraception';
import type { Hormonal } from '../lib/cycle';
import type { ContraOverview } from './useContraception';

const api = import.meta.env.VITE_BACKEND_URL;

// Birth control that changes each person's cycle predictions: yours, and your partner's only while they share it.
// Loads fresh each visit and is never kept on the device (health data). undefined while loading. If it can't
// load, predictions fall back to a natural cycle rather than blocking the page.
export function useHormonal(enabled: boolean, todayIso: string) {
  const [data, setData] = useState<ContraOverview | null | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    (async () => {
      try {
        const token = (await supabase.auth.getSession()).data.session?.access_token;
        const res = await axios.get<ContraOverview>(`${api}/contraception/overview`, { headers: { Authorization: `Bearer ${token}` } });
        if (live) setData(res.data);
      } catch (err) {
        console.warn('Contraception not available, predicting a natural cycle', err);
        if (live) setData(null);
      }
    })();
    return () => { live = false; };
  }, [enabled]);

  return useMemo(
    (): Record<'me' | 'partner', Hormonal | null> | undefined =>
      data === undefined ? undefined : {
        me: hormonalOf(data?.me.method, todayIso),
        partner: data?.partner.shared ? hormonalOf(data.partner.method, todayIso) : null,
      },
    [data, todayIso],
  );
}
