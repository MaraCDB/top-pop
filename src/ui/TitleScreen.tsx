import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { prefersLessMotion } from '../app/device';
import logoUrl from '../assets/logo.webp';
import type { Catalog } from '../core/sheets';
import type { PanelControls } from './PanelFrame';

export const UNROLL_MS = 900;

interface TitleScreenProps {
  texts: Catalog['texts'];
  controls: PanelControls;
  hasPlayed: boolean;
  onStart: () => void;
}

/**
 * Covers the city at every launch with the logo over a rolled rug. A tap anywhere, or Enter and A, unrolls it and, when the rug is gone, calls `onStart`; for who prefers less motion it is called at once. The button says "Continua" with `hasPlayed` and the start of a new game otherwise. While it is open the arrows and Escape do nothing.
 */
export function TitleScreen({ texts, controls, hasPlayed, onStart }: TitleScreenProps) {
  const button = useRef<HTMLButtonElement>(null);
  const unrollTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hasStarted = useRef(false);
  const latestStart = useRef(onStart);
  latestStart.current = onStart;
  const [isUnrolling, setIsUnrolling] = useState(false);

  function start(): void {
    if (hasStarted.current) return;
    if (prefersLessMotion()) {
      latestStart.current();
      return;
    }
    hasStarted.current = true;
    setIsUnrolling(true);
    unrollTimer.current = setTimeout(() => latestStart.current(), UNROLL_MS);
  }

  useLayoutEffect(() => controls.connect({ steer() {}, confirm: start, cancel() {} }), [controls]);

  useLayoutEffect(() => {
    button.current?.focus();
    return () => clearTimeout(unrollTimer.current);
  }, []);

  return (
    <button ref={button} type="button" class={isUnrolling ? 'title unrolling' : 'title'} onClick={start}>
      <img class="title-logo" src={logoUrl} width="512" height="512" alt={texts['game-name']} />
      <span class="rug">
        <span class="rug-label">{hasPlayed ? texts['title-continue'] : texts['title-start']}</span>
      </span>
    </button>
  );
}
