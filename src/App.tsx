import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { EnterGate } from './components/EnterGate';
import { MaterialIcon } from './components/MaterialIcon';
import { NowPlayingCard } from './components/NowPlayingCard';
import { PresencePanel } from './components/PresencePanel';
import { ProfileCard } from './components/ProfileCard';
import { QuickToggles } from './components/QuickToggles';
import { SceneBackground } from './components/SceneBackground';
import { ShellBar } from './components/ShellBar';
import { WorkCard } from './components/WorkCard';
import AnimatedContent from './components/reactbits/AnimatedContent';
import { site } from './data/site';
import { TABS, type WorkspaceId } from './data/tabs';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { useCopyHandle } from './hooks/useCopyHandle';
import { useLanyard } from './hooks/useLanyard';
import { getSpotifyTrack } from './lib/lanyard';

type Phase = 'gate' | 'leaving' | 'open';

export default function App() {
  const stageRef = useRef<HTMLElement>(null);
  const phaseRef = useRef<Phase>('gate');
  const enterTimerRef = useRef<number | null>(null);
  // True while the local loop should start when the visitor enters or unlocks.
  const resumeLocalRef = useRef(true);
  const hasLockedRef = useRef(false);
  // Section to scroll to and flash once the matching tab panel is in the DOM.
  const pulseRef = useRef<WorkspaceId | null>(null);
  const tabRefs = useRef<Record<WorkspaceId, HTMLButtonElement | null>>({ bio: null, work: null, links: null });

  const [phase, setPhase] = useState<Phase>('gate');
  const [workspace, setWorkspace] = useState<WorkspaceId>('bio');
  const player = useAudioPlayer(site.nowPlaying.volume);
  const presence = useLanyard(site.discord.userId);
  const { copied: handleCopied, copy: copyHandle } = useCopyHandle(site.contact.handle);
  // Only fresh, live data drives the music card, lyrics and audio handoff.
  const livePresence = presence.connection === 'live' ? presence.presence : null;
  const spotifyTrack = getSpotifyTrack(livePresence);
  const spotifyLive = Boolean(spotifyTrack);
  const { play, pause, isPlaying } = player;

  useEffect(
    () => () => {
      if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
    },
    [],
  );

  // The local loop only plays when Discord is not sharing a Spotify track.
  useEffect(() => {
    if (spotifyLive) pause();
  }, [spotifyLive, pause]);

  // Move keyboard focus into the desktop when the panels appear.
  useEffect(() => {
    if (phase === 'open') stageRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const handleEnter = useCallback(() => {
    if (phaseRef.current !== 'gate') return;
    phaseRef.current = 'leaving';

    // Start playback inside the click gesture so browsers allow audio. A pause
    // the visitor made before locking the screen is kept.
    if (!spotifyLive && resumeLocalRef.current) play();
    setPhase('leaving');

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    enterTimerRef.current = window.setTimeout(() => {
      phaseRef.current = 'open';
      setPhase('open');
    }, reduceMotion ? 40 : 700);
  }, [play, spotifyLive]);

  // The bar's power button returns to the lock screen and pauses the local loop.
  const handleLock = useCallback(() => {
    if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current);
    resumeLocalRef.current = spotifyLive || isPlaying;
    hasLockedRef.current = true;
    if (!spotifyLive) pause();
    phaseRef.current = 'gate';
    setWorkspace('bio');
    setPhase('gate');
  }, [pause, spotifyLive, isPlaying]);

  // Scrolls the page (when it scrolls) to the first matching card and flashes every match.
  const pulseTarget = useCallback((id: WorkspaceId) => {
    const targets = Array.from(document.querySelectorAll<HTMLElement>(`[data-workspace="${id}"]`));
    if (targets.length === 0) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const pageScrolls = document.documentElement.scrollHeight > window.innerHeight + 4;
    if (pageScrolls) {
      targets[0].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    if (reduceMotion) return;

    for (const target of targets) {
      target.animate?.(
        [
          { outline: '2px solid rgba(182, 233, 216, 0.85)', outlineOffset: '0px' },
          { outline: '2px solid rgba(182, 233, 216, 0)', outlineOffset: '10px' },
        ],
        { duration: 1100, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
      );
    }
  }, []);

  const handleWorkspace = useCallback(
    (id: WorkspaceId) => {
      if (id === workspace) {
        pulseTarget(id);
        return;
      }
      pulseRef.current = id;
      setWorkspace(id);
    },
    [workspace, pulseTarget],
  );

  // Runs after the new tab panel is visible, so the scroll target and pulse exist.
  useEffect(() => {
    const id = pulseRef.current;
    if (!id) return undefined;
    pulseRef.current = null;
    const frame = window.requestAnimationFrame(() => pulseTarget(id));
    return () => window.cancelAnimationFrame(frame);
  }, [workspace, pulseTarget]);

  const handleTabKeys = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      let next: number | null = null;
      if (event.key === 'ArrowRight') next = (index + 1) % TABS.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + TABS.length) % TABS.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = TABS.length - 1;
      if (next === null) return;

      event.preventDefault();
      const tab = TABS[next];
      handleWorkspace(tab.id);
      tabRefs.current[tab.id]?.focus();
    },
    [handleWorkspace],
  );

  return (
    <div className="app">
      <SceneBackground />

      <audio ref={player.audioRef} src={site.nowPlaying.src} loop preload="auto" />

      {phase !== 'gate' ? (
        <main className="stage" ref={stageRef} tabIndex={-1}>
          <ShellBar active={workspace} onSelect={handleWorkspace} onLock={handleLock} />

          <AnimatedContent
            className="dash-wrap"
            trigger="mount"
            distance={24}
            duration={0.9}
            ease="power3.out"
            delay={0.08}
            reverse
          >
            <div className="dash">
              <div className="dash__tabs" role="tablist" aria-label="Dashboard tabs">
                {TABS.map((item, index) => {
                  const selected = workspace === item.id;
                  return (
                    <button
                      key={item.id}
                      ref={(node) => {
                        tabRefs.current[item.id] = node;
                      }}
                      id={`tab-${item.id}`}
                      type="button"
                      role="tab"
                      className={`dtab${selected ? ' is-active' : ''}`}
                      onClick={() => handleWorkspace(item.id)}
                      onKeyDown={(event) => handleTabKeys(event, index)}
                      aria-selected={selected}
                      aria-controls={`panel-${item.id}`}
                      tabIndex={selected ? 0 : -1}
                    >
                      <MaterialIcon name={item.icon} size={22} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="dash__body">
                <div
                  className="dash__panel panel--bio"
                  id="panel-bio"
                  role="tabpanel"
                  aria-labelledby="tab-bio"
                  hidden={workspace !== 'bio'}
                >
                  <ProfileCard />
                  <PresencePanel state={presence} />
                  <NowPlayingCard player={player} presence={livePresence} active={workspace === 'bio'} />
                </div>

                <div
                  className="dash__panel panel--work"
                  id="panel-work"
                  role="tabpanel"
                  aria-labelledby="tab-work"
                  hidden={workspace !== 'work'}
                >
                  <WorkCard copied={handleCopied} onCopy={copyHandle} />
                </div>

                <div
                  className="dash__panel panel--links"
                  id="panel-links"
                  role="tabpanel"
                  aria-labelledby="tab-links"
                  hidden={workspace !== 'links'}
                >
                  <QuickToggles player={player} presence={presence} copied={handleCopied} onCopy={copyHandle} />
                </div>
              </div>
            </div>
          </AnimatedContent>
        </main>
      ) : null}

      {phase !== 'open' ? (
        <EnterGate
          leaving={phase === 'leaving'}
          spotifyLive={spotifyLive}
          focusOnMount={hasLockedRef.current}
          onEnter={handleEnter}
        />
      ) : null}
    </div>
  );
}
