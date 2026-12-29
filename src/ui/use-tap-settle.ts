import { useRef } from 'preact/hooks';

const SETTLE_MS = 400;

/**
 * Returns a wrapper for the handlers of the buttons that appear with a change of view: for 400 ms after the change, or for `settleMs`, they do nothing, so that a tap meant for the previous view does not press them.
 */
export function useTapSettle(view: string, settleMs = SETTLE_MS): (handler: () => void) => () => void {
  const change = useRef({ view, time: performance.now() });
  if (change.current.view !== view) change.current = { view, time: performance.now() };
  return (handler) => () => {
    if (performance.now() - change.current.time >= settleMs) handler();
  };
}

function isTooEarly(settle: (handler: () => void) => () => void): boolean {
  let isEarly = true;
  settle(() => {
    isEarly = false;
  })();
  return isEarly;
}

/**
 * Returns the `pointerdown` handler, for the capture phase, that hides from the other listeners of the same element a tap that comes too early for `settle`: the second tap of a double one must not reach the city under a panel that has just closed.
 */
export function dropEarlyTap(settle: (handler: () => void) => () => void): (event: Event) => void {
  return (event) => {
    if (isTooEarly(settle)) event.stopImmediatePropagation();
  };
}

/**
 * Returns the handler, for the capture phase, that cancels a tap that comes too early for `settle` on anything inside the element: links are not followed and buttons are not pressed.
 */
export function cancelEarlyTap(settle: (handler: () => void) => () => void): (event: Event) => void {
  return (event) => {
    if (!isTooEarly(settle)) return;
    event.preventDefault();
    event.stopPropagation();
  };
}
