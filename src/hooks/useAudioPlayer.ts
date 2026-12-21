import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

const clampVolume = (value: number) => Math.min(100, Math.max(0, Math.round(value)));

export type AudioPlayer = {
  audioRef: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  isReady: boolean;
  hasError: boolean;
  duration: number;
  currentTime: number;
  volume: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (seconds: number) => void;
  skip: (delta: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
};

export function useAudioPlayer(initialVolume = 50): AudioPlayer {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const initial = clampVolume(initialVolume);
  const lastVolumeRef = useRef(initial > 0 ? initial : 50);
  const volumeRef = useRef(initial);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolumeState] = useState(initial);

  const setVolume = useCallback((value: number) => {
    const next = clampVolume(value);
    if (next > 0) lastVolumeRef.current = next;
    volumeRef.current = next;
    setVolumeState(next);
    if (audioRef.current) audioRef.current.volume = next / 100;
  }, []);

  const toggleMute = useCallback(() => {
    setVolume(volumeRef.current > 0 ? 0 : lastVolumeRef.current || 50);
  }, [setVolume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    audio.volume = volumeRef.current / 100;

    const readDuration = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const onLoadedMetadata = () => {
      readDuration();
      setIsReady(true);
      setHasError(false);
    };
    const onCanPlay = () => {
      readDuration();
      setIsReady(true);
      setHasError(false);
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      setHasError(true);
      setIsReady(false);
      setIsPlaying(false);
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('durationchange', readDuration);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('seeked', onTimeUpdate);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('error', onError);

    if (audio.readyState >= 1) onLoadedMetadata();
    if (audio.error) onError();

    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('durationchange', readDuration);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('seeked', onTimeUpdate);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('error', onError);
    };
  }, []);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const attempt = audio.play();
    if (attempt) {
      void attempt.catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setIsPlaying(false);
      });
    }
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) play();
    else audio.pause();
  }, [play]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const next = Math.min(Math.max(seconds, 0), audio.duration);
    audio.currentTime = next;
    setCurrentTime(next);
  }, []);

  const skip = useCallback(
    (delta: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      seek(audio.currentTime + delta);
    },
    [seek],
  );

  return {
    audioRef,
    isPlaying,
    isReady,
    hasError,
    duration,
    currentTime,
    volume,
    play,
    pause,
    toggle,
    seek,
    skip,
    setVolume,
    toggleMute,
  };
}
