export type BuildStep = () => void | Promise<void>;

const SLICE_MS = 12;

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Runs the steps in order without blocking the page: it lets a frame pass between one group and the next, and inside a group after about 12 ms of work.
 * `onProgress` receives the total only once, when the last step is over. Returns false when the signal stopped the work.
 */
export async function runInSlices(groups: BuildStep[][], onProgress: (done: number, total: number) => void, signal: AbortSignal): Promise<boolean> {
  const steps = groups.flatMap((group) => group.map((run, index) => ({ run, endsGroup: index === group.length - 1 })));
  let sliceStart = performance.now();
  onProgress(0, steps.length);
  for (const [index, { run, endsGroup }] of steps.entries()) {
    await run();
    if (signal.aborted) return false;
    if (!endsGroup && performance.now() - sliceStart < SLICE_MS) continue;
    onProgress(index + 1, steps.length);
    if (index + 1 === steps.length) break;
    await nextFrame();
    if (signal.aborted) return false;
    sliceStart = performance.now();
  }
  return true;
}
