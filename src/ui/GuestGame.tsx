import type { RefObject } from 'preact';
import type { Catalog } from '../core/sheets';

interface GuestGameProps {
  texts: Catalog['texts'];
  container: RefObject<HTMLDivElement | null>;
}

/**
 * Covers the screen with the place of a guest game, which fills `container`. Until the game appears, the sentence behind it tells that it is coming.
 */
export function GuestGame({ texts, container }: GuestGameProps) {
  return (
    <div class="loading">
      <p role="status">{texts['guest-loading']}</p>
      <div ref={container} class="guest-game" />
    </div>
  );
}
