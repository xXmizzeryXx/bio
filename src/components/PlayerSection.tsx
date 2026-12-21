import { useEffect, useState, type CSSProperties } from 'react';
import coverUrl from '../../assets/bg.jpg';
import { site } from '../data/site';
import type { AudioPlayer } from '../hooks/useAudioPlayer';
import type { SpotifyTrack } from '../lib/lanyard';
import { Icon } from './Icons';
import { MaterialIcon } from './MaterialIcon';

type PlayerSectionProps = {
  player: AudioPlayer;
  spotify: SpotifyTrack | null;
};

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, '0');
  return `${minutes}:${rest}`;
}

const TICK_COUNT = 64;

/**
 * Wavy tick ring around the cover art, in the style of Caelestia's media card.
 * Ticks fill in with the primary color as the track plays.
 */
function TickRing({ progress }: { progress: number }) {
  const lit = Math.round((Math.min(100, Math.max(0, progress)) / 100) * TICK_COUNT);

  const ticks = Array.from({ length: TICK_COUNT }, (_, index) => {
    const angle = (index / TICK_COUNT) * Math.PI * 2 - Math.PI / 2;
    const wave = Math.sin(index * 0.8) * 2.4;
    const inner = 71;
    const outer = 80 + wave;
    return {
      x1: 88 + Math.cos(angle) * inner,
      y1: 88 + Math.sin(angle) * inner,
      x2: 88 + Math.cos(angle) * outer,
      y2: 88 + Math.sin(angle) * outer,
      on: index < lit,
    };
  });

  return (
    <svg className="cover__ring" viewBox="0 0 176 176" aria-hidden="true" focusable="false">
      {ticks.map((tick, index) => (
        <line
          key={index}
          className={tick.on ? 'is-on' : undefined}
          x1={tick.x1.toFixed(2)}
          y1={tick.y1.toFixed(2)}
          x2={tick.x2.toFixed(2)}
          y2={tick.y2.toFixed(2)}
        />
      ))}
    </svg>
  );
}

/** Card header: a status line with a pulsing dot, and where the music comes from. */
function PlayerHead({ label, source, spotify = false, error = false }: { label: string; source: string; spotify?: boolean; error?: boolean }) {
  return (
    <div className="music__head">
      <span className={`music__status${spotify ? ' music__status--spotify' : ''}${error ? ' is-error' : ''}`}>
        <span className="music__status-dot" aria-hidden="true" />
        {label}
      </span>
      <span className="music__source-tag">{source}</span>
    </div>
  );
}

/** Track title, artist and (for Spotify) album under the cover art. */
function PlayerMeta({ title, artist, album, tooltip = false }: { title: string; artist: string; album?: string; tooltip?: boolean }) {
  const tip = (text: string) => (tooltip ? text : undefined);
  return (
    <div className="music__meta">
      <span className="music__track" title={tip(title)}>
        {title}
      </span>
      <span className="music__artist" title={tip(artist)}>
        {artist}
      </span>
      {album ? (
        <span className="music__album" title={tip(album)}>
          {album}
        </span>
      ) : null}
    </div>
  );
}

/**
 * Player half of the now playing card, in the style of Caelestia's media widget:
 * circular cover art with a wavy progress ring, title and artist, and a filled
 * primary play button between round tonal skip buttons. When Discord reports a
 * Spotify track it shows that track's art, live progress and an Open in Spotify
 * link; otherwise it drives the local lofi loop.
 */
export function PlayerSection({ player, spotify }: PlayerSectionProps) {
  const spotifyKey = spotify?.trackId ?? spotify?.song ?? '';

  const [artFailed, setArtFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setArtFailed(false);
  }, [spotifyKey]);

  useEffect(() => {
    if (!spotifyKey) return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [spotifyKey]);

  if (spotify) {
    const start = spotify.timestamps?.start ?? 0;
    const end = spotify.timestamps?.end ?? 0;
    const total = spotify.timestamps ? Math.max(0, (end - start) / 1000) : 0;
    const elapsed = spotify.timestamps ? Math.min(total, Math.max(0, (now - start) / 1000)) : 0;
    const progress = total > 0 ? Math.min(100, Math.max(0, (elapsed / total) * 100)) : 0;
    const artUrl = spotify.albumArtUrl && !artFailed ? spotify.albumArtUrl : null;
    const timingLabel = spotify.timestamps ? `${formatTime(elapsed)} of ${formatTime(total)}` : 'Progress unavailable';

    return (
      <section className="media now__player is-playing" aria-label="Music player">
        <PlayerHead label="Listening on Spotify" source="via Discord" spotify />

        <div className="media__center">
          <div className="cover">
            <TickRing progress={progress} />
            <span className={`cover__disc${artUrl ? ' has-art' : ''}`} aria-hidden="true">
              {artUrl ? (
                <img
                  className="cover__img"
                  src={artUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setArtFailed(true)}
                />
              ) : (
                <MaterialIcon name="music_note" size={34} />
              )}
            </span>
          </div>

          <PlayerMeta title={spotify.song} artist={spotify.artist} album={spotify.album || undefined} tooltip />
        </div>

        <div className="media__controls">
          <div className="progress-row">
            <span>{formatTime(elapsed)}</span>
            <div
              className="progress-bar"
              role="progressbar"
              aria-label="Spotify track progress"
              aria-valuemin={0}
              aria-valuemax={Math.max(1, Math.round(total))}
              aria-valuenow={Math.round(elapsed)}
              aria-valuetext={timingLabel}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <span>{formatTime(total)}</span>
          </div>

          <span className="music__foot-note">{spotify.timestamps ? 'live from Discord' : 'playing on Spotify'}</span>

          <a
            className="spotify-btn"
            href={spotify.trackUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${spotify.song} by ${spotify.artist} on Spotify (opens in a new tab)`}
            title="Open in Spotify"
          >
            <Icon name="spotify" size={16} />
            <span>Open in Spotify</span>
            <MaterialIcon name="arrow_outward" size={15} className="spotify-btn__arrow" />
          </a>
        </div>
      </section>
    );
  }

  const track = site.nowPlaying;
  const { hasError, isReady, isPlaying, duration, currentTime, volume } = player;
  const loading = !isReady && !hasError;

  const rawStatus = hasError ? 'audio unavailable' : loading ? 'loading loop' : track.status;
  const statusText = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
  const detailText = hasError ? 'check assets/lofi.wav' : track.artist;
  const progress = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const controlsDisabled = hasError || !isReady;

  return (
    <section className={`media now__player${isPlaying ? ' is-playing' : ''}`} aria-label="Music player">
      <PlayerHead label={statusText} source="local loop" error={hasError} />

      <div className="media__center">
        <div className="cover" aria-hidden="true">
          <TickRing progress={progress} />
          <span className="cover__disc cover__disc--local">
            <img className="cover__img" src={coverUrl} alt="" draggable={false} />
            <span className="cover__tint" />
          </span>
        </div>

        <PlayerMeta title={track.track} artist={detailText} />
      </div>

      <div className="media__controls">
        <div className="progress-row">
          <span>{formatTime(currentTime)}</span>
          <input
            className="range"
            type="range"
            min={0}
            max={duration || 1}
            step={0.01}
            value={Math.min(currentTime, duration || 1)}
            onChange={(event) => player.seek(Number(event.target.value))}
            style={{ '--progress': `${progress}%` } as CSSProperties}
            aria-label="Track progress"
            aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
            disabled={controlsDisabled}
          />
          <span>{formatTime(duration)}</span>
        </div>

        <div className="music__controls" role="group" aria-label="Lofi loop controls">
          <button
            type="button"
            className="icon-btn"
            onClick={() => player.skip(-5)}
            disabled={controlsDisabled}
            aria-label="Rewind 5 seconds"
            title="Back 5 seconds"
          >
            <MaterialIcon name="skip_previous" size={20} />
          </button>

          <button
            type="button"
            className="play-btn"
            onClick={player.toggle}
            disabled={hasError}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            <MaterialIcon name={isPlaying ? 'pause' : 'play_arrow'} size={26} />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={() => player.skip(5)}
            disabled={controlsDisabled}
            aria-label="Forward 5 seconds"
            title="Forward 5 seconds"
          >
            <MaterialIcon name="skip_next" size={20} />
          </button>
        </div>

        <div className="volume-row">
          <button
            type="button"
            className="volume-toggle"
            onClick={player.toggleMute}
            aria-label={volume === 0 ? 'Unmute music' : 'Mute music'}
            title={volume === 0 ? 'Unmute' : 'Mute'}
          >
            <MaterialIcon name={volume === 0 ? 'volume_off' : 'volume_up'} size={18} />
          </button>
          <input
            className="range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={volume}
            onChange={(event) => player.setVolume(Number(event.target.value))}
            style={{ '--progress': `${volume}%` } as CSSProperties}
            aria-label="Music volume"
            aria-valuetext={`${volume}%`}
          />
          <span className="volume-row__value">{volume}%</span>
        </div>
      </div>
    </section>
  );
}
