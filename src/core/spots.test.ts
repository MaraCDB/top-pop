import { describe, expect, it } from 'vitest';
import { tinyCatalog } from '../test/tiny-catalog';
import { woodPiece } from '../test/wood-piece';
import { buildCityArea } from './movement';
import { findSafeSpot, frontOf } from './spots';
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
