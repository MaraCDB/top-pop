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

/**
 * Returns the `pointerdown` handler, for the capture phase, that hides from the other listeners of the same element a tap that comes too early for `settle`: the second tap of a double one must not reach the city under a panel that has just closed.
 */
export function dropEarlyTap(settle: (handler: () => void) => () => void): (event: Event) => void {
  return (event) => {
    let isEarly = true;
    settle(() => {
      isEarly = false;
    })();
    if (isEarly) event.stopImmediatePropagation();
  };
}
