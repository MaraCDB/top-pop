/**
 * Tells whether the main pointer of the device is a finger, as on phones and tablets.
 */
export function hasTouch(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

/**
 * Tells whether the device asks for less motion.
 */
export function prefersLessMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Calls the listener whenever the player leaves the page, by hiding it or by moving to another window, and returns the function that stops it.
 */
export function onPageLeft(listener: () => void): () => void {
  const listening = new AbortController();
  const { signal } = listening;
  window.addEventListener('blur', listener, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') listener();
    },
    { signal },
  );
  return () => listening.abort();
}

/**
 * Loads the page again, with the version of the game that is online.
 */
export function reloadPage(): void {
  window.location.reload();
}
