import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { drawIcon, SAFE_RADIUS } from './icons';
import { CHANNELS, decodePng, type Picture } from './png';

const SUN = [255, 198, 41] as const;
const DIRTY = [90, 0, 160, 0];

function paint(size: number, colourAt: (x: number, y: number) => readonly number[]): Picture {
  return { width: size, height: size, pixels: Uint8Array.from(Array.from({ length: size * size }, (_, index) => colourAt(index % size, Math.floor(index / size))).flat()) };
}

function pixelsOf({ width, pixels }: Picture) {
  return Array.from({ length: pixels.length / CHANNELS }, (_, index) => ({ x: index % width, y: Math.floor(index / width), colour: [...pixels.subarray(index * CHANNELS, (index + 1) * CHANNELS)] }));
}

const isBackground = ([red, green, blue]: number[]) => red === SUN[0] && green === SUN[1] && blue === SUN[2];

function farthestFromCentre(icon: Picture): number {
  const middle = icon.width / 2;
  const touched = pixelsOf(icon).filter(({ colour }) => !isBackground(colour));
  return Math.max(...touched.map(({ x, y }) => Math.hypot(Math.abs(x + 0.5 - middle) + 0.5, Math.abs(y + 0.5 - middle) + 0.5)));
}

describe('drawIcon', () => {
  const corner = paint(40, (x, y) => (x >= 4 && x < 24 && y >= 10 && y < 20 ? [0, 0, 255, 255] : DIRTY));

  it('fills the whole square, with no transparent pixel and no trace of the colour under the transparent ones', () => {
    const colours = pixelsOf(drawIcon(corner, { size: 20, isMaskable: false }, SUN)).map(({ colour }) => colour);
    expect(colours).toHaveLength(400);
    for (const [red, green, blue, alpha] of colours) {
      expect(alpha).toBe(255);
      expect(red / SUN[0]).toBeCloseTo(green / SUN[1], 1);
      expect(blue).toBeGreaterThanOrEqual(SUN[2]);
    }
  });

  it('puts what is visible of the logo in the middle', () => {
    const touched = pixelsOf(drawIcon(corner, { size: 20, isMaskable: false }, SUN)).filter(({ colour }) => !isBackground(colour));
    const [columns, rows] = [touched.map(({ x }) => x), touched.map(({ y }) => y)];
    expect([Math.min(...columns), Math.max(...columns)]).toEqual([1, 18]);
    expect(Math.min(...rows) + Math.max(...rows)).toBe(19);
  });

  it('averages the pixels it shrinks, each as much as it is visible', () => {
    const striped = paint(40, (x) => (x % 2 === 0 ? [255, 0, 0, 255] : [0, 0, 255, 255]));
    const { pixels } = drawIcon(striped, { size: 20, isMaskable: false }, SUN);
    const middle = (10 * 20 + 10) * CHANNELS;
    const [red, green, blue] = pixels.subarray(middle, middle + 3);
    expect(red + blue).toBeGreaterThanOrEqual(254);
    expect(red).toBeGreaterThan(100);
    expect(blue).toBeGreaterThan(100);
    expect(green).toBe(0);
  });

  it('keeps the logo of a maskable icon inside the circle that every phone shows', () => {
    const farthest = farthestFromCentre(drawIcon(corner, { size: 64, isMaskable: true }, SUN));
    expect(farthest).toBeLessThanOrEqual(64 * SAFE_RADIUS);
    expect(farthest).toBeGreaterThan(64 * SAFE_RADIUS - 3);
  });

  it('refuses a logo with nothing to see', () => {
    expect(() => drawIcon(paint(4, () => DIRTY), { size: 8, isMaskable: false }, SUN)).toThrow('pixel visibili');
  });
});

describe('the icons of the game', () => {
  const read = (name: string) => decodePng(readFileSync(join(import.meta.dirname, `../../public/icons/${name}.png`)));

  it.each([
    ['icon-192', 192],
    ['icon-512', 512],
    ['icon-maskable-512', 512],
    ['apple-touch-icon', 180],
  ])('%s is a square of %i with a plain background', (name, size) => {
    const icon = read(name);
    expect([icon.width, icon.height]).toEqual([size, size]);
    expect([...icon.pixels.subarray(0, 4)]).toEqual([...SUN, 255]);
    expect(icon.pixels.every((value, index) => index % CHANNELS !== 3 || value === 255)).toBe(true);
  });

  it('the maskable one keeps the whole logo when a phone cuts it round', () => {
    expect(farthestFromCentre(read('icon-maskable-512'))).toBeLessThanOrEqual(512 * SAFE_RADIUS);
  });
});
