import { useEffect, useState } from 'react';
import { site } from '../data/site';
import type { LanyardConnection, LanyardState } from '../hooks/useLanyard';
import {
  describeActivityVerb,
  formatElapsed,
  getCustomStatus,
  getSpotifyTrack,
  selectActivity,
  STATUS_DESCRIPTIONS,
  type LanyardPresence,
} from '../lib/lanyard';
import { Icon, type IconName } from './Icons';

type PresenceTone = 'discord' | 'spotify' | 'muted';

type PresenceView = {
  kind: 'loading' | 'setup' | 'stale' | 'error' | 'activity' | 'spotify' | 'custom' | 'idle';
  kicker: string;
  title: string;
  detail: string;
  tooltip?: string;
  icon: IconName;
  tone: PresenceTone;
};

function buildView(
  connection: LanyardConnection,
  presence: LanyardPresence | null,
  now: number,
): PresenceView {
  if (connection === 'loading') {
    return {
      kind: 'loading',
      kicker: 'discord',
      title: 'Checking Discord…',
      detail: '',
      icon: 'discord',
      tone: 'discord',
    };
  }

  if (connection === 'not-monitored') {
    return {
      kind: 'setup',
      kicker: 'discord · setup',
      title: 'Relay not connected',
      detail: 'Join the Lanyard server to go live.',
      icon: 'discord',
      tone: 'muted',
    };
  }

  if (connection === 'stale') {
    return {
      kind: 'stale',
      kicker: 'discord · reconnecting',
      title: 'Reconnecting…',
      detail: 'Tap to retry',
      icon: 'refresh',
      tone: 'muted',
    };
  }

  if (connection === 'error' || !presence) {
    return {
      kind: 'error',
      kicker: 'discord',
      title: 'Status unavailable',
      detail: 'Tap to retry',
      icon: 'discord',
      tone: 'muted',
    };
  }

  const statusText = (STATUS_DESCRIPTIONS[presence.discord_status] ?? 'Online').toLowerCase();
  const activity = selectActivity(presence);
  const spotify = getSpotifyTrack(presence);
  const custom = getCustomStatus(presence);

  if (activity) {
    const name = activity.name?.trim() || 'Active on Discord';
    const details = activity.details?.trim();
    const state = activity.state?.trim();
    const fallbackLine = activity.assets?.large_text?.trim();
    const elapsed = formatElapsed(activity.timestamps?.start, now);
    // One compact line: the main detail, plus elapsed time. The tooltip has everything.
    const primary = details || state || fallbackLine;
    const detailParts = [primary, elapsed].filter((part): part is string => Boolean(part));
    const tooltipParts = [details, state, elapsed].filter((part): part is string => Boolean(part));

    return {
      kind: 'activity',
      kicker: `discord · ${describeActivityVerb(activity.type)}`,
      title: name,
      detail: detailParts.length > 0 ? detailParts.join(' · ') : `status · ${statusText}`,
      tooltip: [name, ...tooltipParts].join(' — '),
      icon: activity.type === 0 ? 'gamepad' : 'discord',
      tone: 'discord',
    };
  }

  if (spotify) {
    const elapsed = formatElapsed(spotify.timestamps?.start, now);
    return {
      kind: 'spotify',
      kicker: 'discord · listening to',
      title: spotify.song,
      detail: spotify.artist,
      tooltip: `${spotify.song} — ${[spotify.artist, elapsed].filter(Boolean).join(' · ')}`,
      icon: 'spotify',
      tone: 'spotify',
    };
  }

  if (custom?.state?.trim()) {
    return {
      kind: 'custom',
      kicker: 'discord · custom status',
      title: custom.state.trim(),
      detail: `status · ${statusText}`,
      icon: 'discord',
      tone: 'discord',
    };
  }

  return {
    kind: 'idle',
    kicker: 'discord',
    title: presence.discord_status === 'offline' ? 'Offline on Discord' : 'No active activity',
    detail: `status · ${statusText}`,
    icon: 'discord',
    tone: presence.discord_status === 'offline' ? 'muted' : 'discord',
  };
}

/** Color key for the ring gauge: live states follow the real Discord status. */
function ringState(view: PresenceView, presence: LanyardPresence | null): string {
  if (view.tone === 'spotify') return 'spotify';
  if (view.kind === 'activity' || view.kind === 'custom' || view.kind === 'idle') {
    return presence?.discord_status ?? 'offline';
  }
  return view.kind;
}

function PresenceContent({ view }: { view: PresenceView }) {
  return (
    <>
      <span className="presence__gauge" aria-hidden="true">
        <svg className="presence__ring" viewBox="0 0 60 60" focusable="false">
          <circle className="presence__ring-track" cx="30" cy="30" r="25" />
          <circle className="presence__ring-arc" cx="30" cy="30" r="25" pathLength="100" />
        </svg>
        <span className="presence__icon">
          <Icon name={view.icon} size={18} />
        </span>
      </span>
      <span className="presence__body">
        <span className="presence__kicker">{view.kicker}</span>
        <span className="presence__title">{view.title}</span>
        {view.detail ? <span className="presence__detail">{view.detail}</span> : null}
      </span>
    </>
  );
}

/**
 * Discord rich presence card (data from Lanyard). The ring gauge shows the live
 * status color; setup, error and stale states stay honest and clickable.
 */
export function PresencePanel({ state }: { state: LanyardState }) {
  const { connection, presence, refresh } = state;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (connection !== 'live') return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [connection, presence]);

  const view = buildView(connection, presence, now);
  const ring = ringState(view, presence);

  const content = (
    <>
      <PresenceContent view={view} />
      {connection === 'live' ? (
        <span className="presence__live" aria-hidden="true">
          <span className="presence__live-dot" />
          LIVE
        </span>
      ) : null}
      {view.kind === 'setup' ? (
        <span className="presence__arrow" aria-hidden="true">
          <Icon name="arrowUpRight" size={15} />
        </span>
      ) : null}
      {view.kind === 'error' || view.kind === 'stale' ? (
        <span className="presence__arrow" aria-hidden="true">
          <Icon name="refresh" size={15} />
        </span>
      ) : null}
    </>
  );

  if (view.kind === 'setup') {
    return (
      <a
        className="dcard presence-card presence-card--link"
        data-ring={ring}
        data-tone={view.tone}
        href={site.discord.inviteUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Join the Lanyard Discord server to activate live Discord status (opens in a new tab)"
        title="Lanyard is a free Discord status relay. Join its server, then come back here."
      >
        {content}
      </a>
    );
  }

  if (view.kind === 'error' || view.kind === 'stale') {
    const stale = view.kind === 'stale';
    return (
      <button
        type="button"
        className="dcard presence-card presence-card--button"
        data-ring={ring}
        data-tone={view.tone}
        onClick={refresh}
        aria-label={
          stale
            ? 'Live Discord status is reconnecting. Retry now.'
            : 'Discord status unavailable. Retry now.'
        }
        title={stale ? 'The last update failed. Retry now.' : 'Retry now'}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className="dcard presence-card"
      data-ring={ring}
      data-tone={view.tone}
      title={view.tooltip ?? [view.title, view.detail].filter(Boolean).join(' — ')}
    >
      {content}
    </div>
  );
}
