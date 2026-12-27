import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { tinyCatalog } from '../test/tiny-catalog';
import { isInside, toWorld } from './geometry';
import { buildCityArea, buildRoomArea, createWalker, openPieces, SPEEDS, stepWalker } from './movement';
import type { Point, SceneNode } from './sheets';
import { frontOf } from './spots';
import { buildStreetGraph, findRoute } from './streets';
import { simulateTrip, type Trip } from './trips';

const catalog = loadCatalog();
const RANDOM_POINTS = 300;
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

const friendHouseFronts = catalog.pieces.town.nodes.flatMap(({ shape, x, z, block }) =>
  shape === 'friend-house' && block ? [toWorld(catalog.pieces.town.anchor, frontOf({ x, z, block }))] : [],
);

const furniture = [
  [0.4, 2.2, 2.4],
  [-5.4, 2.4, 1.4],
  [5.4, 3, 1],
  [-5.6, 8.3, 0.8],
].map(([x, z, radius], index): SceneNode => ({ id: `furniture-${index}`, shape: 'bush', x, z, block: { radius } }));
const roomArea = buildRoomArea({ ...tinyCatalog().places.home, interior: { entry: { x: 0, z: 8 }, nodes: furniture } });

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
  });
});

const cityCases = cases.filter(({ name }) => name === 'the city');

describe.each(cityCases)('trips to the friends, at $rate frames per second, $mode', ({ doors, walk, rate, speed }) => {
  it('arrive in front of every friend house from every door', () => {
    const trips = doors.flatMap((from) => friendHouseFronts.map((to) => walk(from, to, speed, 1 / rate)));

    expect(trips).toHaveLength(56);
    expect(notArrived(trips)).toEqual([]);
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
  });
});
