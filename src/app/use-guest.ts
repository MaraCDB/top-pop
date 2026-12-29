import type { RefObject } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { GuestName } from '../core/sheets';
import { useTapSettle } from '../ui/use-tap-settle';
import { watchBack } from './back-button';
import type { Controls } from './controls';
import type { Game } from './game';
import { GUESTS } from './guests';
import { useGameValue } from './use-game-value';

const EXIT_SETTLE_MS = 1000;

export interface GuestPlay {
  guest: GuestName | null;
  hasFailed: boolean;
  container: RefObject<HTMLDivElement | null>;
  open(name: GuestName): void;
  dismissFailure(): void;
  settleExit(handler: () => void): () => void;
}

/**
 * Plays a guest game above the city: `guest` is the one that is open and `container` the element to draw for it, which the game fills.
 * While it is open it receives every key, and it pauses only when the page is hidden. It closes by itself, with an error, which leaves `hasFailed` true until `dismissFailure`, or when another tab has newer progress.
 * The back button of the phone asks it to save and close, and the player is in the city again within one second.
 * `settleExit` wraps the handlers of what lies under the way out of the game: for 1000 ms after a game closes, for whatever reason, they do nothing.
 * What a game says after it is over changes nothing here, not even when it has been opened again.
 */
export function useGuest(game: Game, controls: Controls): GuestPlay {
  const [chosen, setChosen] = useState<GuestName | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const isStale = useGameValue(game, ({ saveStatus }) => saveStatus === 'stale');
  const guest = isStale ? null : chosen;
  const hasPlayed = useRef(false);
  if (guest) hasPlayed.current = true;
  const settleExit = useTapSettle(guest ?? 'city', hasPlayed.current ? EXIT_SETTLE_MS : 0);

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
    const stopWatchingBack = watchBack(handle.leave);
    return () => {
      stopWatchingBack();
      document.removeEventListener('visibilitychange', followPage);
      disconnect();
      if (!isOver) handle.close();
      isOver = true;
      window.focus();
    };
  }, [controls, game, guest]);

  return { guest, hasFailed: hasFailed && !isStale, container, open: setChosen, dismissFailure: () => setHasFailed(false), settleExit };
}
