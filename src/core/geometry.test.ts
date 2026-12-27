import { describe, expect, it } from 'vitest';
import { isInside, smoothOutline, toLocal, toWorld, type Outline } from './geometry';
import type { Anchor } from './sheets';

const square: Outline = [
  [-10, -10],
  [10, -10],
  [10, 10],
  [-10, 10],
];

describe('toWorld and toLocal', () => {
  it('turns exactly by quarter turns', () => {
    const turned = ([0, 90, 180, 270] as const).map((angle) => toWorld({ x: 50, z: 0, angle }, { x: 10, z: 3 }));

    expect(turned).toEqual([
      { x: 60, z: 3 },
      { x: 53, z: -10 },
      { x: 40, z: -3 },
      { x: 47, z: 10 },
    ]);
    expect(toWorld({ x: -50, z: 0, angle: 180 }, { x: 10, z: 3 })).toEqual({ x: -60, z: -3 });
  });

  it.each([0, 90, 180, 270] as const)('comes back to the same point at %i degrees, without negative zeros', (angle) => {
    const anchor: Anchor = { x: -50, z: 7, angle };

    for (const point of [
      { x: 10, z: 3 },
      { x: -4.5, z: 0 },
      { x: 0, z: 0 },
    ]) {
      expect(toLocal(anchor, toWorld(anchor, point))).toEqual(point);
    }
    expect(toWorld({ x: 0, z: 0, angle }, { x: 0, z: 0 })).toEqual({ x: 0, z: 0 });
  });
});

describe('isInside', () => {
  it('tells the points inside the outline', () => {
    expect(isInside(square, { x: 9.9, z: -9.9 })).toBe(true);
    expect(isInside(square, { x: 10.1, z: 0 })).toBe(false);
    expect(isInside(square, { x: 0, z: -10.1 })).toBe(false);
    expect(isInside([], { x: 0, z: 0 })).toBe(false);
  });

  it('shrinks the outline around the origin', () => {
    expect(isInside(square, { x: 9.5, z: 0 }, 0.96)).toBe(true);
    expect(isInside(square, { x: 9.7, z: 0 }, 0.96)).toBe(false);
  });
});

describe('smoothOutline', () => {
  it('returns 160 points without repeating the first one', () => {
    const outline = smoothOutline(square);

    expect(outline).toHaveLength(160);
    expect(outline[0]).toEqual([-10, -10]);
    expect(outline.at(-1)).not.toEqual(outline[0]);
  });

  it('returns nothing without at least three control points', () => {
    expect(smoothOutline(square.slice(0, 2))).toEqual([]);
  });
});
