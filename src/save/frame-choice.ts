export const FRAME_KEY = 'top-pop:frame';

export type FrameName = 'console' | 'phone';

/**
 * Returns the frame chosen on this device for the screen of the game: the console when there is no choice, the choice is unknown or the storage is blocked.
 */
export function loadFrame(storage: Storage | null): FrameName {
  try {
    return storage?.getItem(FRAME_KEY) === 'phone' ? 'phone' : 'console';
  } catch {
    return 'console';
  }
}

/**
 * Keeps the chosen frame apart from the progress; when the storage refuses it, the choice lasts until the page is closed.
 */
export function saveFrame(storage: Storage | null, frame: FrameName): void {
  try {
    storage?.setItem(FRAME_KEY, frame);
  } catch {
    return;
  }
}
