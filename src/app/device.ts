const ROOM_FOR_FRAMES = '(min-width: 1120px) and (min-height: 560px) and (hover: hover) and (pointer: fine)';
const WITHOUT_BROWSER_BARS = '(display-mode: fullscreen), (display-mode: standalone)';
const MOUSE = '(hover: hover) and (pointer: fine)';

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
 * Tells whether the game is played in the page of a browser, with its bars around: false in full screen, however it started, and in the installed game.
 */
export function hasBrowserBars(): boolean {
  return !document.fullscreenElement && !window.matchMedia(WITHOUT_BROWSER_BARS).matches;
}

function listenToDisplay(listener: () => void, queries: string[]): () => void {
  const listening = new AbortController();
  const { signal } = listening;
  document.addEventListener('fullscreenchange', listener, { signal });
  for (const query of queries) window.matchMedia(query).addEventListener('change', listener, { signal });
  return () => listening.abort();
}

/**
 * Calls the listener with the answer of `hasBrowserBars` whenever it may have changed, and returns the function that stops it.
 */
export function onBrowserBarsChange(listener: (hasBars: boolean) => void): () => void {
  return listenToDisplay(() => listener(hasBrowserBars()), [WITHOUT_BROWSER_BARS]);
}

/**
 * Tells whether the game runs as an installed web app. A full screen of the browser does not count: neither the one asked for by the page, nor the one a computer with a mouse enters with F11.
 */
export function isInstalledGame(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true;
  return window.matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement && hasTouch();
}

/**
 * Tells whether the page can go to full screen and would gain from it: false in full screen, in the installed game, on a computer with a mouse and on an iPhone, which does not have it.
 */
export function canGoFullScreen(): boolean {
  return document.fullscreenEnabled === true && hasBrowserBars() && !window.matchMedia(MOUSE).matches;
}

/**
 * Calls the listener with the answer of `canGoFullScreen` whenever it may have changed, and returns the function that stops it.
 */
export function onFullScreenChange(listener: (canGo: boolean) => void): () => void {
  if (document.fullscreenEnabled !== true) return () => {};
  return listenToDisplay(() => listener(canGoFullScreen()), [WITHOUT_BROWSER_BARS, MOUSE]);
}

/**
 * Shows the page in full screen, without the bars of the browser and of the phone. It must run in the tap of the player; if the browser refuses, nothing changes.
 */
export function goFullScreen(): void {
  document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}

/**
 * Asks the browser not to throw away the saves when the device is short of room. The browser may say no, and the game goes on as before.
 */
export function keepSaves(): void {
  navigator.storage?.persist?.().catch(() => {});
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
