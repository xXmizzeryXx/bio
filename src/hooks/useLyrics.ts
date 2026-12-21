import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchLyrics,
  getCachedLyrics,
  lyricsKey,
  type LyricsQuery,
  type LyricsResult,
  type LyricsSource,
  type LyricLine,
} from '../lib/lyrics';
import type { SpotifyTrack } from '../lib/lanyard';

export type LyricsView =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; source: LyricsSource; kind: 'synced' | 'plain'; lines: LyricLine[] }
  | { status: 'instrumental' }
  | { status: 'none' }
  | { status: 'error' };

type StoredState = { key: string; view: LyricsView };

const REQUEST_TIMEOUT_MS = 12_000;

function resultToView(result: LyricsResult): LyricsView {
  if (result.status === 'found') {
    return { status: 'ready', source: result.source, kind: result.kind, lines: result.lines };
  }
  return { status: result.status };
}

/**
 * Fetches lyrics for the track that Discord reports, with loading, empty,
 * instrumental and error states. Results are cached per song for the session.
 */
export function useLyrics(track: SpotifyTrack | null) {
  const song = track?.song ?? '';
  const artist = track?.artist ?? '';
  const album = track?.album ?? '';
  const start = track?.timestamps?.start ?? 0;
  const end = track?.timestamps?.end ?? 0;

  // Only change identity when the song itself changes, not on every render.
  const query = useMemo<LyricsQuery | null>(() => {
    if (!song || !artist) return null;
    return { song, artist, album, duration: end > start ? Math.round((end - start) / 1000) : null };
  }, [song, artist, album, start, end]);

  const key = query ? lyricsKey(query) : '';
  const [attempt, setAttempt] = useState(0);
  const [stored, setStored] = useState<StoredState>({ key: '', view: { status: 'idle' } });

  useEffect(() => {
    if (!query || !key) {
      setStored({ key: '', view: { status: 'idle' } });
      return undefined;
    }

    const cached = getCachedLyrics(key);
    if (cached) {
      setStored({ key, view: resultToView(cached) });
      return undefined;
    }

    let disposed = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    setStored({ key, view: { status: 'loading' } });

    fetchLyrics(query, controller.signal)
      .then((result) => {
        if (disposed) return;
        setStored({ key, view: resultToView(result) });
      })
      .catch(() => {
        if (disposed) return;
        setStored({ key, view: { status: 'error' } });
      })
      .finally(() => window.clearTimeout(timer));

    return () => {
      disposed = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, key, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const view: LyricsView = !query ? { status: 'idle' } : stored.key === key ? stored.view : { status: 'loading' };
  return { lyrics: view, retry };
}
