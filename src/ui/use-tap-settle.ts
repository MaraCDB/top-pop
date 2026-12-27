import { useRef } from 'preact/hooks';

const SETTLE_MS = 400;

/**
 * Returns a wrapper for the handlers of the buttons that appear with a change of view: for 400 ms after the change they do nothing, so that a tap meant for the previous view does not press them.
 */
export function useTapSettle(view: string): (handler: () => void) => () => void {
  const change = useRef({ view, time: performance.now() });
  if (change.current.view !== view) change.current = { view, time: performance.now() };
  return (handler) => () => {
    if (performance.now() - change.current.time >= SETTLE_MS) handler();
  };
}
