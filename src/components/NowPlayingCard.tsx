import type { AudioPlayer } from '../hooks/useAudioPlayer';
import { getSpotifyTrack, type LanyardPresence } from '../lib/lanyard';
import { LyricsSection } from './LyricsSection';
import { PlayerSection } from './PlayerSection';

type NowPlayingCardProps = {
  player: AudioPlayer;
  presence: LanyardPresence | null;
  /** True while the Bio tab is on screen. Stops the lyric clock on other tabs. */
  active: boolean;
};

/**
 * The now playing card of the Bio tab: one panel that holds both the player and
 * its lyrics. On the left is the Caelestia style media player (the local lofi
 * loop, or the Spotify track from Discord with live progress); on the right are
 * the lyrics, three lines at a time with the active line in the middle.
 */
export function NowPlayingCard({ player, presence, active }: NowPlayingCardProps) {
  const spotify = getSpotifyTrack(presence);
  return (
    <article className="dcard now-card" aria-label="Now playing">
      <PlayerSection player={player} spotify={spotify} />
      <LyricsSection spotify={spotify} active={active} />
    </article>
  );
}
