import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { chooseShow, dayKey, seasonOf } from './calendar';
import type { SeasonId } from './sheets';

describe('seasonOf', () => {
  it.each([
    [1, 1, 'winter'],
    [3, 20, 'winter'],
    [3, 21, 'spring'],
    [6, 20, 'spring'],
    [6, 21, 'summer'],
    [9, 22, 'summer'],
    [9, 23, 'autumn'],
    [12, 20, 'autumn'],
    [12, 21, 'winter'],
  ])('month %i day %i is in %s, from the first to the last minute', (month, day, season) => {
    expect(seasonOf(new Date(2027, month - 1, day, 0, 0))).toBe(season);
    expect(seasonOf(new Date(2027, month - 1, day, 23, 59))).toBe(season);
  });
});

describe('chooseShow', () => {
  const { beach, wood, town } = loadCatalog().pieces;
  const seasons: SeasonId[] = ['winter', 'spring', 'summer', 'autumn'];

  it('gives the winter show only in winter, and only to a piece that has one', () => {
    expect(seasons.map((season) => chooseShow(beach, season)?.finish)).toEqual(['gulls', 'wave', 'wave', 'wave']);
    expect(seasons.map((season) => chooseShow(wood, season))).toEqual(seasons.map(() => wood.show));
    expect(wood.show?.finish).toBe('birds');
    expect(chooseShow(town, 'winter')).toBeUndefined();
  });
});

describe('dayKey', () => {
  it('writes the local day, whatever the hour', () => {
    expect(dayKey(new Date(2027, 0, 5, 0, 1))).toBe('2027-01-05');
    expect(dayKey(new Date(2027, 10, 30, 23, 59))).toBe('2027-11-30');
  });
});
