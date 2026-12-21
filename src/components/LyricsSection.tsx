import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLyrics, type LyricsView } from '../hooks/useLyrics';
import type { SpotifyTrack } from '../lib/lanyard';
import { LYRICS_SOURCE_LABEL } from '../lib/lyrics';
import { MaterialIcon, type MaterialIconName } from './MaterialIcon';

type LyricsSectionProps = {
  spotify: SpotifyTrack | null;
  /** True while the Bio tab is on screen. Stops the lyric clock on other tabs. */
  active: boolean;
};

type Anchor = { key: string; start: number; end: number };

type StateCopy = { icon: MaterialIconName; title: string; text: string; pulse?: boolean; retry?: boolean };

const TICK_MS = 200;
/** A timestamp shift larger than this is a seek or a restart, so the clock re-anchors. */
const SEEK_JUMP_MS = 2000;

const STATE_COPY: Record<Exclude<LyricsView['status'], 'ready'>, StateCopy> = {
  idle: {
    icon: 'lyrics',
    title: 'No song from Discord',
    text: 'Start a song on Spotify and its lyrics show here, in time with the music.',
  },
  loading: { icon: 'lyrics', title: 'Looking for lyrics…', text: 'SyncLRC and LRCLIB', pulse: true },
  error: { icon: 'lyrics', title: 'Could not load lyrics', text: 'SyncLRC and LRCLIB did not answer.', retry: true },
  none: { icon: 'lyrics', title: 'No lyrics found', text: 'SyncLRC and LRCLIB have no lyrics for this song.' },
  instrumental: { icon: 'music_note', title: 'Instrumental track', text: 'This song has no lyrics.' },
};

/**
 * Lyrics half of the now playing card. When Discord reports a Spotify track the
 * lyrics come from SyncLRC or LRCLIB and follow the playback time that Lanyard
 * reports in the Spotify timestamps.
 *
 * Timed lyrics use an Apple Music style window: three lines are shown at a time,
 * the active line in the middle, the previous line above it and the next line
 * below it. The list slides up by one line when the song moves on. Every line
 * stays in the page for screen readers, and the active line carries aria-current.
 * Untimed (plain) lyrics fall back to a full scrollable list.
 */
export function LyricsSection({ spotify, active }: LyricsSectionProps) {
  const { lyrics, retry } = useLyrics(spotify);
  const boxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const [metrics, setMetrics] = useState<{ offsets: { top: number; height: number }[]; height: number } | null>(null);
  // The list (song plus its lyric lines) that is allowed to slide. A fresh list waits one
  // frame, so a new song or a tab return never animates in from the old position.
  const [animId, setAnimId] = useState<object | null>(null);

  const start = spotify?.timestamps?.start ?? 0;
  const end = spotify?.timestamps?.end ?? 0;
  const hasTiming = spotify?.timestamps !== null && spotify?.timestamps !== undefined && end > start;
  // The song itself, without timestamps: polls that repeat or nudge the timestamps keep the same key.
  const trackKey = spotify ? (spotify.trackId ?? `${spotify.song}|${spotify.artist}`) : '';

  // While a song plays, Lanyard passes Discord's timestamps through. A small change is
  // noise; a large jump is a seek or a restart. Only then does the clock re-anchor, so
  // the elapsed time and the lyric position stay steady between polls.
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  useEffect(() => {
    if (!hasTiming) {
      setAnchor(null);
      return;
    }
    setAnchor((previous) => {
      if (!previous || previous.key !== trackKey) return { key: trackKey, start, end };
      if (Math.abs(start - previous.start) > SEEK_JUMP_MS) return { key: trackKey, start, end };
      if (previous.end !== end) return { ...previous, end };
      return previous;
    });
  }, [hasTiming, trackKey, start, end]);

  // Until the effect stores the anchor, the first reported timestamps are used as they are.
  const timing = !hasTiming ? null : anchor && anchor.key === trackKey ? anchor : { key: trackKey, start, end };
  const lines = lyrics.status === 'ready' ? lyrics.lines : null;
  const synced = lyrics.status === 'ready' && lyrics.kind === 'synced' && timing !== null;
  const ticking = synced && active;

  const [now, setNow] = useState(() => Date.now());
  const [wasTicking, setWasTicking] = useState(false);
  // Coming back to the Bio tab: read the clock again in the same render, so the
  // window does not slide across the lines that passed while the tab was hidden.
  if (ticking !== wasTicking) {
    setWasTicking(ticking);
    if (ticking) setNow(Date.now());
  }

  // A new song starts with a fresh clock and a plain list at the top.
  useEffect(() => {
    setNow(Date.now());
    boxRef.current?.scrollTo({ top: 0 });
  }, [trackKey]);

  useEffect(() => {
    if (!ticking) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, [ticking]);

  const activeIndex = useMemo(() => {
    if (!ticking || lyrics.status !== 'ready' || !timing) return -1;
    const total = (timing.end - timing.start) / 1000;
    const elapsed = Math.min(total, Math.max(0, (now - timing.start) / 1000));
    let index = -1;
    for (let i = 0; i < lyrics.lines.length; i += 1) {
      const line = lyrics.lines[i];
      if (line.time === null || line.text === '') continue;
      if (line.time <= elapsed) index = i;
      else break;
    }
    return index;
  }, [ticking, lyrics, now, timing]);

  const firstLine = useMemo(() => {
    if (!lines) return -1;
    return lines.findIndex((line) => line.time !== null && line.text !== '');
  }, [lines]);
  // Before the first timestamp the first line waits in the middle; it highlights when its time comes.
  const anchorIndex = activeIndex >= 0 ? activeIndex : firstLine;
  const atIntro = activeIndex < 0;

  // Line positions inside the sliding list, measured after layout. Resizes, a late web
  // font and tab switches re-measure; a hidden tab keeps the last good numbers.
  const measure = useCallback(() => {
    const stage = stageRef.current;
    const list = listRef.current;
    if (!stage || !list) return;
    const height = stage.clientHeight;
    if (height === 0) return;
    const offsets = Array.from(list.children, (item) => {
      const node = item as HTMLElement;
      return { top: node.offsetTop, height: node.offsetHeight };
    });
    setMetrics((previous) => {
      if (
        previous &&
        previous.height === height &&
        previous.offsets.length === offsets.length &&
        offsets.every((line, index) => line.top === previous.offsets[index].top && line.height === previous.offsets[index].height)
      ) {
        return previous;
      }
      return { offsets, height };
    });
  }, []);

  useLayoutEffect(() => {
    if (!synced) return;
    measure();
  }, [synced, lines, ticking, trackKey, measure]);

  // Watch the stage (its height centers the line) and the list (line heights change when
  // text wraps or a web font swaps in), and measure once more when the fonts are ready.
  useEffect(() => {
    const stage = stageRef.current;
    const list = listRef.current;
    if (!synced || !stage || !list) return undefined;
    let alive = true;
    const observer = new ResizeObserver(() => measure());
    observer.observe(stage);
    observer.observe(list);
    void document.fonts.ready.then(() => {
      if (alive) measure();
    });
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [synced, trackKey, lines, measure]);

  const listId = useMemo(() => ({ lines, key: trackKey }), [lines, trackKey]);
  useEffect(() => {
    if (!ticking || !lines) {
      setAnimId(null);
      return undefined;
    }
    const frame = window.requestAnimationFrame(() => setAnimId(listId));
    return () => window.cancelAnimationFrame(frame);
  }, [ticking, listId, lines]);

  const animate = ticking && animId === listId;
  const anchorOffset = anchorIndex >= 0 ? metrics?.offsets[anchorIndex] : undefined;
  // Center the anchor line in the stage. The whole list moves, so lines glide up one step.
  const shift = metrics && anchorOffset ? metrics.height / 2 - (anchorOffset.top + anchorOffset.height / 2) : 0;

  const sourceLabel = lyrics.status === 'ready' ? LYRICS_SOURCE_LABEL[lyrics.source] : '';
  const tag =
    lyrics.status === 'ready'
      ? lyrics.kind === 'synced'
        ? `${hasTiming ? 'synced' : 'not timed'} · ${sourceLabel}`
        : `plain · ${sourceLabel}`
      : '';
  const stateCopy = lyrics.status === 'ready' ? null : STATE_COPY[lyrics.status];
  const showStage = synced && lines !== null && firstLine >= 0;
  const listLabel = spotify ? `Lyrics for ${spotify.song}` : 'Lyrics';

  return (
    <section className="now__lyrics" aria-labelledby="lyrics-title">
      <div className="lyrics__head">
        <h2 className="lyrics__title" id="lyrics-title">
          <MaterialIcon name="lyrics" size={18} />
          Lyrics
        </h2>
        {tag ? <span className="lyrics__tag">{tag}</span> : null}
      </div>

      {stateCopy ? (
        <div className="lyrics__state">
          <span className={`lyrics__icon${stateCopy.pulse ? ' lyrics__icon--pulse' : ''}`} aria-hidden="true">
            <MaterialIcon name={stateCopy.icon} size={22} />
          </span>
          <p className="lyrics__state-title">{stateCopy.title}</p>
          <p className="lyrics__state-text">{stateCopy.text}</p>
          {stateCopy.retry ? (
            <button type="button" className="lyrics__retry" onClick={retry}>
              <MaterialIcon name="refresh" size={16} />
              Try again
            </button>
          ) : null}
        </div>
      ) : null}

      {showStage && lines ? (
        <div className="lyrics__stage" ref={stageRef}>
          <ol
            key={trackKey}
            ref={listRef}
            className={`lyrics__list${animate ? ' is-anim' : ''}`}
            style={{ transform: `translate3d(0, ${shift}px, 0)` }}
            aria-label={listLabel}
          >
            {lines.map((line, index) => {
              const distance = index - anchorIndex;
              let place = ' is-far';
              if (distance === 0) place = atIntro ? ' is-pending' : ' is-active';
              else if (distance === -1) place = ' is-prev';
              else if (distance === 1) place = ' is-next';
              return (
                <li key={index} className={`lyric${place}`} aria-current={!atIntro && distance === 0 ? 'true' : undefined}>
                  {line.text}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}

      {lyrics.status === 'ready' && !showStage ? (
        <div className="lyrics__box" ref={boxRef}>
          <ol className="lyrics__lines" aria-label={listLabel}>
            {lines?.map((line, index) =>
              line.text === '' ? (
                <li key={index} className="lyric lyric--gap" aria-hidden="true" />
              ) : (
                <li key={index} className="lyric">
                  {line.text}
                </li>
              ),
            )}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
