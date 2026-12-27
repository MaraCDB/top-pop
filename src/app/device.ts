const ROOM_FOR_FRAMES = '(min-width: 1120px) and (min-height: 560px) and (hover: hover) and (pointer: fine)';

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
 * Tells whether the page is on a computer and large enough to choose the frame around the screen.
 */
export function hasRoomForFrames(): boolean {
  return window.matchMedia(ROOM_FOR_FRAMES).matches;
}

/**
 * Calls the listener whenever the answer of `hasRoomForFrames` changes, and returns the function that stops it.
 */
export function onRoomForFramesChange(listener: (hasRoom: boolean) => void): () => void {
  const query = window.matchMedia(ROOM_FOR_FRAMES);
  const tell = () => listener(query.matches);
  query.addEventListener('change', tell);
  return () => query.removeEventListener('change', tell);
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
