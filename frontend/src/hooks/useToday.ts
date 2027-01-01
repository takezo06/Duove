import { useEffect, useState } from 'react';
import { today } from '../lib/cycle';

// Today as 'YYYY-MM-DD', re-rendering when the local day changes: at midnight, or on coming back to
// the app, since phones and background tabs pause timers. While hidden it waits, so a celebration
// that plays once a day isn't spent on a screen nobody is looking at.
export function useToday() {
  const [day, setDay] = useState(today);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      if (document.visibilityState === 'visible') setDay(today());
      clearTimeout(timer);
      const now = new Date();
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(check, midnight.getTime() - now.getTime());
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, []);

  return day;
}
