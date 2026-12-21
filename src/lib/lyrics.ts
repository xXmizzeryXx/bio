export type LyricsSource = 'synclrc' | 'lrclib';

export type LyricLine = {
  /** Start time in seconds. Null for plain (untimed) lyrics. */
  time: number | null;
  text: string;
};

export type LyricsQuery = {
  song: string;
  artist: string;
  album: string;
  duration: number | null;
};

export type LyricsResult =
  | { status: 'found'; source: LyricsSource; kind: 'synced' | 'plain'; lines: LyricLine[] }
  | { status: 'instrumental' }
  | { status: 'none' }
  | { status: 'error' };

export const LYRICS_SOURCE_LABEL: Record<LyricsSource, string> = {
  synclrc: 'SyncLRC',
  lrclib: 'LRCLIB',
};

const SYNC_LRC_URL = 'https://api.synclrc.dev/lyrics';
const LRCLIB_URL = 'https://lrclib.net/api';
const TIME_TAG = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

/** Stable cache key for one song. Timestamps are left out: the same song has the same lyrics. */
export function lyricsKey(query: LyricsQuery) {
  return [query.song, query.artist, query.album, query.duration ?? ''].join('|').toLowerCase();
}

/**
 * Parses LRC text ("[mm:ss.xx] line") into timed lines sorted by time.
 * Metadata tags, word-level tags and empty lines are dropped.
 */
function parseLrc(raw: string): LyricLine[] {
  const lines: { time: number; text: string }[] = [];

  for (const row of raw.split(/\r?\n/)) {
    TIME_TAG.lastIndex = 0;
    const stamps = [...row.matchAll(TIME_TAG)];
    if (stamps.length === 0) continue;

    const text = row
      .replace(TIME_TAG, '')
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!text) continue;

    for (const stamp of stamps) {
      const minutes = Number(stamp[1]);
      const seconds = Number(stamp[2]);
      const fraction = stamp[3] ? Number(stamp[3]) / 10 ** stamp[3].length : 0;
      lines.push({ time: minutes * 60 + seconds + fraction, text });
    }
  }

  lines.sort((a, b) => a.time - b.time);
  return lines;
}

/** Splits plain lyrics into lines and keeps one blank line between stanzas. */
function parsePlainLyrics(raw: string): LyricLine[] {
  const rows = raw
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim());

  const lines: LyricLine[] = [];
  for (const row of rows) {
    if (row === '') {
      const last = lines[lines.length - 1];
      if (last && last.text !== '') lines.push({ time: null, text: '' });
    } else {
      lines.push({ time: null, text: row });
    }
  }
  while (lines.length > 0 && lines[lines.length - 1].text === '') lines.pop();
  return lines;
}

type SourceOutcome =
  | { kind: 'found'; result: Extract<LyricsResult, { status: 'found' }> }
  | { kind: 'instrumental' }
  | { kind: 'none' }
  | { kind: 'error' };

type JsonReply = { ok: boolean; status: number; body: unknown };

async function fetchJson(url: URL, signal: AbortSignal): Promise<JsonReply> {
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) return { ok: false, status: response.status, body: null };
  try {
    return { ok: true, status: response.status, body: await response.json() };
  } catch {
    return { ok: false, status: response.status, body: null };
  }
}

/** SyncLRC (api.synclrc.dev): one lookup by track, artist, album and duration. */
async function fromSyncLrc(query: LyricsQuery, signal: AbortSignal): Promise<SourceOutcome> {
  const url = new URL(SYNC_LRC_URL);
  url.searchParams.set('track', query.song);
  url.searchParams.set('artist', query.artist);
  if (query.album) url.searchParams.set('album', query.album);
  if (query.duration) url.searchParams.set('duration', String(query.duration));

  let reply: JsonReply;
  try {
    reply = await fetchJson(url, signal);
  } catch {
    return { kind: 'error' };
  }
  if (!reply.ok || !reply.body || typeof reply.body !== 'object') return { kind: 'error' };

  const data = reply.body as { synced?: unknown; plain?: unknown; instrumental?: unknown };
  return lyricsFromRaw('synclrc', data.synced, data.plain, data.instrumental) ?? { kind: 'none' };
}

/** Turns the raw synced, plain and instrumental fields of a source into an outcome. */
function lyricsFromRaw(
  source: LyricsSource,
  synced: unknown,
  plain: unknown,
  instrumental: unknown,
): SourceOutcome | null {
  if (typeof synced === 'string') {
    const lines = parseLrc(synced);
    if (lines.length > 0) {
      return { kind: 'found', result: { status: 'found', source, kind: 'synced', lines } };
    }
  }
  if (typeof plain === 'string') {
    const lines = parsePlainLyrics(plain);
    if (lines.length > 0) {
      return { kind: 'found', result: { status: 'found', source, kind: 'plain', lines } };
    }
  }
  if (instrumental === true) return { kind: 'instrumental' };
  return null;
}

type LrclibRecord = {
  trackName?: unknown;
  artistName?: unknown;
  duration?: unknown;
  instrumental?: unknown;
  syncedLyrics?: unknown;
  plainLyrics?: unknown;
};

const normalise = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/** Picks the best search hit: same title, close duration, same artist, timed lyrics. */
function pickSearchMatch(records: LrclibRecord[], query: LyricsQuery): LrclibRecord | null {
  const title = normalise(query.song);
  const artist = normalise(query.artist);
  if (!title) return null;

  let best: { record: LrclibRecord; score: number } | null = null;

  for (const record of records) {
    if (typeof record.trackName !== 'string') continue;
    const recordTitle = normalise(record.trackName);
    if (!recordTitle) continue;
    if (recordTitle !== title && !recordTitle.includes(title) && !title.includes(recordTitle)) continue;

    let score = recordTitle === title ? 4 : 2;
    const recordArtist = typeof record.artistName === 'string' ? normalise(record.artistName) : '';
    if (recordArtist && (recordArtist === artist || artist.includes(recordArtist) || recordArtist.includes(artist))) {
      score += 2;
    }
    if (query.duration !== null && typeof record.duration === 'number') {
      const difference = Math.abs(record.duration - query.duration);
      if (difference <= 2) score += 4;
      else if (difference <= 5) score += 1;
      else if (difference > 15) score -= 3;
    }
    if (typeof record.syncedLyrics === 'string' && record.syncedLyrics.trim().length > 0) score += 1;

    if (!best || score > best.score) best = { record, score };
  }

  return best && best.score >= 4 ? best.record : null;
}

/** LRCLIB (lrclib.net): exact match first, then a search by title and lead artist. */
async function fromLrclib(query: LyricsQuery, signal: AbortSignal): Promise<SourceOutcome> {
  const exact = new URL(`${LRCLIB_URL}/get`);
  exact.searchParams.set('track_name', query.song);
  exact.searchParams.set('artist_name', query.artist);
  if (query.album) exact.searchParams.set('album_name', query.album);
  if (query.duration && query.duration >= 1 && query.duration <= 3600) {
    exact.searchParams.set('duration', String(query.duration));
  }

  let direct: JsonReply;
  try {
    direct = await fetchJson(exact, signal);
  } catch {
    return { kind: 'error' };
  }

  if (direct.ok && direct.body && typeof direct.body === 'object' && !Array.isArray(direct.body)) {
    const record = direct.body as LrclibRecord;
    return lyricsFromRaw('lrclib', record.syncedLyrics, record.plainLyrics, record.instrumental) ?? { kind: 'none' };
  }
  if (direct.status !== 404) return { kind: 'error' };

  // The exact lookup often misses with featured artists. Search with the lead artist instead.
  const search = new URL(`${LRCLIB_URL}/search`);
  search.searchParams.set('track_name', query.song);
  const leadArtist = query.artist.split(/\s*(?:,|&|feat\.?|ft\.?|\bx\b)\s*/i)[0]?.trim();
  if (leadArtist) search.searchParams.set('artist_name', leadArtist);

  let found: JsonReply;
  try {
    found = await fetchJson(search, signal);
  } catch {
    return { kind: 'error' };
  }
  if (!found.ok) return { kind: 'error' };
  if (!Array.isArray(found.body)) return { kind: 'none' };

  const match = pickSearchMatch(found.body as LrclibRecord[], query);
  if (!match) return { kind: 'none' };
  return lyricsFromRaw('lrclib', match.syncedLyrics, match.plainLyrics, match.instrumental) ?? { kind: 'none' };
}

// Results are cached for the session, so tab switches and repeated polls cost no requests.
const cache = new Map<string, LyricsResult>();

export function getCachedLyrics(key: string): LyricsResult | undefined {
  return cache.get(key);
}

/**
 * Finds lyrics for a track. SyncLRC is asked first; LRCLIB is the fallback.
 * Only confident "no lyrics" or "instrumental" answers are cached, never errors.
 */
export async function fetchLyrics(query: LyricsQuery, signal: AbortSignal): Promise<LyricsResult> {
  const key = lyricsKey(query);
  const cached = cache.get(key);
  if (cached) return cached;

  const synclrc = await fromSyncLrc(query, signal);
  if (synclrc.kind === 'found') {
    cache.set(key, synclrc.result);
    return synclrc.result;
  }
  if (signal.aborted) return { status: 'error' };

  const lrclib = await fromLrclib(query, signal);
  if (lrclib.kind === 'found') {
    cache.set(key, lrclib.result);
    return lrclib.result;
  }

  let result: LyricsResult;
  if (synclrc.kind === 'instrumental' || lrclib.kind === 'instrumental') {
    result = { status: 'instrumental' };
  } else if (synclrc.kind === 'error' && lrclib.kind === 'error') {
    result = { status: 'error' };
  } else {
    result = { status: 'none' };
  }

  if (result.status !== 'error') cache.set(key, result);
  return result;
}
