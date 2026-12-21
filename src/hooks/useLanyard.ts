import { useCallback, useEffect, useState } from 'react';
import { fetchLanyardPresence, type LanyardPresence } from '../lib/lanyard';

export type LanyardConnection = 'loading' | 'live' | 'stale' | 'not-monitored' | 'error';

export type LanyardState = {
  connection: LanyardConnection;
  presence: LanyardPresence | null;
  refresh: () => void;
};

const POLL_INTERVAL_MS = 20_000;
const REQUEST_TIMEOUT_MS = 12_000;

/**
 * Polls Lanyard for live Discord presence. Polling pauses while the tab is
 * hidden and refreshes as soon as the tab becomes visible again.
 */
export function useLanyard(userId: string): LanyardState {
  const [connection, setConnection] = useState<LanyardConnection>(userId ? 'loading' : 'error');
  const [presence, setPresence] = useState<LanyardPresence | null>(null);
  const [requestKey, setRequestKey] = useState(0);

  const refresh = useCallback(() => setRequestKey((value) => value + 1), []);

  useEffect(() => {
    if (!userId) {
      setConnection('error');
      return undefined;
    }

    setConnection((previous) =>
      previous === 'live' || previous === 'stale' ? previous : 'loading',
    );

    let disposed = false;
    let activeController: AbortController | null = null;
    let pollTimer: number | undefined;

    const load = async () => {
      activeController?.abort();
      const controller = new AbortController();
      activeController = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const result = await fetchLanyardPresence(userId, controller.signal);
        if (disposed || activeController !== controller) return;

        if (result.kind === 'live') {
          setPresence(result.presence);
          setConnection('live');
        } else {
          setPresence(null);
          setConnection('not-monitored');
        }
      } catch {
        if (disposed || activeController !== controller) return;
        // A failed refresh after live data marks the presence as stale, so the
        // UI stops calling it live. A later successful load makes it live again.
        setConnection((previous) =>
          previous === 'live' || previous === 'stale' ? 'stale' : 'error',
        );
      } finally {
        window.clearTimeout(timeoutId);
        if (activeController === controller) activeController = null;
      }
    };

    void load();

    pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, POLL_INTERVAL_MS);

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') void load();
    };

    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('focus', refreshWhenVisible);

    return () => {
      disposed = true;
      activeController?.abort();
      if (pollTimer) window.clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('focus', refreshWhenVisible);
    };
  }, [userId, requestKey]);

  return { connection, presence, refresh };
}
