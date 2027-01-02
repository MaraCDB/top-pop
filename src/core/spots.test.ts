import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { tinyCatalog } from '../test/tiny-catalog';
import { cinemaCatalog, threeStoriesCatalog } from '../test/three-stories';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { woodPiece } from '../test/wood-piece';
import { buildCityArea } from './movement';
import { canEnter, exitOf, findSafeSpot, frontOf, frontOfPerson, frontOfRoll, listActors, listVisitables, nearestVisitable, passageTo, toGround, visitNode, visitPlace, wayTo, type Visitable } from './spots';
import { playUntil } from './playthrough';
import type { Anchor, Catalog, SceneNode, Spot } from './sheets';
import { unrollPiece } from './rules';
import { newGame, type GameState } from './state';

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

  it('goes to the other side of the block in a piece turned by 180 degrees', () => {
    const building = { x: 3, z: -10, block: { halfWidth: 2.5, halfDepth: 2.1 } };

    expect(frontOf(building, { x: 40, z: 5, angle: 0 })).toEqual(frontOf(building));
    expect(frontOf(building, { x: 40, z: 5, angle: 180 })).toEqual({ x: 3, z: expect.closeTo(-13.6) });
  });
});

describe('frontOfPerson', () => {
  it('is before the person and on their left, turned only by the anchor of a piece', () => {
    const at = { area: 'wood', x: 10, z: -3 };
    const usual = { area: 'wood', x: expect.closeTo(8.3), z: expect.closeTo(-1.6) };

    expect(frontOfPerson(at)).toEqual(usual);
    expect(frontOfPerson(at, { x: 50, z: 0, angle: 0 })).toEqual(usual);
    expect(frontOfPerson(at, { x: -50, z: 0, angle: 180 })).toEqual({ area: 'wood', x: expect.closeTo(11.7), z: expect.closeTo(-4.4) });
  });
});

describe('findSafeSpot in a room', () => {
  const real = loadCatalog();
  const { nodes } = real.places.park.interior!;
  const fountain = nodes.find(({ id }) => id === 'fountain')!;
  const restore = (x: number, z: number, variants?: Record<string, string>) =>
    findSafeSpot({ area: 'park', x, z }, newGame(), real, buildCityArea(real, [], {}), variants);

  it('keeps the player where nothing covers them, and moves them out of what now stands there', () => {
    expect(restore(-2.2, 7.4)).toEqual({ area: 'park', x: -2.2, z: 7.4 });

    const freed = restore(fountain.x, fountain.z);
    expect(freed.area).toBe('park');
    expect(Math.hypot(freed.x - fountain.x, freed.z - fountain.z)).toBeGreaterThan(2.2);
    expect(findSafeSpot(freed, newGame(), real, buildCityArea(real, [], {}))).toBe(freed);
  });

  it('is not stopped by what the look hides', () => {
    expect(restore(fountain.x, fountain.z, { fountain: 'hidden' })).toEqual({ area: 'park', x: fountain.x, z: fountain.z });
  });
});

describe('visitNode', () => {
  const block = { halfWidth: 2.6, halfDepth: 13 };
  const lines = [{ text: 'Chiuso.' }];

  it('stops the player before a house', () => {
    const house = visitNode('town', { id: 'house', shape: 'friend-house', x: 3, z: -10, block: { radius: 1 }, lines });

    expect(house).toEqual({ kind: 'friend-house', id: 'house', front: { area: 'town', x: 3, z: -7.5 } });
  });

  it('stops the player beside the fishing rod and before the shop with the catches, on the side of the viewer', () => {
    const anchor: Anchor = { x: -50, z: 0, angle: 180 };
    const rod = { id: 'rod', shape: 'fishing-rod' as const, x: 3, z: 2 };
    const shop = { id: 'shop', shape: 'fishing-shop' as const, x: 3, z: 2, block: { radius: 1 } };

    expect(visitNode('beach', rod, anchor)).toEqual({ kind: 'fishing', id: 'rod', front: { area: 'beach', x: expect.closeTo(3), z: expect.closeTo(0.3) } });
    expect(visitNode('beach', shop, anchor)).toEqual({ kind: 'catches', id: 'shop', front: { area: 'beach', x: expect.closeTo(3), z: expect.closeTo(-0.5) } });
    expect(visitNode('beach', { ...rod, variant: 'hidden' }, anchor)).toBeNull();
    expect(visitNode('beach', { ...shop, variant: 'hidden' }, anchor)).toBeNull();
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
  it('takes the roll of a closed piece, the things of the piece once it is open, and the next roll when no piece is closed', () => {
    const hut = { id: 'hut', shape: 'friend-house' as const, x: 6, z: 0, block: { radius: 1 }, lines: [{ text: 'Chiuso.' }] };
    const wide = { ...tiny, pieces: { ...tiny.pieces, wood: { ...woodPiece(), nodes: [hut] } } };
    const ids = (unrolled: string[]) => listVisitables(wide, { ...newGame(), unrolled }).map(({ id }) => id);

    expect(ids([])).toEqual(['home', 'wood', 'nilo']);
    expect(ids(['wood'])).toEqual(['home', 'hut', 'next-roll', 'nilo']);
    expect(listVisitables(wide, { ...newGame(), unrolled: ['wood'] }).find(({ kind }) => kind === 'next-roll')!.front).toMatchObject({ area: 'town', x: 2 });
  });

  it('takes the fishing rod and the shop with the catches once their piece is open, in any story', () => {
    const nodes = [
      { id: 'rod', shape: 'fishing-rod' as const, x: 6, z: 0 },
      { id: 'shop', shape: 'fishing-shop' as const, x: -6, z: 0, block: { radius: 1 } },
    ];
    const wide = { ...tiny, pieces: { ...tiny.pieces, wood: { ...woodPiece(), nodes } } };
    const kinds = (unrolled: string[]) => listVisitables(wide, { ...newGame(), unrolled }).map(({ kind }) => kind);

    expect(kinds([])).toEqual(['place', 'roll', 'resident']);
    expect(kinds(['wood'])).toEqual(['place', 'fishing', 'catches', 'next-roll', 'resident']);
  });

  it('leaves out what the look hides', () => {
    const hut = { id: 'hut', shape: 'friend-house' as const, x: 6, z: 0, block: { radius: 1 }, lines: [{ text: 'Chiuso.' }] };
    const town = { ...tiny.pieces.town, nodes: [hut] };
    const ids = (variants: Record<string, string>) => listVisitables({ ...tiny, pieces: { town, wood: woodPiece() } }, newGame(), variants).map(({ id }) => id);

    expect(ids({})).toEqual(['home', 'hut', 'wood', 'nilo']);
    expect(ids({ hut: 'hidden' })).toEqual(['home', 'wood', 'nilo']);
  });

  it('adds who and what the steps in progress need, in the city and in the rooms, and marks it', () => {
    const busy = withSteps(tiny, [talkStep('nilo'), findStep('spoon', { area: 'home', x: -2, z: 5 }), useStep('home-plant'), useStep('bench-1')]);
    const needed = listVisitables(busy.catalog, busy.state).filter(({ isNeeded }) => isNeeded);

    expect(needed).toEqual([
      { kind: 'node', id: 'bench-1', front: { area: 'town', x: 0, z: expect.closeTo(-4.3) }, isNeeded: true },
      { kind: 'node', id: 'home-plant', front: { area: 'home', x: 3, z: expect.closeTo(4.7) }, isNeeded: true },
      { kind: 'resident', id: 'nilo', front: { area: 'town', x: -1.7, z: 4.4 }, isNeeded: true },
      { kind: 'object', id: 'spoon', front: { area: 'home', x: -2, z: 5 }, isNeeded: true },
    ]);
    expect(listVisitables(tiny, newGame()).some(({ isNeeded }) => isNeeded)).toBe(false);
  });
});

describe('the node that starts a finale', () => {
  const cinema = cinemaCatalog();
  const beachOpen = unrollPiece(playUntil(cinema, newGame(), { story: 'ines', chapter: 'ines-3' }), cinema, 'beach');
  const inFinale = (step?: string) => playUntil(cinema, beachOpen, { story: 'finale', chapter: 'finale-1', step });
  const clothIn = (state: GameState) => listVisitables(cinema, state).filter(({ id }) => id === 'cloth');
  const cloth = { kind: 'node', id: 'cloth', front: { area: 'beach', x: 14, z: expect.closeTo(1.3) }, isNeeded: true };

  it('can be visited while the finale can begin, by day and by night, and while its step uses it, and at no other moment', () => {
    expect(clothIn(newGame())).toEqual([]);
    expect(clothIn({ ...beachOpen, time: 'day' })).toEqual([cloth]);
    expect(clothIn({ ...beachOpen, time: 'night' })).toEqual([cloth]);
    expect(clothIn(inFinale('have-idea'))).toEqual([]);
    expect(clothIn(inFinale('raise-cloth'))).toEqual([cloth]);
    expect(clothIn(inFinale('watch'))).toEqual([]);
    expect(clothIn(inFinale())).toEqual([]);
  });

  it('is not there for a story of a resident', () => {
    const { finale } = cinema.stories;
    const usual: Catalog = { ...cinema, stories: { ...cinema.stories, finale: { ...finale, kind: 'resident' } } };

    expect(listVisitables(usual, beachOpen).some(({ id }) => id === 'cloth')).toBe(false);
  });
});

describe('the stop points of the city', () => {
  const lines = [{ text: 'Chiuso.' }];
  const cityStep = (source: Catalog, front: Spot, thing: Spot) => {
    const [stop, start] = [toGround(front, source).point, toGround(thing, source).point];
    return { x: stop.x - start.x, z: stop.z - start.z };
  };

  it.each<Anchor['angle']>([0, 90, 180, 270])('are on the side of the viewer in a piece turned by %i degrees', (angle) => {
    const nodes = [
      { id: 'hut', shape: 'friend-house' as const, x: 20, z: 4, block: { radius: 2 }, lines },
      { id: 'stall', shape: 'bench' as const, x: 12, z: 6, block: { radius: 1 } },
      { id: 'net', shape: 'bench' as const, x: 8, z: -6 },
    ];
    const nilo = { ...tiny.residents.nilo, at: { area: 'wood', x: 10, z: -3 } };
    const wide = { ...tiny, residents: { nilo }, pieces: { ...tiny.pieces, wood: { ...woodPiece({ x: -50, z: 0, angle }), nodes } } };
    const busy = withSteps(wide, [useStep('stall'), useStep('net')]);
    const things = new Map<string, Spot>([...nodes.map(({ id, x, z }): [string, Spot] => [id, { area: 'wood', x, z }]), ['nilo', nilo.at]]);
    const steps = listVisitables(busy.catalog, { ...busy.state, unrolled: ['wood'] }).flatMap(({ id, front }) =>
      things.has(id) ? [[id, cityStep(wide, front, things.get(id)!)]] : [],
    );

    expect(Object.fromEntries(steps)).toEqual({
      hut: { x: expect.closeTo(0), z: expect.closeTo(3.5) },
      stall: { x: expect.closeTo(0), z: expect.closeTo(2.5) },
      net: { x: expect.closeTo(0), z: expect.closeTo(1.7) },
      nilo: { x: expect.closeTo(-1.7), z: expect.closeTo(1.4) },
    });
  });

  it('are the usual ones for the houses, the residents and the things to use of the real town and wood', () => {
    const { town, wood } = loadCatalog().pieces;
    const used = wood.nodes.filter(({ variant }) => variant !== 'hidden');
    const busy = withSteps(loadCatalog(), used.map(({ id }) => useStep(id)));
    const state = { ...busy.state, unrolled: ['wood'] };
    const visitables = listVisitables(busy.catalog, state);
    const depthOf = ({ block }: SceneNode) => (block ? ('radius' in block ? block.radius : block.halfDepth) + 1.5 : 1.7);
    const before = (area: string, nodes: SceneNode[]) => nodes.map((node) => ({ id: node.id, front: { area, x: node.x, z: node.z + depthOf(node) } }));
    const houses = before('town', town.nodes.filter(({ shape, block, lines: said }) => shape === 'friend-house' && block && said));
    const people = listActors(busy.catalog, state).map(({ id, at }) => ({ id, front: { ...at, x: at.x - 1.7, z: at.z + 1.4 } }));

    for (const list of [houses, people, used]) expect(list.length).toBeGreaterThan(0);
    for (const { id, front } of [...houses, ...people, ...before('wood', used)]) {
      expect(visitables.find((visitable) => visitable.id === id)?.front, id).toEqual({ ...front, x: expect.closeTo(front.x), z: expect.closeTo(front.z) });
    }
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

  it('turns who is turned in the cast of a step, and nobody else', () => {
    const at = { area: 'town', x: 5, z: 3 };
    const turned = withSteps(tiny, [{ ...talkStep('nilo'), cast: [{ resident: 'nilo', at, isTurned: true }] }]);
    const facing = withSteps(tiny, [{ ...talkStep('nilo'), cast: [{ resident: 'nilo', at }] }]);

    expect(listActors(turned.catalog, turned.state)).toEqual([{ kind: 'resident', id: 'nilo', at, isNeeded: true, isTurned: true }]);
    expect(listActors(facing.catalog, facing.state)).toEqual([{ kind: 'resident', id: 'nilo', at, isNeeded: true }]);
    expect(listVisitables(turned.catalog, turned.state)).toEqual(listVisitables(facing.catalog, facing.state));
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
    const { home } = tiny.places;
    const larger = { ...home, interior: { ...home.interior!, size: { width: 24, depth: 16 } } };

    expect(exitOf(home)).toEqual({ area: 'home', x: 0, z: 9.4 });
    expect(exitOf(larger)).toEqual({ area: 'home', x: 0, z: 14.4 });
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

describe('the home with a balcony', () => {
  const real = loadCatalog();
  const { home, park } = real.places;
  const inCity = { area: 'town', x: 5, z: 3 };
  const inRoom = { area: 'home', x: 0, z: 6 };
  const onBalcony = { area: 'home-balcony', x: 0, z: -1.2 };
  const homeFront = visitPlace(home).front;
  const footOfStairs = { area: 'home', x: 6.2, z: expect.closeTo(4.6) };
  const topOfStairs = { area: 'home-balcony', x: 6.2, z: expect.closeTo(-0.9) };

  it('is reached by the door, and its balcony by the stairs', () => {
    const throughDoor = { front: homeFront, landing: { area: 'home', ...home.interior!.entry } };

    expect(passageTo('home', inCity, real)).toEqual(throughDoor);
    expect(passageTo('home-balcony', inCity, real)).toEqual(throughDoor);
    expect(passageTo('home-balcony', inRoom, real)).toEqual({ front: footOfStairs, landing: { area: 'home-balcony', ...home.interior!.balcony!.entry } });
  });

  it('is left by the way out, and from the balcony by the stairs first', () => {
    const down = { front: topOfStairs, landing: footOfStairs };

    expect(passageTo('town', inRoom, real)).toEqual({ front: exitOf(home), landing: homeFront });
    expect(passageTo('park', inRoom, real)).toEqual({ front: exitOf(home), landing: homeFront });
    expect(passageTo('home', onBalcony, real)).toEqual(down);
    expect(passageTo('town', onBalcony, real)).toEqual(down);
    expect(wayTo(inCity, onBalcony, real)).toEqual(topOfStairs);
  });

  it('has no passage to where the player already is or to an unknown area', () => {
    expect(passageTo('town', inCity, real)).toBeNull();
    expect(passageTo('home', inRoom, real)).toBeNull();
    expect(passageTo('home-balcony', onBalcony, real)).toBeNull();
    for (const where of [inCity, inRoom, onBalcony]) expect(passageTo('moon', where, real)).toBeNull();
  });

  it('can be visited in every part, with what leads elsewhere', () => {
    const inside = listVisitables(real, newGame()).filter(({ front }) => front.area.startsWith('home'));

    expect(inside.map(({ id, front, leadsTo, isNeeded }) => [id, front.area, leadsTo, isNeeded])).toEqual([
      ['wardrobe', 'home', undefined, undefined],
      ['home-television', 'home', undefined, undefined],
      ['home-desk', 'home', undefined, undefined],
      ['home-picture', 'home', undefined, undefined],
      ['home-stairs', 'home', 'home-balcony', undefined],
      ['home-stairs-down', 'home-balcony', 'home', undefined],
    ]);
  });

  it('offers the wardrobe that changes the look, without a sentence', () => {
    const wardrobe = listVisitables(real, newGame()).find(({ id }) => id === 'wardrobe');

    expect(wardrobe).toMatchObject({ kind: 'node', front: { area: 'home' }, changesLook: true });
    expect(real.places.home.interior!.nodes[0].lines).toBeUndefined();
  });

  it('offers a thing that opens a guest game even when it has no sentence', () => {
    const interior = { ...home.interior!, nodes: [{ id: 'pot-at-home', shape: 'bush' as const, x: 0, z: 0, playsGame: 'flower-shop' as const }] };
    const found = listVisitables({ ...real, places: { ...real.places, home: { ...home, interior } } }, newGame());

    expect(found.find(({ id }) => id === 'pot-at-home')).toMatchObject({ kind: 'node', front: { area: 'home' }, playsGame: 'flower-shop' });
  });

  it('offers a thing that opens a panel even when it has no sentence', () => {
    const interior = { ...home.interior!, nodes: [{ id: 'easel', shape: 'bush' as const, x: 0, z: 0, opensPanel: 'pictures' as const }] };
    const found = listVisitables({ ...real, places: { ...real.places, home: { ...home, interior } } }, newGame());

    expect(found.find(({ id }) => id === 'easel')).toMatchObject({ kind: 'node', front: { area: 'home' }, opensPanel: 'pictures' });
  });

  it('keeps a save made on the balcony, unless the home is closed or has no balcony', () => {
    const restore = (source: Catalog) => findSafeSpot(onBalcony, newGame(), source, buildCityArea(source, [], {}));
    const withHome = (changes: Partial<typeof home>) => ({ ...real, places: { park, home: { ...home, ...changes } } });

    expect(restore(real)).toEqual(onBalcony);
    expect(restore(withHome({ opens: { cityLevel: 1 } }))).toEqual(start);
    expect(restore(withHome({ interior: { nodes: [], entry: { x: 0, z: 8 } } }))).toEqual(start);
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
