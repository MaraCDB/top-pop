import { Box3, BoxGeometry, Mesh, Raycaster, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween, isInside, smoothOutline, toWorld } from '../core/geometry';
import type { Point, SlotName } from '../core/sheets';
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

function heightAt(parts: ReturnType<typeof partsOf>, slot: SlotName, { x, z }: Point): number {
  const fromAbove = new Raycaster(new Vector3(x, 10, z), new Vector3(0, -1, 0));
  const meshes = parts.filter((part) => part.slot === slot).map(({ geometry }) => new Mesh(geometry));
  return fromAbove.intersectObjects(meshes)[0]?.point.y ?? -Infinity;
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

  it('draws nothing for a trail, neither the street nor the crossings and the paths to the doors', () => {
    const { pieces, places } = loadCatalog();
    const { town } = pieces;
    const trails = town.streets.map((street) => ({ ...street, isTrail: true }));
    const drawn = partsOf({ ...town, streets: trails }, Object.values(places));

    expect(drawn).toHaveLength(partsOf({ ...town, streets: [] }, Object.values(places)).length);
    expect(drawn.map(({ slot }) => slot)).not.toContain('asphalt');
    expect(partsOf(town, Object.values(places)).map(({ slot }) => slot)).toContain('asphalt');
  });
});

describe('the ground of the beach', () => {
  const { beach, town, wood } = loadCatalog().pieces;
  const parts = partsOf(beach, []);
  const slotsOf = (list: typeof parts) => new Set(list.map(({ slot }) => slot));
  const pools = parts.filter(({ slot }) => slot === 'water');

  it('is sand and water, while town and wood keep their grass', () => {
    expect(slotsOf(parts)).toEqual(new Set(['beach-sand', 'water']));
    for (const piece of [town, wood]) {
      const slots = slotsOf(partsOf(piece, []));
      expect(slots).toContain('grass');
      expect(slots).not.toContain('beach-sand');
      expect(slots).not.toContain('water');
    }
  });

  it('has flat water just above the sand, up to the rounded edge and never over it', () => {
    const edge = smoothOutline(beach.outline);
    const points = pools.flatMap(({ geometry }) => {
      const positions = geometry.getAttribute('position');
      return Array.from({ length: positions.count }, (_, index) => ({ x: positions.getX(index), y: positions.getY(index), z: positions.getZ(index) }));
    });
    const depths = points.map((point) => Math.min(...edge.map(([x, z]) => distanceBetween({ x, z }, point))));

    expect(pools).toHaveLength(3);
    expect(pools.some(({ outline }) => outline)).toBe(false);
    expect(points.every((point) => point.y > 0 && point.y < 0.05 && isInside(edge, point))).toBe(true);
    expect(Math.min(...depths)).toBeGreaterThan(0.45);
    expect(Math.max(...points.map(({ x }) => x))).toBeGreaterThan(35);
    for (const { geometry } of pools) expect(Array.from(geometry.getAttribute('normal').array).every((value, index) => Math.abs(value - (index % 3 === 1 ? 1 : 0)) < 0.001)).toBe(true);
  });

  it('leaves the strip of the pier free', () => {
    const strip = new Box3(new Vector3(0, -1, -1.99), new Vector3(32.99, 1, 1.99));

    expect(pools.map((pool) => boundsOf([pool], 'water').intersectsBox(strip))).toEqual([false, false, false]);
  });

  it('covers the grass of the town where the two meet, and stays under its street', () => {
    const townParts = partsOf(town, []);
    const [beachEdge, townEdge] = [beach, town].map(({ outline }) => smoothOutline(outline));
    const shared = Array.from({ length: 27 }, (_, row) => row - 13)
      .flatMap((z) => Array.from({ length: 31 }, (_, column) => ({ x: column * 0.05 - 1, z })))
      .map((point) => ({ point, inTown: toWorld(beach.anchor, point) }))
      .filter(({ point, inTown }) => isInside(beachEdge, point) && isInside(townEdge, inTown));
    const heights = shared.map(({ point, inTown }) => ({
      z: point.z,
      sand: heightAt(parts, 'beach-sand', point),
      grass: heightAt(townParts, 'grass', inTown),
      kerb: heightAt(townParts, 'kerb', inTown),
      asphalt: heightAt(townParts, 'asphalt', inTown),
    }));
    const onStreet = heights.filter(({ kerb }) => kerb > -Infinity);

    expect(new Set(heights.map(({ z }) => z)).size).toBe(27);
    expect(Math.min(...heights.map(({ sand, grass }) => sand - grass))).toBeGreaterThan(0.005);
    expect(new Set(onStreet.map(({ z }) => z))).toEqual(new Set([-3, -2, -1, 0, 1, 2, 3]));
    expect(Math.min(...onStreet.map(({ sand, kerb }) => kerb - sand))).toBeGreaterThan(0.005);
    expect(Math.min(...onStreet.filter(({ z }) => Math.abs(z) < 2.5).map(({ sand, asphalt }) => asphalt - sand))).toBeGreaterThan(0.005);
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
