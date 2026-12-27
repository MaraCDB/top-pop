import { useLayoutEffect, useRef } from 'preact/hooks';

/**
 * Covers the screen when the game cannot go on by itself, with the reason and the only button that solves it.
 */
export function Notice({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => button.current?.focus(), []);
  return (
    <div class="cover">
      <div class="notice" role="alertdialog" aria-modal="true" aria-labelledby="notice-text">
        <p id="notice-text">{text}</p>
        <button ref={button} type="button" class="btn main" onClick={onAction}>
          {action}
        </button>
      </div>
    </div>
  );
}
