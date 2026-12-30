const KEPT_FRAMES = 3000;

export interface FrameSummary {
  count: number;
  average: number;
  p95: number;
  worst: number;
}

export interface FrameLog {
  add(time: number): void;
  pause(): void;
  restart(): void;
  readonly summary: FrameSummary | null;
}

/**
 * Returns how many intervals there are, their average, the 95th percentile and the longest one, or `null` for an empty list.
 */
export function summarizeFrames(intervals: readonly number[]): FrameSummary | null {
  if (intervals.length === 0) return null;
  const sorted = [...intervals].sort((shorter, longer) => shorter - longer);
  const average = sorted.reduce((sum, interval) => sum + interval, 0) / sorted.length;
  return { count: sorted.length, average, p95: sorted[Math.ceil(sorted.length * 0.95) - 1], worst: sorted[sorted.length - 1] };
}

/**
 * Keeps the latest 3000 intervals between the times given to `add`. After `pause` the next time only begins a new interval; `restart` also forgets the ones kept.
 */
export function createFrameLog(): FrameLog {
  let intervals: number[] = [];
  let previous: number | undefined;
  return {
    add(time) {
      if (previous !== undefined) intervals.push(time - previous);
      if (intervals.length > KEPT_FRAMES) intervals.shift();
      previous = time;
    },
    pause() {
      previous = undefined;
    },
    restart() {
      intervals = [];
      previous = undefined;
    },
    get summary() {
      return summarizeFrames(intervals);
    },
  };
}
