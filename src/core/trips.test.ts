import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { SLOW_TEST_TIMEOUT_MS } from '../test/slow-test';
import { tinyCatalog } from '../test/tiny-catalog';
import { useStep, withSteps } from '../test/with-steps';
import { isInside, toWorld } from './geometry';
import { buildCityArea, buildRoomArea, createWalker, openPieces, SPEEDS, stepWalker } from './movement';
import type { Point, SceneNode } from './sheets';
import { exitOf, listVisitables, nearestVisitable } from './spots';
import { newGame } from './state';
import { buildStreetGraph, findRoute } from './streets';
import { simulateTrip, type Trip } from './trips';

const catalog = loadCatalog();
const RANDOM_POINTS = 300;
const RANDOM_POINTS_TIMEOUT_MS = 5 * SLOW_TEST_TIMEOUT_MS;
const STEERING_SECONDS = 9;
const DIRECTIONS = 32;

const createRandom = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const generators = [7, 1009, 4242].map((seed) => ({ seed, random: createRandom(seed) }));
const randomPoints = (minX: number, maxX: number, minZ: number, maxZ: number) =>
  generators.map(({ seed, random }) => ({
    seed,
    points: Array.from({ length: RANDOM_POINTS }, () => ({ x: minX + random() * (maxX - minX), z: minZ + random() * (maxZ - minZ) })),
  }));

const cityArea = buildCityArea(catalog, [], {});
const graph = buildStreetGraph(openPieces(catalog, []));
const cityDoors = Object.values(catalog.places)
  .filter(({ at }) => at.area === 'town')
  .map(({ door }) => toWorld(catalog.pieces.town.anchor, door));

const nodeFronts = listVisitables(catalog, newGame())
  .filter(({ kind }) => kind === 'friend-house' || kind === 'roll')
  .map(({ front }) => toWorld(catalog.pieces[front.area].anchor, front));

const furniture = [
  [0.4, 2.2, 2.4],
  [-5.4, 2.4, 1.4],
  [5.4, 3, 1],
  [-5.6, 8.3, 0.8],
].map(([x, z, radius], index): SceneNode => ({ id: `furniture-${index}`, shape: 'bush', x, z, block: { radius } }));
const roomArea = buildRoomArea({ ...tinyCatalog().places.home, interior: { entry: { x: 0, z: 8 }, nodes: furniture } });

const { park } = catalog.places;
const parkArea = buildRoomArea(park);
const parkUse = withSteps(
  catalog,
  park.interior!.nodes.map(({ id }) => useStep(id)),
);
const parkSpots = [
  ...listVisitables(parkUse.catalog, parkUse.state)
    .map(({ front }) => front)
    .filter(({ area }) => area === 'park'),
  { ...park.interior!.entry },
  exitOf(park),
];

const areas = [
  {
    name: 'the city',
    doors: cityDoors,
    targets: randomPoints(-52, 52, -36, 36),
    speeds: SPEEDS.city,
    walk: (from: Point, to: Point, speed: number, dt: number) => simulateTrip(from, findRoute(graph, from, to, cityArea), cityArea, speed, dt),
  },
  {
    name: 'a room',
    doors: [
      { x: 0, z: 8 },
      { x: -5.4, z: 4.6 },
      { x: 5.2, z: 4.9 },
    ],
    targets: randomPoints(-6.8, 6.8, 0.6, 9.8),
    speeds: SPEEDS.room,
    walk: (from: Point, to: Point, speed: number, dt: number) => simulateTrip(from, [to], roomArea, speed, dt),
  },
];

const cases = areas.flatMap((area) =>
  [60, 30, 20].flatMap((rate) => Object.entries(area.speeds).map(([mode, speed]) => ({ ...area, rate, mode, speed }))),
);

const notArrived = (trips: Trip[]) => trips.filter(({ ended }) => ended !== 'arrived');

describe.each(cases)('trips in $name at $rate frames per second, $mode', ({ doors, targets, walk, rate, speed }) => {
  it('go from every door to every door', () => {
    const trips = doors.flatMap((from) => doors.filter((to) => to !== from).map((to) => walk(from, to, speed, 1 / rate)));

    expect(trips).toHaveLength(doors.length * (doors.length - 1));
    expect(notArrived(trips)).toEqual([]);
  });

  it.each(targets)('always end towards random points, and always arrive from there to a door, seed $seed', ({ points }) => {
    const outward = points.map((point, index) => walk(doors[index % doors.length], point, speed, 1 / rate));
    const back = outward.map(({ at }, index) => walk(at, doors[(index + 1) % doors.length], speed, 1 / rate));

    expect(outward).toHaveLength(RANDOM_POINTS);
    expect(outward.filter(({ ended }) => ended === null)).toEqual([]);
    expect(notArrived(back)).toEqual([]);
  }, RANDOM_POINTS_TIMEOUT_MS);
});

describe.each(cases.filter(({ name }) => name === 'a room'))('trips in the park at $rate frames per second, $mode', ({ rate, speed }) => {
  it('arrive from every thing to touch, from the entry and from the exit to all the others', () => {
    const trips = parkSpots.flatMap((from) => parkSpots.filter((to) => to !== from).map((to) => simulateTrip(from, [to], parkArea, speed, 1 / rate)));

    expect(parkSpots).toHaveLength(9);
    expect(trips).toHaveLength(72);
    expect(notArrived(trips)).toEqual([]);
  });
});

const { home } = catalog.places;
const homeVisitables = listVisitables(catalog, newGame()).filter(({ front }) => front.area.startsWith('home'));

describe.each(cases.filter(({ name }) => name === 'a room'))('trips at home at $rate frames per second, $mode', ({ rate, speed }) => {
  const walkBetween = (isBalcony: boolean, spots: Point[]) => {
    const area = buildRoomArea(home, {}, isBalcony);
    return spots.flatMap((from) => spots.filter((to) => to !== from).map((to) => simulateTrip(from, [to], area, speed, 1 / rate)));
  };
  const frontsIn = (area: string) => homeVisitables.map(({ front }) => front).filter((front) => front.area === area);

  it('go from the entry to the wardrobe, the television, the desk, the picture and the stairs, and between them', () => {
    const trips = walkBetween(false, [home.interior!.entry, exitOf(home), ...frontsIn('home')]);

    expect(trips).toHaveLength(42);
    expect(notArrived(trips)).toEqual([]);
  });

  it('go back to the stairs from every point of the balcony', () => {
    const stairs = frontsIn('home-balcony');
    const [down] = homeVisitables.filter(({ front }) => front.area === 'home-balcony');
    const area = buildRoomArea(home, {}, true);
    const trips = [-6.6, -3, 0, 4, 6.6].flatMap((x) => [-2.6, -0.8].map((z) => simulateTrip({ x, z }, [down.front], area, speed, 1 / rate)));

    expect(stairs).toHaveLength(1);
    expect(trips.filter(({ at }) => nearestVisitable({ area: 'home-balcony', ...at }, [down], catalog) === null)).toEqual([]);
    expect(walkBetween(true, [home.interior!.balcony!.entry, { x: -6, z: -1.5 }]).filter(({ ended }) => ended !== 'arrived')).toEqual([]);
  });
});

const cityCases = cases.filter(({ name }) => name === 'the city');

describe.each(cityCases)('trips to the friends and to the rolls, at $rate frames per second, $mode', ({ doors, walk, rate, speed }) => {
  it('arrive in front of every friend house and roll from every door', () => {
    const trips = doors.flatMap((from) => nodeFronts.map((to) => walk(from, to, speed, 1 / rate)));

    expect(trips).toHaveLength(72);
    expect(notArrived(trips)).toEqual([]);
  });
});

const unrolled = ['wood'];
const openArea = buildCityArea(catalog, unrolled, {});
const openGraph = buildStreetGraph(openPieces(catalog, unrolled));
const { wood } = catalog.pieces;
const woodSpots = [
  [3, 0],
  [10, 0],
  [10, -8],
  [24.6, 4.6],
  [24.6, -4.6],
  [31, 0],
  [21, 8],
].map(([x, z]) => toWorld(wood.anchor, { x, z }));
const isInWood = ({ x, z }: Point) => isInside(wood.outline, { x: x - wood.anchor.x, z: z - wood.anchor.z });

describe.each(cityCases)('trips between the city and the open wood, at $rate frames per second, $mode', ({ doors, rate, speed }) => {
  const walkOpen = (from: Point, to: Point) => simulateTrip(from, findRoute(openGraph, from, to, openArea), openArea, speed, 1 / rate);

  it('arrive in the wood from every door, and back', () => {
    const outward = doors.flatMap((from) => woodSpots.map((to) => walkOpen(from, to)));
    const back = woodSpots.flatMap((from) => doors.map((to) => walkOpen(from, to)));

    expect(notArrived(outward)).toEqual([]);
    expect(outward.every(({ at }) => isInWood(at))).toBe(true);
    expect(notArrived(back)).toEqual([]);
  });

  it('cross the joint with the joystick, both ways and also away from the street', () => {
    const steerAcross = (from: Point, x: number) => {
      let walker = createWalker(from);
      for (let frame = 0; frame < 3 * rate; frame++) walker = stepWalker(walker, { direction: { x, z: 0 }, speed }, openArea, 1 / rate).walker;
      return walker.at;
    };

    for (const z of [0, 5, -5]) {
      expect(steerAcross({ x: 45, z }, 1).x).toBeGreaterThan(55);
      expect(steerAcross({ x: 55, z }, -1).x).toBeLessThan(45);
    }
  });
});

describe.each(cityCases)('after the joystick, at $rate frames per second, $mode', ({ doors, walk, rate, speed }) => {
  const [{ outline }] = cityArea.pieces;
  const isAtEdge = (point: Point) => !isInside(outline, point, 0.94);

  function steer(from: Point, angle: number): Point {
    const direction = { x: Math.cos(angle), z: Math.sin(angle) };
    let walker = createWalker(from);
    for (let frame = 0; frame < STEERING_SECONDS * rate; frame++) walker = stepWalker(walker, { direction, speed }, cityArea, 1 / rate).walker;
    return walker.at;
  }

  it('trips arrive at every door from the edge, all around the carpet', () => {
    const angles = Array.from({ length: DIRECTIONS }, (_, index) => (index * 2 * Math.PI) / DIRECTIONS);
    const starts = doors.flatMap((door) => angles.map((angle) => steer(door, angle))).filter(isAtEdge);
    const sides = new Set(starts.map(({ x, z }) => Math.floor(((Math.atan2(z / 34, x / 50) + Math.PI) / (2 * Math.PI)) * 12) % 12));

    expect(sides.size).toBe(12);
    expect(notArrived(starts.flatMap((start) => doors.map((door) => walk(start, door, speed, 1 / rate))))).toEqual([]);
  }, RANDOM_POINTS_TIMEOUT_MS);
});
