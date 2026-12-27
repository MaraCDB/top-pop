import { Box3, BoxGeometry, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import type { SlotName } from '../core/sheets';
import { tinyCatalog } from '../test/tiny-catalog';
import { woodPiece } from '../test/wood-piece';
import { groundWork, isRolledAtFirst, openJoint } from './ground';

const partsOf = (...args: Parameters<typeof groundWork>) => groundWork(...args).flatMap((work) => work());

function boundsOf(parts: ReturnType<typeof partsOf>, slot: SlotName): Box3 {
  const bounds = new Box3();
  for (const { geometry, slot: partSlot } of parts) {
    if (partSlot !== slot) continue;
    geometry.computeBoundingBox();
    bounds.union(geometry.boundingBox!);
  }
  return bounds;
}

describe('groundWork', () => {
  it('lays a carpet 2 thick as wide as the piece and a street 5.4 wide', () => {
    const { town } = tinyCatalog().pieces;
    const parts = partsOf(town, []);
    const carpet = boundsOf(parts, 'grass').getSize(new Vector3());
    const asphalt = boundsOf(parts, 'asphalt').getSize(new Vector3());

    expect(carpet.y).toBeCloseTo(2, 1);
    expect(carpet.x).toBeGreaterThan(39);
    expect(asphalt.z).toBeCloseTo(5.4, 1);
    expect(asphalt.x).toBeGreaterThanOrEqual(36);
  });

  it('is flat up to the joint in a piece that unrolls, so that it can go under the city', () => {
    const [carpet] = groundWork(woodPiece(), [])[0]();
    const positions = carpet.geometry.getAttribute('position');
    const heights = Array.from({ length: positions.count }, (_, index) => index)
      .filter((index) => positions.getX(index) <= 0 && positions.getY(index) > -1)
      .map((index) => positions.getY(index));

    expect(heights.length).toBeGreaterThan(0);
    expect(new Set(heights.map(Math.abs))).toEqual(new Set([0]));
  });

  it('gives every place its sand in front of the door', () => {
    const { pieces, places } = loadCatalog();
    const sand = partsOf(pieces.town, Object.values(places)).filter(({ slot }) => slot === 'sand');

    for (const { id, at, door } of Object.values(places)) {
      const middle = new Vector3(door.x, 0, (at.z + 2.5 + door.z) / 2);
      const nearest = Math.min(...sand.map((part) => boundsOf([part], 'sand').distanceToPoint(middle)));
      expect(nearest, id).toBeLessThan(0.8);
    }
  });
});

describe('openJoint', () => {
  it('takes away the side of the city and the top, and keeps the other sides', () => {
    const outline = new BoxGeometry(10, 2, 4).translate(5, -1, 0);
    const before = outline.index!.count / 3;
    openJoint(outline);

    expect(before).toBe(12);
    expect(outline.index!.count / 3).toBe(8);
  });
});

describe('isRolledAtFirst', () => {
  it('is true only for a piece with a condition', () => {
    expect(isRolledAtFirst(woodPiece())).toBe(true);
    expect(isRolledAtFirst(tinyCatalog().pieces.town)).toBe(false);
  });
});
