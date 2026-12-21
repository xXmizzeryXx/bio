import { site } from '../data/site';
import type { AudioPlayer } from '../hooks/useAudioPlayer';
import type { LanyardState } from '../hooks/useLanyard';
import { Icon } from './Icons';
import { MaterialIcon } from './MaterialIcon';

type QuickTogglesProps = {
  player: AudioPlayer;
  presence: LanyardState;
  copied: boolean;
  onCopy: () => void;
};

/**
 * Quick toggles in the style of the Caelestia sidebar: round buttons that are
 * filled with the accent color when a feature is on. They duplicate the main
 * actions as fast shortcuts.
 */
export function QuickToggles({ player, presence, copied, onCopy }: QuickTogglesProps) {
  const { connection, refresh } = presence;
  const soundOn = player.volume > 0;
  const github = site.socials.find((social) => social.icon === 'github') ?? site.socials[0];

  const relay: { kind: 'link' | 'button'; on: boolean; title: string } =
    connection === 'not-monitored'
      ? {
          kind: 'link',
          on: false,
          title: 'Join the Lanyard server to show live Discord status (opens in a new tab)',
        }
      : connection === 'live'
        ? { kind: 'button', on: true, title: 'Live Discord status · click to refresh' }
        : connection === 'loading'
          ? { kind: 'button', on: false, title: 'Checking Discord status…' }
          : connection === 'stale'
            ? { kind: 'button', on: false, title: 'Discord status is reconnecting · click to retry' }
            : { kind: 'button', on: false, title: 'Discord status unavailable · click to retry' };

  return (
    <section className="dcard toggles-card" data-workspace="links" aria-labelledby="toggles-title">
      <h2 className="toggles__title" id="toggles-title">
        Quick toggles
      </h2>

      <div className="toggles__row">
        <div className="toggle-item">
          <a
            className="toggle"
            href={github.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${github.label} profile (opens in a new tab)`}
            title="Open GitHub profile"
          >
            <Icon name={github.icon} size={19} />
          </a>
          <span className="toggle__label" aria-hidden="true">
            GitHub
          </span>
        </div>

        <div className="toggle-item">
          <button
            type="button"
            className="toggle"
            data-on={copied}
            onClick={onCopy}
            aria-label={copied ? `Copied! Copy handle ${site.contact.handle} again` : `Copy handle ${site.contact.handle}`}
            title={copied ? `Copied ${site.contact.handle}` : `Copy ${site.contact.handle}`}
          >
            <MaterialIcon name={copied ? 'check' : 'content_copy'} size={18} />
          </button>
          <span className="toggle__label" aria-hidden="true">
            {copied ? 'Copied!' : 'Copy'}
          </span>
        </div>

        <div className="toggle-item">
          <button
            type="button"
            className="toggle"
            data-on={soundOn}
            onClick={player.toggleMute}
            aria-label={soundOn ? 'Mute sound' : 'Sound is muted, unmute'}
            title={soundOn ? 'Mute local loop' : 'Unmute local loop'}
          >
            <MaterialIcon name={soundOn ? 'volume_up' : 'volume_off'} size={19} />
          </button>
          <span className="toggle__label" aria-hidden="true">
            {soundOn ? 'Sound' : 'Muted'}
          </span>
        </div>

        <div className="toggle-item">
          {relay.kind === 'link' ? (
            <a
              className="toggle"
              href={site.discord.inviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={relay.title}
              title={relay.title}
            >
              <Icon name="discord" size={18} />
            </a>
          ) : (
            <button
              type="button"
              className="toggle"
              data-on={relay.on}
              data-busy={connection === 'loading'}
              onClick={refresh}
              aria-label={relay.title}
              title={relay.title}
            >
              {connection === 'live' ? (
                <Icon name="discord" size={18} />
              ) : (
                <MaterialIcon name="refresh" size={19} />
              )}
            </button>
          )}
          <span className="toggle__label" aria-hidden="true">
            {relay.kind === 'link' ? 'Relay' : 'Discord'}
          </span>
        </div>
      </div>
    </section>
  );
}
