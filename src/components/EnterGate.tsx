import { useEffect, useRef } from 'react';
import { site } from '../data/site';
import { useClock } from '../hooks/useClock';
import { MaterialIcon } from './MaterialIcon';
import ShinyText from './reactbits/ShinyText';

type EnterGateProps = {
  leaving: boolean;
  spotifyLive: boolean;
  /** Take focus after the bar's lock button returns to the gate (not on first load). */
  focusOnMount?: boolean;
  onEnter: () => void;
};

/**
 * Lock-screen style entry gate: date, big clock, and a frosted card with the
 * avatar, name and an "enter" field. Clicking anywhere enters the desktop.
 */
export function EnterGate({ leaving, spotifyLive, focusOnMount = false, onEnter }: EnterGateProps) {
  const now = useClock();
  const gateRef = useRef<HTMLButtonElement>(null);

  // After locking, return keyboard focus to the gate so the visitor can unlock
  // again at once. On first load the gate stays unfocused (no ring on screen).
  useEffect(() => {
    if (focusOnMount) gateRef.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const timeLabel = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  return (
    <button
      ref={gateRef}
      type="button"
      className={`gate${leaving ? ' is-leaving' : ''}`}
      onClick={onEnter}
      disabled={leaving}
      aria-label="Enter the site"
    >
      <span className="gate__inner">
        <span className="gate__date">{dateLabel}</span>
        <span className="gate__clock">{timeLabel}</span>

        <span className="gate__card">
          <span className="gate__avatar-wrap">
            <img className="gate__avatar" src={site.avatar} alt="" draggable={false} />
          </span>

          <span className="gate__name">{site.name}</span>
          <span className="gate__role">{site.role}</span>

          <span className="gate__cta">
            <span className="gate__cta-icon" aria-hidden="true">
              <MaterialIcon name="lock" size={18} />
            </span>
            <ShinyText
              text="Click to enter"
              color="#b6e9d8"
              shineColor="#ffffff"
              speed={2.6}
              shineWidth={46}
              softness={0.85}
              glow={0.16}
              className="gate__cta-text"
            />
            <span className="gate__cta-arrow" aria-hidden="true">
              <MaterialIcon name="arrow_forward" size={19} />
            </span>
          </span>

          <span className="gate__meta">
            {spotifyLive ? 'sound on · spotify via Discord' : 'sound on · local lofi loop'}
          </span>
        </span>
      </span>
    </button>
  );
}
