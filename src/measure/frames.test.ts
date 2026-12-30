import { describe, expect, it } from 'vitest';
import { createFrameLog, summarizeFrames } from './frames';

const fill = (times: number[]) => {
  const log = createFrameLog();
  times.forEach((time) => log.add(time));
  return log;
};

describe('summarizeFrames', () => {
  it('gives the average, the 95th percentile and the worst of the intervals, in any order', () => {
    const intervals = Array.from({ length: 100 }, (_, index) => 100 - index);

    expect(summarizeFrames(intervals)).toEqual({ count: 100, average: 50.5, p95: 95, worst: 100 });
    expect(intervals[0]).toBe(100);
  });

  it('takes the longest interval as the percentile of a short list', () => {
    expect(summarizeFrames([40, 16, 16, 16])).toEqual({ count: 4, average: 22, p95: 40, worst: 40 });
  });

  it('has nothing to tell about no interval', () => {
    expect(summarizeFrames([])).toBeNull();
  });
});

describe('createFrameLog', () => {
  it('keeps the intervals between one time and the next', () => {
    expect(fill([1000, 1016, 1056]).summary).toEqual({ count: 2, average: 28, p95: 40, worst: 40 });
    expect(fill([1000]).summary).toBeNull();
  });

  it('keeps only the latest 3000', () => {
    const log = fill([0, 500]);

    for (let frame = 1; frame <= 3000; frame++) log.add(500 + frame * 10);

    expect(log.summary).toEqual({ count: 3000, average: 10, p95: 10, worst: 10 });
  });

  it('does not count the time of a pause as a frame', () => {
    const log = fill([0, 16]);

    log.pause();
    log.add(60_000);
    log.add(60_016);

    expect(log.summary).toEqual({ count: 2, average: 16, p95: 16, worst: 16 });
  });

  it('forgets everything when it starts again', () => {
    const log = fill([0, 100, 200]);

    log.restart();
    expect(log.summary).toBeNull();

    log.add(900);
    log.add(916);
    expect(log.summary).toEqual({ count: 1, average: 16, p95: 16, worst: 16 });
  });
});
