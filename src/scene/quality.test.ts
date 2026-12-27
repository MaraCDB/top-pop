import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createSlownessDetector, lowerQuality, shownPlants, startingQuality } from './quality';

describe('startingQuality', () => {
  it('keeps the full look and limits the pixel ratio to 2', () => {
    expect(startingQuality(3)).toEqual({ pixelRatio: 2, shadows: 'static', trees: 95, outlines: 'all' });
    expect(startingQuality(1.5).pixelRatio).toBe(1.5);
  });

  it('shows every plant of the town', () => {
    const plants = loadCatalog().pieces.town.nodes.filter(({ id }) => /^(tree|pine|bush|flower)-\d+$/.test(id));

    expect(plants).toHaveLength(startingQuality(1).trees);
  });
});

describe('shownPlants', () => {
  it('shows every plant of a piece at first, and the same share of each piece later', () => {
    expect(shownPlants(61, startingQuality(2))).toBe(61);
    expect(shownPlants(95, { trees: 30 })).toBe(30);
    expect(shownPlants(61, { trees: 30 })).toBe(19);
    expect(shownPlants(61, { trees: 0 })).toBe(0);
  });
});

describe('lowerQuality', () => {
  it('goes down one step at a time, then stays still', () => {
    const steps = [startingQuality(2)];
    for (let step = 0; step < 5; step++) steps.push(lowerQuality(steps[step]));

    expect(steps.slice(1, 5)).toEqual([
      { pixelRatio: 2, shadows: 'drawn', trees: 95, outlines: 'all' },
      { pixelRatio: 1, shadows: 'drawn', trees: 95, outlines: 'all' },
      { pixelRatio: 1, shadows: 'drawn', trees: 30, outlines: 'all' },
      { pixelRatio: 1, shadows: 'drawn', trees: 30, outlines: 'near' },
    ]);
    expect(steps[5]).toBe(steps[4]);
  });

  it('skips the pixel ratio when it is already 1', () => {
    expect(lowerQuality({ pixelRatio: 1, shadows: 'drawn', trees: 95, outlines: 'all' }).trees).toBe(30);
  });
});

describe('createSlownessDetector', () => {
  const feed = (detector: ReturnType<typeof createSlownessDetector>, milliseconds: number, count: number) =>
    Array.from({ length: count }, () => detector.addFrame(milliseconds));

  it('reports a slow game only after 3 seconds, then starts again', () => {
    const reports = feed(createSlownessDetector(), 40, 150);

    expect(reports.flatMap((isSlow, index) => (isSlow ? [index + 1] : []))).toEqual([75, 150]);
  });

  it('accepts 30 steady frames per second', () => {
    expect(feed(createSlownessDetector(), 33.4, 600)).not.toContain(true);
  });

  it('judges only the last 3 seconds', () => {
    const detector = createSlownessDetector();
    feed(detector, 16, 1000);

    expect(feed(detector, 50, 60)).toContain(true);
  });

  it('forgives a short slowdown', () => {
    const detector = createSlownessDetector();
    feed(detector, 16, 200);

    expect(feed(detector, 60, 10)).not.toContain(true);
    expect(feed(detector, 16, 200)).not.toContain(true);
  });

  it('starts again after a pause of the page and after a reset', () => {
    const detector = createSlownessDetector();
    feed(detector, 40, 74);

    expect(detector.addFrame(4200)).toBe(false);
    expect(feed(detector, 40, 74)).not.toContain(true);
    detector.reset();
    expect(feed(detector, 40, 74)).not.toContain(true);
    expect(detector.addFrame(40)).toBe(true);
  });
});
