import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Catalog } from '../core/sheets';

/**
 * Covers the screen when another tab has saved newer progress, until the player asks to continue here.
 */
export function StaleNotice({ texts, onContinue }: { texts: Catalog['texts']; onContinue: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => button.current?.focus(), []);
  return (
    <div class="cover">
      <div class="notice" role="alertdialog" aria-modal="true" aria-labelledby="stale-text">
        <p id="stale-text">{texts['stale-notice']}</p>
        <button ref={button} type="button" class="btn main" onClick={onContinue}>
          {texts['continue-here']}
        </button>
      </div>
    </div>
  );
}
