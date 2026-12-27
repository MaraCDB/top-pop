import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startLoop } from './loop';

describe('startLoop', () => {
  let waiting: Map<number, FrameRequestCallback>;

  beforeEach(() => {
    let lastRequest = 0;
    waiting = new Map();
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => {
      waiting.set(++lastRequest, run);
      return lastRequest;
    });
    vi.stubGlobal('cancelAnimationFrame', (request: number) => waiting.delete(request));
  });

  afterEach(() => vi.unstubAllGlobals());

  function drawAt(time: number) {
    const runs = [...waiting.values()];
    waiting.clear();
    runs.forEach((run) => run(time));
  }

  it('gives the milliseconds since the previous frame, from the second one on', () => {
    const onFrame = vi.fn();
    startLoop(onFrame);

    [1000, 1016, 1050].forEach(drawAt);

    expect(onFrame.mock.calls).toEqual([[16], [34]]);
  });

  it('stops from outside and from inside a frame', () => {
    const onFrame = vi.fn();
    const stop = startLoop(onFrame);
    drawAt(1000);
    stop();
    expect(waiting.size).toBe(0);

    const stopInside = startLoop(() => stopInside());
    drawAt(2000);
    drawAt(2016);
    expect(waiting.size).toBe(0);
    expect(onFrame).not.toHaveBeenCalled();
  });
});
