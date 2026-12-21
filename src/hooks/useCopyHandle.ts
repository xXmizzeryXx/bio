import { useCallback, useEffect, useRef, useState } from 'react';
import { writeToClipboard } from '../lib/clipboard';

/** Copies the handle and shows a short "copied" state. */
export function useCopyHandle(text: string, resetMs = 1900) {
  const timerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const copy = useCallback(async () => {
    const ok = await writeToClipboard(text);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), resetMs);
  }, [text, resetMs]);

  return { copied, copy };
}
