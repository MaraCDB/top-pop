import type { RefObject } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GuestName } from '../core/sheets';
import type { Controls } from './controls';
import type { Game } from './game';
import { GUESTS } from './guests';
import { useGameValue } from './use-game-value';

export interface GuestPlay {
  guest: GuestName | null;
  hasFailed: boolean;
  container: RefObject<HTMLDivElement | null>;
  open(name: GuestName): void;
  dismissFailure(): void;
}

/**
 * Plays a guest game above the city: `guest` is the one that is open and `container` the element to draw for it, which the game fills.
 * While it is open it receives every key, and it pauses only when the page is hidden. It closes by itself, with an error, which leaves `hasFailed` true until `dismissFailure`, or when another tab has newer progress.
 * What a game says after it is over changes nothing here, not even when it has been opened again.
 */
export function useGuest(game: Game, controls: Controls): GuestPlay {
  const [chosen, setChosen] = useState<GuestName | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const isStale = useGameValue(game, ({ saveStatus }) => saveStatus === 'stale');
  const guest = isStale ? null : chosen;

  useLayoutEffect(() => {
    if (!isStale) return;
    setChosen(null);
    setHasFailed(false);
  }, [isStale]);

  useLayoutEffect(() => {
    if (!guest || !container.current) return;
    let isOver = false;
    const end = (isFailure: boolean) => {
      if (isOver) return;
      isOver = true;
      setHasFailed(isFailure);
      setChosen(null);
    };
    const handle = GUESTS[guest]({ container: container.current, game, onClose: () => end(false), onError: () => end(true) });
    const disconnect = controls.connect({ steer() {}, confirm() {}, cancel() {}, key: handle.key });
    const followPage = () => handle.pause(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', followPage);
    return () => {
      document.removeEventListener('visibilitychange', followPage);
      disconnect();
      if (!isOver) handle.close();
      isOver = true;
      window.focus();
    };
  }, [controls, game, guest]);

  return { guest, hasFailed: hasFailed && !isStale, container, open: setChosen, dismissFailure: () => setHasFailed(false) };
}
