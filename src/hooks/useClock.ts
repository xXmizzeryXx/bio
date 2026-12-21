import { useEffect, useState } from 'react';

/**
 * Local clock that updates once per minute, aligned to the minute boundary.
 * It also refreshes when the tab becomes visible again.
 */
export function useClock(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: number | undefined;

    const schedule = () => {
      if (timer) window.clearTimeout(timer);
      const current = new Date();
      setNow(current);
      const delay = 60_000 - (current.getSeconds() * 1000 + current.getMilliseconds()) + 40;
      timer = window.setTimeout(schedule, Math.max(500, delay));
    };

    schedule();

    const onVisible = () => {
      if (document.visibilityState === 'visible') schedule();
    };

    document.addEventListener('visibilitychange', onVisible);
    return () => {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return now;
}
