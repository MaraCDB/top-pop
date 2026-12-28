import { useEffect, useState } from 'preact/hooks';
import { canGoFullScreen, goFullScreen, onFullScreenChange } from '../app/device';
import type { Catalog } from '../core/sheets';
import { keepFocus } from './keep-focus';
import { tapWithSecondFinger } from './second-finger';

/**
 * The button that hides the bars of the browser on a touch device. It is there only while it has something to do: not in full screen, not in the installed game and not on an iPhone, which has no full screen for a page.
 */
export function FullScreenButton({ texts }: { texts: Catalog['texts'] }) {
  const [isUseful, setIsUseful] = useState(canGoFullScreen);

  useEffect(() => onFullScreenChange(setIsUseful), []);

  if (!isUseful) return null;
  return (
    <button type="button" class="btn full-screen" aria-label={texts['full-screen']} onMouseDown={keepFocus} onClick={goFullScreen} onTouchEnd={tapWithSecondFinger(goFullScreen)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
      </svg>
    </button>
  );
}
