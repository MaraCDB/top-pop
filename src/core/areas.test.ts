import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { findZone, listZones } from './areas';

const catalog = loadCatalog();
const { home, park, bakery } = catalog.places;

describe('listZones', () => {
  it('has the room and the balcony, only the room, or nothing', () => {
    expect(listZones(home).map(({ id, isBalcony }) => [id, isBalcony])).toEqual([
      ['home', false],
      ['home-balcony', true],
    ]);
    expect(listZones(park).map(({ id }) => id)).toEqual(['park']);
    expect(listZones(bakery)).toEqual([]);
  });
});

describe('findZone', () => {
  it('knows the place of a room and of a balcony, and nothing else', () => {
    expect(findZone('home', catalog)?.place).toBe(home);
    expect(findZone('home-balcony', catalog)?.place).toBe(home);
    for (const area of ['town', 'bakery', 'park-balcony', 'constructor', 'moon']) expect(findZone(area, catalog)).toBeUndefined();
  });
});
