import { describe, expect, it } from 'vitest';
import { ANIMALS, type Animal } from '../core/names';
import { backPieceParts, COVERS_HAIR, headPieceParts, SUIT_COLORS } from './costumes';
import type { ColoredPart } from './kit';

const TRIANGLE_BUDGET = 400;
const PIECES = { head: headPieceParts, back: backPieceParts };

const trianglesIn = (parts: ColoredPart[]): number =>
  parts.reduce((total, { geometry }) => total + (geometry.index?.count ?? geometry.getAttribute('position').count) / 3, 0);

const partsOf = (animal: Animal): ColoredPart[] => Object.values(PIECES).flatMap((table) => table[animal]);

describe('the costume pieces', () => {
  it.each(ANIMALS)('have a %s entry in every table', (animal) => {
    for (const table of [SUIT_COLORS, COVERS_HAIR, headPieceParts, backPieceParts]) expect(table).toHaveProperty(animal);
  });

  it.each(ANIMALS)('are built of finite geometries for the %s', (animal) => {
    const parts = partsOf(animal);

    expect(parts.length).toBeGreaterThan(0);
    for (const { geometry } of parts) expect(Array.from(geometry.getAttribute('position').array).every(Number.isFinite)).toBe(true);
  });

  it.each(ANIMALS)('stay under the triangle budget of a phone for each %s piece', (animal) => {
    for (const table of Object.values(PIECES)) {
      expect(trianglesIn(table[animal])).toBeGreaterThan(0);
      expect(trianglesIn(table[animal])).toBeLessThan(TRIANGLE_BUDGET);
    }
  });

  it('dress the cat in orange and leave its hair out', () => {
    expect(SUIT_COLORS.cat).toEqual({ torso: '#f28c28', arms: '#f28c28', legs: '#f28c28' });
    expect(COVERS_HAIR.cat).toBe(false);
  });

  it('keep the tail of the cat behind the player', () => {
    for (const { geometry } of backPieceParts.cat) {
      geometry.computeBoundingBox();

      expect(geometry.boundingBox!.max.z).toBeLessThan(0);
    }
  });
});
