export type DiscordStatus = 'online' | 'idle' | 'dnd' | 'offline';

export type LanyardActivity = {
  id?: string;
  name?: string;
  type?: number;
  details?: string;
  state?: string;
  application_id?: string;
  timestamps?: { start?: number; end?: number };
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  };
  emoji?: { name?: string; id?: string; animated?: boolean };
  sync_id?: string;
  created_at?: number;
};

export type LanyardSpotify = {
  track_id?: string;
  timestamps?: { start?: number; end?: number };
  song?: string;
  artist?: string;
  album?: string;
  album_art_url?: string;
};

export type LanyardPresence = {
  discord_user?: {
    id?: string;
    username?: string;
    global_name?: string | null;
    display_name?: string | null;
    avatar?: string | null;
  };
  discord_status: DiscordStatus;
  activities?: LanyardActivity[];
  listening_to_spotify?: boolean;
  spotify?: LanyardSpotify | null;
  active_on_discord_web?: boolean;
  active_on_discord_desktop?: boolean;
  active_on_discord_mobile?: boolean;
};

export type LanyardResult =
  | { kind: 'live'; presence: LanyardPresence }
  | { kind: 'not-monitored' };

export type SpotifyTrack = {
  trackId: string | null;
  song: string;
  artist: string;
  album: string;
  albumArtUrl: string | null;
  trackUrl: string;
  timestamps: { start: number; end: number } | null;
};

type LanyardApiResponse =
  | { success: true; data: LanyardPresence }
  | { success: false; error?: { code?: string; message?: string } };

export const STATUS_LABELS: Record<DiscordStatus, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'DND',
  offline: 'Offline',
};

export const STATUS_DESCRIPTIONS: Record<DiscordStatus, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do not disturb',
  offline: 'Offline',
};

const LANYARD_API_URL = 'https://api.lanyard.rest/v1/users';

export function isDiscordStatus(value: unknown): value is DiscordStatus {
  return value === 'online' || value === 'idle' || value === 'dnd' || value === 'offline';
}

/**
 * Reads one user's presence from the public Lanyard relay.
 * Lanyard only tracks users who are in its Discord server. If the user is not
 * monitored yet, the API answers 404 with `user_not_monitored`.
 */
export async function fetchLanyardPresence(userId: string, signal: AbortSignal): Promise<LanyardResult> {
  const response = await fetch(`${LANYARD_API_URL}/${encodeURIComponent(userId)}`, {
    signal,
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });

  let payload: LanyardApiResponse | null = null;
  try {
    payload = (await response.json()) as LanyardApiResponse;
  } catch {
    payload = null;
  }

  if (payload && payload.success === false && payload.error?.code === 'user_not_monitored') {
    return { kind: 'not-monitored' };
  }

  if (!response.ok || !payload || payload.success !== true) {
    const message =
      payload && payload.success === false && payload.error?.message
        ? payload.error.message
        : `Lanyard request failed (${response.status})`;
    throw new Error(message);
  }

  if (!payload.data || !isDiscordStatus(payload.data.discord_status)) {
    throw new Error('Unexpected Lanyard response');
  }

  return { kind: 'live', presence: payload.data };
}

export function getSpotifyTrack(presence: LanyardPresence | null | undefined): SpotifyTrack | null {
  const spotify = presence?.spotify;
  const song = spotify?.song?.trim();
  const rawArtist = spotify?.artist?.trim();
  if (!spotify || !song || !rawArtist) return null;

  const artist = rawArtist.replace(/;\s*/g, ', ');
  const trackId = spotify.track_id?.trim() || null;
  const albumArtUrl =
    typeof spotify.album_art_url === 'string' && /^https:\/\//i.test(spotify.album_art_url)
      ? spotify.album_art_url
      : null;
  const start = typeof spotify.timestamps?.start === 'number' ? spotify.timestamps.start : null;
  const end = typeof spotify.timestamps?.end === 'number' ? spotify.timestamps.end : null;
  const timestamps = start !== null && end !== null && end > start ? { start, end } : null;
  const trackUrl = trackId
    ? `https://open.spotify.com/track/${encodeURIComponent(trackId)}`
    : `https://open.spotify.com/search/${encodeURIComponent(`${song} ${artist}`)}`;

  return {
    trackId,
    song,
    artist,
    album: spotify.album?.trim() || '',
    albumArtUrl,
    trackUrl,
    timestamps,
  };
}

/** First regular Discord activity. Spotify (2) and Custom Status (4) are handled separately. */
export function selectActivity(presence: LanyardPresence | null | undefined): LanyardActivity | null {
  const activities = Array.isArray(presence?.activities) ? presence.activities : [];
  for (const activity of activities) {
    if (!activity || typeof activity.name !== 'string') continue;
    const name = activity.name.trim();
    if (!name) continue;
    if (activity.type === 2 || activity.type === 4) continue;
    if (name.toLowerCase() === 'spotify' || name.toLowerCase() === 'custom status') continue;
    return activity;
  }
  return null;
}

export function getCustomStatus(presence: LanyardPresence | null | undefined): LanyardActivity | null {
  const activities = Array.isArray(presence?.activities) ? presence.activities : [];
  return (
    activities.find(
      (activity) =>
        activity?.type === 4 && typeof activity.state === 'string' && activity.state.trim().length > 0,
    ) ?? null
  );
}

export function describeActivityVerb(type: number | undefined) {
  switch (type) {
    case 0:
      return 'playing';
    case 1:
      return 'streaming';
    case 2:
      return 'listening to';
    case 3:
      return 'watching';
    case 5:
      return 'competing in';
    default:
      return 'activity';
  }
}

export function formatElapsed(start: number | null | undefined, now: number) {
  if (typeof start !== 'number' || !Number.isFinite(start) || start <= 0 || start > now + 60_000) {
    return null;
  }

  const totalMinutes = Math.max(0, Math.floor((now - start) / 60_000));
  if (totalMinutes < 1) return 'just started';
  if (totalMinutes < 60) return `${totalMinutes}m`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 24) return minutes ? `${hours}h ${minutes}m` : `${hours}h`;

  const days = Math.floor(hours / 24);
  return `${days}d ${hours % 24}h`;
}
