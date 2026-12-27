export interface Quality {
  pixelRatio: number;
  shadows: 'static' | 'drawn';
  trees: number;
  outlines: 'all' | 'near' | 'none';
}

export interface SlownessDetector {
  addFrame(milliseconds: number): boolean;
  reset(): void;
}

const MAX_PIXEL_RATIO = 2;
const ALL_TREES = 95;
const FEWER_TREES = 30;
const SLOW_FRAME_MS = 34;
const WINDOW_MS = 3000;
const PAUSE_MS = 1000;

/**
 * Returns how many plants of a piece are shown, out of the ones it has: every piece loses the same share.
 */
export function shownPlants(count: number, { trees }: Pick<Quality, 'trees'>): number {
  return Math.round((count * trees) / ALL_TREES);
}

/**
 * Returns the quality a game starts with: the full look, with the pixel ratio of the device up to 2.
 */
export function startingQuality(devicePixelRatio: number): Quality {
  return { pixelRatio: Math.min(devicePixelRatio, MAX_PIXEL_RATIO), shadows: 'static', trees: ALL_TREES, outlines: 'all' };
}

/**
 * Returns the quality one step lower, in this order: shadows, pixel ratio, trees, outlines; after the last step it returns the same quality.
 */
export function lowerQuality(quality: Quality): Quality {
  if (quality.shadows === 'static') return { ...quality, shadows: 'drawn' };
  if (quality.pixelRatio > 1) return { ...quality, pixelRatio: 1 };
  if (quality.trees > FEWER_TREES) return { ...quality, trees: FEWER_TREES };
  if (quality.outlines === 'all') return { ...quality, outlines: 'near' };
  return quality;
}

/**
 * Creates a detector fed with the time of each frame: `addFrame` returns true when the average of the last 3 seconds is above 34 ms, then starts again; a pause of the page empties it.
 */
export function createSlownessDetector(): SlownessDetector {
  let frames: number[] = [];
  let total = 0;

  function reset() {
    frames = [];
    total = 0;
  }

  function addFrame(milliseconds: number): boolean {
    if (milliseconds >= PAUSE_MS) {
      reset();
      return false;
    }
    frames.push(milliseconds);
    total += milliseconds;
    while (total - frames[0] >= WINDOW_MS) total -= frames.shift() ?? 0;
    if (total < WINDOW_MS || total / frames.length <= SLOW_FRAME_MS) return false;
    reset();
    return true;
  }

  return { addFrame, reset };
}
