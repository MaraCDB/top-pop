import { describe, expect, it } from 'vitest';
import { tinyCatalog } from '../test/tiny-catalog';
import { threeStoriesCatalog } from '../test/three-stories';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { woodPiece } from '../test/wood-piece';
import { buildCityArea } from './movement';
import { canEnter, exitOf, findSafeSpot, frontOf, frontOfRoll, listActors, listVisitables, nearestVisitable, toGround, visitNode, visitPlace, wayTo, type Visitable } from './spots';
import { playUntil } from './playthrough';
import type { Catalog } from './sheets';
import { newGame } from './state';

const tiny = tinyCatalog();
const catalog = {
  ...tiny,
  pieces: { ...tiny.pieces, wood: woodPiece() },
  places: { ...tiny.places, shop: { ...tiny.places.home, id: 'shop', interior: undefined }, club: { ...tiny.places.home, id: 'club', opens: { cityLevel: 1 } } },
};
const start = newGame().where;
const find = (area: string, x: number, z: number, unrolled: string[] = []) =>
  findSafeSpot({ area, x, z }, { ...newGame(), unrolled }, catalog, buildCityArea(catalog, unrolled, {}));

describe('findSafeSpot', () => {
  it('keeps a spot on the carpet and one inside a place', () => {
    expect(find('town', 5, 3)).toEqual({ area: 'town', x: 5, z: 3 });
    expect(find('home', 0, 8)).toEqual({ area: 'home', x: 0, z: 8 });
  });

  it.each([
    ['an unknown area', 'moon', 0, 0],
    ['a name every object has', 'constructor', 0, 0],
    ['a place without an interior', 'shop', 0, 8],
    ['a place still closed', 'club', 0, 8],
    ['a point off the carpet', 'town', 300, 0],
  ])('goes back to the start with %s', (_, area, x, z) => {
    expect(find(area, x, z)).toEqual(start);
  });

  it('moves a spot covered by an obstacle to a free one near it, in the coordinates of its piece', () => {
    const area = buildCityArea(catalog, ['wood'], {});
    const { x, z } = catalog.pieces.wood.anchor;
    const spot = findSafeSpot({ area: 'wood', x: 0, z: 0 }, { ...newGame(), unrolled: ['wood'] }, catalog, { ...area, obstacles: [{ x, z, radius: 1 }] });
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

  it('stops the player before a house', () => {
    const house = visitNode('town', { id: 'house', shape: 'friend-house', x: 3, z: -10, block: { radius: 1 }, lines });

    expect(house).toEqual({ kind: 'friend-house', id: 'house', front: { area: 'town', x: 3, z: -7.5 } });
  });

  it('leaves out what is hidden, not solid, silent or of another shape', () => {
    const node = { id: 'house', shape: 'friend-house' as const, x: 0, z: 0 };

    expect(visitNode('town', { ...node, block })).toBeNull();
    expect(visitNode('town', { ...node, lines })).toBeNull();
    expect(visitNode('town', { ...node, block, lines, variant: 'hidden' })).toBeNull();
    expect(visitNode('town', { ...node, block, lines, shape: 'bench' })).toBeNull();
    expect(visitNode('town', { ...node, block, lines, shape: 'roll' })).toBeNull();
  });
});

describe('frontOfRoll', () => {
  it('stops the player on the city, just before the edge where the roll waits, on either side', () => {
    const east = frontOfRoll(woodPiece(), catalog);
    const west = frontOfRoll(woodPiece({ x: -50, z: 0, angle: 180 }), catalog);

    expect(east).toEqual({ area: 'town', x: 47, z: 0 });
    expect(west.area).toBe('town');
    expect(west.x).toBeCloseTo(-47);
    expect(west.z).toBeCloseTo(0);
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

  it('finds nothing of the city from inside a place', () => {
    expect(nearestVisitable({ area: 'home', x, z }, [home], catalog)).toBeNull();
  });

  it('reaches only 2 units in a room and for an object to find', () => {
    const plant: Visitable = { kind: 'node', id: 'home-plant', front: { area: 'home', x: 3, z: 5 } };
    const flower: Visitable = { kind: 'object', id: 'lost-flower', front: { area: 'town', x: 10, z: -3 } };

    expect(nearestVisitable({ area: 'home', x: 1.01, z: 5 }, [plant], catalog)).toBe(plant);
    expect(nearestVisitable({ area: 'home', x: 0.99, z: 5 }, [plant], catalog)).toBeNull();
    expect(nearestVisitable({ area: 'town', x: 8.01, z: -3 }, [flower], catalog)).toBe(flower);
    expect(nearestVisitable({ area: 'town', x: 7.99, z: -3 }, [flower], catalog)).toBeNull();
  });

  it('chooses what a step needs before what is nearer, but only within reach', () => {
    const needed: Visitable = { kind: 'resident', id: 'nilo', front: from(3), isNeeded: true };

    expect(nearestVisitable(from(0), [home, needed], catalog)).toBe(needed);
    expect(nearestVisitable(from(-1), [home, needed], catalog)).toBe(home);
  });
});

describe('listVisitables', () => {
  it('takes the roll of a closed piece, and the things of the piece once it is open', () => {
    const hut = { id: 'hut', shape: 'friend-house' as const, x: 6, z: 0, block: { radius: 1 }, lines: [{ text: 'Chiuso.' }] };
    const wide = { ...tiny, pieces: { ...tiny.pieces, wood: { ...woodPiece(), nodes: [hut] } } };
    const ids = (unrolled: string[]) => listVisitables(wide, { ...newGame(), unrolled }).map(({ id }) => id);

    expect(ids([])).toEqual(['home', 'wood', 'nilo']);
    expect(ids(['wood'])).toEqual(['home', 'hut', 'nilo']);
  });

  it('leaves out what the look hides', () => {
    const hut = { id: 'hut', shape: 'friend-house' as const, x: 6, z: 0, block: { radius: 1 }, lines: [{ text: 'Chiuso.' }] };
    const town = { ...tiny.pieces.town, nodes: [hut] };
    const ids = (variants: Record<string, string>) => listVisitables({ ...tiny, pieces: { town } }, newGame(), variants).map(({ id }) => id);

    expect(ids({})).toEqual(['home', 'hut', 'nilo']);
    expect(ids({ hut: 'hidden' })).toEqual(['home', 'nilo']);
  });

  it('adds who and what the steps in progress need, in the city and in the rooms, and marks it', () => {
    const busy = withSteps(tiny, [talkStep('nilo'), findStep('spoon', { area: 'home', x: -2, z: 5 }), useStep('home-plant'), useStep('bench-1')]);
    const needed = listVisitables(busy.catalog, busy.state).filter(({ isNeeded }) => isNeeded);

    expect(needed).toEqual([
      { kind: 'node', id: 'bench-1', front: { area: 'town', x: 0, z: expect.closeTo(-4.3) }, isNeeded: true },
      { kind: 'node', id: 'home-plant', front: { area: 'home', x: 3, z: expect.closeTo(4.7) }, isNeeded: true },
      { kind: 'resident', id: 'nilo', front: { area: 'town', x: 0, z: 4.4 }, isNeeded: true },
      { kind: 'object', id: 'spoon', front: { area: 'home', x: -2, z: 5 }, isNeeded: true },
    ]);
    expect(listVisitables(tiny, newGame()).some(({ isNeeded }) => isNeeded)).toBe(false);
  });
});

describe('listActors', () => {
  const withNilo = (change: Partial<Catalog['residents'][string]>) => ({ ...tiny, residents: { nilo: { ...tiny.residents.nilo, ...change } } });

  it('has the residents who are around now', () => {
    expect(listActors(tiny, newGame())).toEqual([{ kind: 'resident', id: 'nilo', at: { area: 'town', x: 0, z: 3 } }]);
    expect(listActors(withNilo({ presence: 'day' }), { ...newGame(), time: 'night' })).toEqual([]);
  });

  it('has a shopkeeper only when a step asks for them', () => {
    const shop = withNilo({ onlyInStory: true });
    const busy = withSteps(shop, [talkStep('nilo')]);

    expect(listActors(shop, newGame())).toEqual([]);
    expect(listActors(busy.catalog, busy.state)).toEqual([{ kind: 'resident', id: 'nilo', at: { area: 'town', x: 0, z: 3 }, isNeeded: true }]);
  });

  it('has the object to find with its shape', () => {
    const at = { area: 'home', x: -2, z: 5 };
    const busy = withSteps(tiny, [findStep('spoon', at)]);

    expect(listActors(busy.catalog, busy.state)).toContainEqual({ kind: 'object', id: 'spoon', at, shape: 'flower', isNeeded: true });
  });
});

describe('the ground', () => {
  it('is one for all the pieces and another for each room', () => {
    const turned = { ...catalog, pieces: { ...catalog.pieces, wood: woodPiece({ x: 50, z: 10, angle: 0 }) } };

    expect(toGround({ area: 'wood', x: 2, z: 1 }, turned)).toEqual({ ground: 'city', point: { x: 52, z: 11 } });
    expect(toGround({ area: 'home', x: 2, z: 1 }, turned)).toEqual({ ground: 'home', point: { x: 2, z: 1 } });
  });

  it('can be entered only when the place has an interior and is open', () => {
    const { home } = tiny.places;
    const locked = { ...catalog, places: { home: { ...home, opens: { cityLevel: 1 } } } };

    expect(canEnter(newGame(), catalog, 'home')).toBe(true);
    expect(canEnter(newGame(), catalog, 'shop')).toBe(false);
    expect(canEnter(newGame(), catalog, 'constructor')).toBe(false);
    expect(canEnter(newGame(), locked, 'home')).toBe(false);
  });

  it('has its way out on the side of the player, in line with the entry', () => {
    expect(exitOf(tiny.places.home)).toEqual({ area: 'home', x: 0, z: 9.4 });
  });
});

describe('wayTo', () => {
  const inCity = { area: 'town', x: 5, z: 3 };
  const atHome = { area: 'home', x: 0, z: 6 };

  it('goes straight to a spot on the same ground, also of another piece', () => {
    const inWood = { area: 'wood', x: 4, z: 0 };
    expect(wayTo(inWood, inCity, catalog)).toBe(inWood);
    expect(wayTo(atHome, { ...atHome, x: 2 }, catalog)).toBe(atHome);
  });

  it('goes through the door from the city, and through the way out from a room', () => {
    const door = { area: 'town', ...tiny.places.home.door };
    expect(wayTo(atHome, inCity, catalog)).toEqual(door);
    expect(wayTo(inCity, atHome, catalog)).toEqual(exitOf(tiny.places.home));
  });
});

describe('the puzzle in progress', () => {
  it('can be visited at the guide of its step, with the id of its story', () => {
    const stories = threeStoriesCatalog();
    const state = playUntil(stories, newGame(), { story: 'nilo', chapter: 'nilo-2', step: 'sort-morning' });
    const { guide } = stories.stories.nilo.chapters[1].steps[0];
    expect(listVisitables(stories, state)).toContainEqual({ kind: 'order', id: 'nilo', front: guide, isNeeded: true });
    expect(listVisitables(stories, newGame()).some(({ kind }) => kind === 'order')).toBe(false);
  });
});
