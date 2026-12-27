import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runInSlices } from './build-steps';

describe('runInSlices', () => {
  let frames: FrameRequestCallback[];
  let clock: number;
  const log: string[] = [];
  const step = (name: string, milliseconds = 1) => () => {
    clock += milliseconds;
    log.push(name);
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  const nextFrame = async () => {
    log.push('frame');
    frames.splice(0).forEach((run) => run(clock));
    await settle();
  };

  beforeEach(() => {
    frames = [];
    clock = 0;
    log.length = 0;
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => frames.push(run));
    vi.spyOn(performance, 'now').mockImplementation(() => clock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lets a frame pass between the groups and after 12 ms of work inside a group', async () => {
    const isComplete = runInSlices([[step('a'), step('b', 12), step('c')], [step('d')]], vi.fn(), new AbortController().signal);

    await settle();
    await nextFrame();
    await nextFrame();

    expect(log).toEqual(['a', 'b', 'frame', 'c', 'frame', 'd']);
    await expect(isComplete).resolves.toBe(true);
  });

  it('starts from 0 and reaches the total once, only when the last step is over', async () => {
    const onProgress = vi.fn();
    let finish = () => {};
    const isComplete = runInSlices([[step('a')], [() => new Promise<void>((resolve) => (finish = resolve))]], onProgress, new AbortController().signal);
    await settle();
    await nextFrame();

    expect(onProgress.mock.calls).toEqual([
      [0, 2],
      [1, 2],
    ]);

    finish();
    await isComplete;
    expect(onProgress.mock.calls.slice(2)).toEqual([[2, 2]]);
  });

  it('stops at the signal without reaching the total', async () => {
    const onProgress = vi.fn();
    const work = new AbortController();
    const isComplete = runInSlices([[step('a')], [step('b')]], onProgress, work.signal);
    await settle();

    work.abort();
    await nextFrame();

    await expect(isComplete).resolves.toBe(false);
    expect(log).not.toContain('b');
    expect(onProgress).not.toHaveBeenCalledWith(2, 2);
  });
});
