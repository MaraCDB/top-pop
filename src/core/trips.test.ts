import { describe, expect, it } from 'vitest';
import { cityCatalog } from '../test/city-catalog';
import { tinyCatalog } from '../test/tiny-catalog';
import { toWorld } from './geometry';
import { buildCityArea, buildRoomArea, openPieces, SPEEDS } from './movement';
import type { Point, SceneNode } from './sheets';
import { buildStreetGraph, findRoute } from './streets';
import { simulateTrip, type Trip } from './trips';

const catalog = cityCatalog();
const RANDOM_POINTS = 300;

let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const randomPoints = (minX: number, maxX: number, minZ: number, maxZ: number) =>
  Array.from({ length: RANDOM_POINTS }, () => ({ x: minX + random() * (maxX - minX), z: minZ + random() * (maxZ - minZ) }));

const cityArea = buildCityArea(catalog, [], {});
const graph = buildStreetGraph(openPieces(catalog, []));
const cityDoors = Object.values(catalog.places)
  .filter(({ at }) => at.area === 'town')
  .map(({ door }) => toWorld(catalog.pieces.town.anchor, door));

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
    points: randomPoints(-52, 52, -36, 36),
    speeds: SPEEDS.city,
    walk: (from: Point, to: Point, speed: number, dt: number) => simulateTrip(from, findRoute(graph, from, to, cityArea.obstacles), cityArea, speed, dt),
  },
  {
    name: 'a room',
    doors: [
      { x: 0, z: 8 },
      { x: -5.4, z: 4.6 },
      { x: 5.2, z: 4.9 },
    ],
    points: randomPoints(-6.8, 6.8, 0.6, 9.8),
    speeds: SPEEDS.room,
    walk: (from: Point, to: Point, speed: number, dt: number) => simulateTrip(from, [to], roomArea, speed, dt),
  },
];

const cases = areas.flatMap((area) =>
  [60, 30, 20].flatMap((rate) => Object.entries(area.speeds).map(([mode, speed]) => ({ ...area, rate, mode, speed }))),
);

describe.each(cases)('trips in $name at $rate frames per second, $mode', ({ doors, points, walk, rate, speed }) => {
  const notArrived = (trips: Trip[]) => trips.filter(({ ended }) => ended !== 'arrived');

  it('go from every door to every door', () => {
    const trips = doors.flatMap((from) => doors.filter((to) => to !== from).map((to) => walk(from, to, speed, 1 / rate)));

    expect(trips).toHaveLength(doors.length * (doors.length - 1));
    expect(notArrived(trips)).toEqual([]);
  });

  it('always end towards random points, and always arrive from there to a door', () => {
    const outward = points.map((point, index) => walk(doors[index % doors.length], point, speed, 1 / rate));
    const back = outward.map(({ at }, index) => walk(at, doors[(index + 1) % doors.length], speed, 1 / rate));

    expect(outward).toHaveLength(RANDOM_POINTS);
    expect(outward.filter(({ ended }) => ended === null)).toEqual([]);
    expect(notArrived(back)).toEqual([]);
  });
});
