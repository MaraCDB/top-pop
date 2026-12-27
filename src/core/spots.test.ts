import { describe, expect, it } from 'vitest';
import { tinyCatalog } from '../test/tiny-catalog';
import { woodPiece } from '../test/wood-piece';
import { buildCityArea } from './movement';
import { findSafeSpot, frontOf, listVisitables, nearestVisitable, visitNode, visitPlace, type Visitable } from './spots';
import { newGame } from './state';

const tiny = tinyCatalog();
const catalog = {
  ...tiny,
  pieces: { ...tiny.pieces, wood: woodPiece() },
  places: { ...tiny.places, shop: { ...tiny.places.home, id: 'shop', interior: undefined } },
};
const start = newGame().where;
const find = (area: string, x: number, z: number, unrolled: string[] = []) =>
  findSafeSpot({ area, x, z }, catalog, unrolled, buildCityArea(catalog, unrolled, {}));

describe('findSafeSpot', () => {
  it('keeps a spot on the carpet and one inside a place', () => {
    expect(find('town', 5, 3)).toEqual({ area: 'town', x: 5, z: 3 });
    expect(find('home', 0, 8)).toEqual({ area: 'home', x: 0, z: 8 });
  });

  it.each([
    ['an unknown area', 'moon', 0, 0],
    ['a name every object has', 'constructor', 0, 0],
    ['a place without an interior', 'shop', 0, 8],
    ['a point off the carpet', 'town', 300, 0],
  ])('goes back to the start with %s', (_, area, x, z) => {
    expect(find(area, x, z)).toEqual(start);
  });

  it('moves a spot covered by an obstacle to a free one near it, in the coordinates of its piece', () => {
    const area = buildCityArea(catalog, ['wood'], {});
    const { x, z } = catalog.pieces.wood.anchor;
    const spot = findSafeSpot({ area: 'wood', x: 0, z: 0 }, catalog, ['wood'], { ...area, obstacles: [{ x, z, radius: 1 }] });
    expect(spot.area).toBe('wood');
    expect(Math.hypot(spot.x, spot.z)).toBeGreaterThan(1.6);
    expect(Math.hypot(spot.x, spot.z)).toBeLessThan(2.1);
  });

  it('keeps a spot of another piece only when it is unrolled', () => {
    expect(find('wood', 0, 0)).toEqual(start);
    expect(find('wood', 0, 0, ['wood'])).toEqual({ area: 'wood', x: 0, z: 0 });
  });
});

describe('frontOf', () => {
  it('stands 1.5 before the south side of the block', () => {
    expect(frontOf({ x: 3, z: -10, block: { halfWidth: 2.5, halfDepth: 2.1 } })).toEqual({ x: 3, z: -6.4 });
    expect(frontOf({ x: 3, z: -10, block: { radius: 1 } })).toEqual({ x: 3, z: -7.5 });
  });
});

describe('visitNode', () => {
  const block = { halfWidth: 2.6, halfDepth: 13 };
  const lines = [{ text: 'Chiuso.' }];

  it('stops the player before a house, and before a roll on the side of the city', () => {
    const house = visitNode('town', { id: 'house', shape: 'friend-house', x: 3, z: -10, block: { radius: 1 }, lines });
    const east = visitNode('town', { id: 'east', shape: 'roll', x: 52.6, z: 0, block, lines });
    const west = visitNode('town', { id: 'west', shape: 'roll', x: -52.6, z: 0, block, lines });

    expect(house).toEqual({ kind: 'friend-house', id: 'house', front: { area: 'town', x: 3, z: -7.5 } });
    expect(east).toEqual({ kind: 'roll', id: 'east', front: { area: 'town', x: 47, z: 0 } });
    expect(west).toEqual({ kind: 'roll', id: 'west', front: { area: 'town', x: -47, z: 0 } });
  });

  it('leaves out what is hidden, not solid, silent or of another shape', () => {
    const node = { id: 'house', shape: 'friend-house' as const, x: 0, z: 0 };

    expect(visitNode('town', { ...node, block })).toBeNull();
    expect(visitNode('town', { ...node, lines })).toBeNull();
    expect(visitNode('town', { ...node, block, lines, variant: 'hidden' })).toBeNull();
    expect(visitNode('town', { ...node, block, lines, shape: 'bench' })).toBeNull();
  });
});

describe('nearestVisitable', () => {
  const home = visitPlace(tiny.places.home);
  const { x, z } = home.front;
  const from = (dx: number) => ({ area: 'town', x: x + dx, z });

  it('reaches 3.39 units but not 3.41', () => {
    expect(nearestVisitable(from(3.39), [home], catalog)).toBe(home);
    expect(nearestVisitable(from(3.41), [home], catalog)).toBeNull();
  });

  it('chooses the nearest of two, whatever their order', () => {
    const next: Visitable = { kind: 'friend-house', id: 'next', front: from(3) };

    for (const visitables of [
      [home, next],
      [next, home],
    ]) {
      expect(nearestVisitable(from(1), visitables, catalog)).toBe(home);
      expect(nearestVisitable(from(2), visitables, catalog)).toBe(next);
    }
  });

  it('measures in the city what stands in a shifted and turned piece', () => {
    const wood = woodPiece({ x: 50, z: 10, angle: 90 });
    const shifted = { ...catalog, pieces: { ...catalog.pieces, wood } };
    const hut: Visitable = { kind: 'friend-house', id: 'hut', front: { area: 'wood', x: 6, z: 0 } };

    expect(nearestVisitable({ area: 'town', x: 50, z: 7 }, [hut], shifted)).toBe(hut);
    expect(nearestVisitable({ area: 'wood', x: 4, z: 0 }, [hut], shifted)).toBe(hut);
    expect(nearestVisitable({ area: 'town', x: 6, z: 0 }, [hut], shifted)).toBeNull();
  });

  it('finds nothing from inside a place', () => {
    expect(nearestVisitable({ area: 'home', x, z }, [home], catalog)).toBeNull();
  });
});

describe('listVisitables', () => {
  it('takes the things of the open pieces only', () => {
    const hut = { id: 'hut', shape: 'friend-house' as const, x: 6, z: 0, block: { radius: 1 }, lines: [{ text: 'Chiuso.' }] };
    const wide = { ...tiny, pieces: { ...tiny.pieces, wood: { ...woodPiece(), nodes: [hut] } } };
    const ids = (unrolled: string[]) => listVisitables(wide, unrolled).map(({ id }) => id);

    expect(ids([])).toEqual(['home']);
    expect(ids(['wood'])).toEqual(['home', 'hut']);
  });
});
