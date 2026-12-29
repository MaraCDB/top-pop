import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { tinyCatalog } from '../test/tiny-catalog';
import { woodPiece } from '../test/wood-piece';
import { distanceBetween, isInside, smoothOutline, toLocal, toWorld } from './geometry';
import {
  buildCityArea,
  buildRoomArea,
  createWalker,
  findFreePoint,
  isEveryPieceOpen,
  isWayClear,
  NEXT_ROLL,
  SPEEDS,
  staysOnCarpet,
  stepWalker,
  type CityArea,
  type RoomArea,
  type Walker,
} from './movement';
import type { Block, Point, RoomSize, SceneNode } from './sheets';
import { frontOfRoll } from './spots';
import { buildStreetGraph, findRoute } from './streets';
import { simulateTrip } from './trips';

const FRAME = 1 / 60;
const EAST = { x: 1, z: 0 };
const WEST = { x: -1, z: 0 };
const NORTH = { x: 0, z: -1 };

function townArea(obstacles: CityArea['obstacles'] = []): CityArea {
  const { town } = loadCatalog().pieces;
  return { kind: 'city', pieces: [{ anchor: town.anchor, outline: smoothOutline(town.outline) }], obstacles };
}

function twoPieceCatalog(wood = woodPiece()) {
  const { town, beach } = loadCatalog().pieces;
  return { ...tinyCatalog(), pieces: { town: { ...town, nodes: [] }, wood, beach }, places: {} };
}

function roomWith(blocks: (Point & Block)[], variant?: string, size?: RoomSize): RoomArea {
  const { home } = tinyCatalog().places;
  const nodes = blocks.map(({ x, z, ...block }, index): SceneNode => ({ id: `block-${index}`, shape: 'bush', x, z, block, variant }));
  return buildRoomArea({ ...home, interior: { entry: { x: 0, z: 8 }, nodes, size } });
}

function steer(from: Point, direction: Point, area: CityArea | RoomArea, seconds: number, speed = 7, frame = FRAME): Point[] {
  const path = [from];
  let walker = createWalker(from);
  for (let time = 0; time < seconds; time += frame) {
    walker = stepWalker(walker, { direction, speed }, area, frame).walker;
    path.push(walker.at);
  }
  return path;
}

const travelling = (at: Point, route: Point[]): Walker => ({ ...createWalker(at), route });
const still = { direction: null, speed: 10 };

describe('buildCityArea', () => {
  const block = { halfWidth: 3, halfDepth: 1 };

  it('takes the blocks of the nodes and of the places of the open pieces', () => {
    const catalog = tinyCatalog();
    catalog.pieces.town.nodes[0].block = { radius: 1 };
    catalog.places.home.block = block;
    catalog.pieces.wood = woodPiece({ x: 20, z: 0, angle: 90 });
    catalog.pieces.wood.nodes = [{ id: 'log', shape: 'fence', x: 10, z: 2, block }];
    catalog.pieces.beach = woodPiece({ x: -20, z: 0, angle: 180 });

    expect(buildCityArea(catalog, [], {}).obstacles).toEqual([
      { x: 0, z: -6, radius: 1 },
      { x: -10, z: -6, ...block },
    ]);
    const open = buildCityArea(catalog, ['wood'], {});
    expect(open.pieces).toHaveLength(2);
    expect(open.obstacles[2]).toEqual({ x: 22, z: -10, halfWidth: 1, halfDepth: 3 });
  });

  it('leaves out what is hidden now', () => {
    const catalog = tinyCatalog();
    catalog.pieces.wood = woodPiece();
    const [bench] = catalog.pieces.town.nodes;
    bench.block = { radius: 1 };
    expect(buildCityArea(catalog, [], { 'bench-1': 'hidden' }).obstacles).toEqual([]);

    bench.variant = 'hidden';
    expect(buildCityArea(catalog, [], {}).obstacles).toEqual([]);
    expect(buildCityArea(catalog, [], { 'bench-1': 'painted' }).obstacles).toHaveLength(1);
  });
});

describe('the water of the beach', () => {
  const catalog = loadCatalog();
  const { anchor, water = [] } = catalog.pieces.beach;
  const area = buildCityArea(catalog, ['beach'], {});
  const pools = water.map((pool) => ({ ...pool, ...toWorld(anchor, pool) }));
  const joint = toWorld(anchor, { x: 0, z: 0 });
  const endOfStrip = toWorld(anchor, { x: 32, z: 0 });
  const isInWater = ({ x, z }: Point) => pools.some((pool) => Math.abs(x - pool.x) < pool.halfWidth && Math.abs(z - pool.z) < pool.halfDepth);
  const paces = Object.values(SPEEDS.city).flatMap((speed) => [60, 30, 20].map((rate) => ({ speed, rate })));

  it('is an obstacle only when the beach is open', () => {
    expect(pools).toHaveLength(3);
    expect(area.obstacles).toEqual(expect.arrayContaining(pools));
    expect(buildCityArea(catalog, [], {}).obstacles.filter(({ x, z }) => pools.some((pool) => pool.x === x && pool.z === z))).toEqual([]);
  });

  it.each(paces)('lets the player walk from the joint to the end of the pier, at speed $speed and $rate frames per second', ({ speed, rate }) => {
    const path = steer(joint, WEST, area, 6, speed, 1 / rate);

    expect(distanceBetween(path.at(-1)!, endOfStrip)).toBeLessThan(0.7);
    expect(path.filter(isInWater)).toEqual([]);
  });

  it.each(paces)('never lets the player in, at speed $speed and $rate frames per second', ({ speed, rate }) => {
    const onSand = [-13, -8, -3, -1.6, 0, 1.6, 3, 8, 13].map((z) => ({ x: 20, z }));
    const onStrip = [24, 27, 30, 32].map((x) => ({ x, z: 0 }));
    const directions = Array.from({ length: 16 }, (_, turn) => ({ x: Math.cos((turn * Math.PI) / 8), z: Math.sin((turn * Math.PI) / 8) }));
    const paths = [...onSand, ...onStrip].flatMap((from) => directions.map((direction) => steer(toWorld(anchor, from), direction, area, 2, speed, 1 / rate)));

    expect(paths.flat().filter(isInWater)).toEqual([]);
  });

  it.each(paces)('has a way from the town to the end of the pier, at speed $speed and $rate frames per second', ({ speed, rate }) => {
    const { door } = catalog.places.home;
    const route = findRoute(buildStreetGraph(Object.values(catalog.pieces)), door, endOfStrip, area);
    const trip = simulateTrip(door, route, area, speed, 1 / rate);

    expect(trip.ended).toBe('arrived');
    expect(distanceBetween(trip.at, endOfStrip)).toBeLessThan(0.5);
  });
});

describe('the next roll', () => {
  const catalog = loadCatalog();
  const everyPiece = Object.keys(catalog.pieces);
  const area = buildCityArea(catalog, everyPiece, {});
  const isInRoll = ({ x, z }: Point) => x > -14 && x < 18 && z < -31.96;
  const directions = Array.from({ length: 16 }, (_, turn) => ({ x: Math.cos((turn * Math.PI) / 8), z: Math.sin((turn * Math.PI) / 8) }));
  const starts = Array.from({ length: 10 }, (_, index) => ({ x: index * 4 - 16, z: -25 }));
  const paces = Object.values(SPEEDS.city).flatMap((speed) => [60, 30, 20].map((rate) => ({ speed, rate })));

  it('waits only when every piece is open', () => {
    expect(isEveryPieceOpen(catalog, [])).toBe(false);
    expect(isEveryPieceOpen(catalog, ['wood'])).toBe(false);
    expect(isEveryPieceOpen(catalog, ['wood', 'beach'])).toBe(true);
    expect(buildCityArea(catalog, ['wood'], {}).obstacles.some(isInRoll)).toBe(false);
    expect(area.obstacles.some(isInRoll)).toBe(true);
  });

  it.each(paces)('never lets the player in, at speed $speed and $rate frames per second', ({ speed, rate }) => {
    const paths = starts.flatMap((from) => directions.map((direction) => steer(from, direction, area, 3, speed, 1 / rate)));

    expect(paths.flat().filter(isInRoll)).toEqual([]);
  });

  it.each(paces)('is reached from the home, at speed $speed and $rate frames per second', ({ speed, rate }) => {
    const { door } = catalog.places.home;
    const front = frontOfRoll(NEXT_ROLL, catalog);
    const trip = simulateTrip(door, findRoute(buildStreetGraph(Object.values(catalog.pieces)), door, front, area), area, speed, 1 / rate);

    expect(front.area).toBe('town');
    expect(trip.ended).toBe('arrived');
    expect(distanceBetween(trip.at, front)).toBeLessThan(0.5);
  });
});

describe('the balcony of the home', () => {
  const { home: realHome } = loadCatalog().places;
  const balcony = buildRoomArea(realHome, {}, true);

  it('has its own obstacles', () => {
    expect(balcony.obstacles).toEqual([{ x: 6.2, z: -2.6, radius: 1.4 }]);
    expect(buildRoomArea(realHome).obstacles).toHaveLength(4);
  });

  it('stops the player at the railing and at the walls', () => {
    const push = (direction: { x: number; z: number }) => {
      let walker = createWalker({ x: 0, z: -1.2 });
      for (let frame = 0; frame < 300; frame++) walker = stepWalker(walker, { direction, speed: 6 }, balcony, 1 / 60).walker;
      return walker.at;
    };

    expect(push({ x: 0, z: 1 }).z).toBeCloseTo(-0.8);
    expect(push({ x: 0, z: -1 }).z).toBeCloseTo(-2.6);
    expect(push({ x: -1, z: 0 }).x).toBeCloseTo(-6.6);
  });
});

describe('the stairs of the home', () => {
  const { home: realHome } = loadCatalog().places;
  const room = buildRoomArea(realHome);
  const LEFT_SIDE = 5.35;
  const FOOT = 4.3;
  const speeds = Object.values(SPEEDS.room).flatMap((speed) => [60, 30, 20].map((rate) => ({ speed, rate })));

  it.each(speeds)('are never walked through from the side, at speed $speed and $rate frames per second', ({ speed, rate }) => {
    const pushes = [EAST, { x: 1, z: -1 }, { x: 1, z: 1 }];
    const paths = [0.6, 1, 1.6, 2.4, 3.2].flatMap((z) => pushes.map((direction) => steer({ x: 2, z }, direction, room, 3, speed, 1 / rate)));

    expect(paths.flat().filter(({ x, z }) => x > LEFT_SIDE && z < FOOT - 0.3)).toEqual([]);
  });

  it.each(speeds)('hold the player still in the corner in front of them, at speed $speed and $rate frames per second', ({ speed, rate }) => {
    const xs = steer({ x: 6.8, z: 9 }, NORTH, room, 3, speed, 1 / rate).map(({ x }) => x);

    expect(Math.max(...xs)).toBe(6.8);
  });
});

describe('buildRoomArea', () => {
  it('keeps the round blocks that are visible', () => {
    expect(roomWith([{ x: 1, z: 2, radius: 1 }]).obstacles).toEqual([{ x: 1, z: 2, radius: 1 }]);
    expect(roomWith([{ x: 1, z: 2, radius: 1 }], 'hidden').obstacles).toEqual([]);
  });

  it('prefers the current variant to the one of the sheet', () => {
    const bush = (id: string, variant?: string): SceneNode => ({ id, shape: 'bush', x: 1, z: 2, block: { radius: 1 }, variant });
    const nodes = [bush('removed'), bush('returned', 'hidden')];
    const place = { ...tinyCatalog().places.home, interior: { entry: { x: 0, z: 8 }, nodes } };

    expect(buildRoomArea(place, { removed: 'hidden' }).obstacles).toHaveLength(0);
    expect(buildRoomArea(place, { returned: 'painted' }).obstacles).toHaveLength(2);
  });
});

describe('SPEEDS', () => {
  it.each([
    ['city', 'riding', 13],
    ['city', 'walking', 7],
    ['room', 'riding', 8.5],
    ['room', 'walking', 4.5],
  ] as const)('in the %s, %s, takes the player %d units away in a second', (area, mode, distance) => {
    const start = { x: -4.5, z: 5 };
    const path = steer(start, EAST, area === 'city' ? townArea() : roomWith([]), 0.99, SPEEDS[area][mode]);

    expect(distanceBetween(start, path[60])).toBeCloseTo(distance);
  });
});

describe('findFreePoint', () => {
  const area = buildCityArea(loadCatalog(), [], {});

  it('keeps a point that nothing covers, also against an obstacle', () => {
    const { x, z } = loadCatalog().places.home.door;
    const free = { x, z };
    expect(findFreePoint(area, free)).toBe(free);
    const alone: CityArea = { ...area, obstacles: [{ x: x + 1.7, z, radius: 1 }] };
    expect(findFreePoint(alone, free)).toBe(free);
  });

  it.each([60, 30, 20])('frees a player covered next to the edge of the carpet, at %i frames per second', (rate) => {
    const covered = { x: -34.2, z: -32.2 };
    const free = findFreePoint(area, covered);
    expect(distanceBetween(free, covered)).toBeLessThan(5);
    expect(staysOnCarpet(area, free, free)).toBe(true);

    const reached = [0, 1, 2, 3, 4, 5, 6, 7].map((turn) => {
      const direction = { x: Math.cos((turn * Math.PI) / 4), z: Math.sin((turn * Math.PI) / 4) };
      let walker = createWalker(free);
      for (let frame = 0; frame < rate; frame++) walker = stepWalker(walker, { direction, speed: SPEEDS.city.riding }, area, 1 / rate).walker;
      return distanceBetween(walker.at, free);
    });
    expect(reached.filter((distance) => distance > 2).length).toBeGreaterThanOrEqual(3);
  });

  it('keeps a point of a room against an obstacle, and frees the one that an obstacle covers or that is behind a wall', () => {
    const block = { x: 0, z: 5, radius: 2 };
    const room = roomWith([block]);
    const against = { x: 0, z: 7 };
    expect(findFreePoint(room, against)).toBe(against);

    const freed = findFreePoint(room, { x: 0, z: 5.5 });
    expect(distanceBetween(freed, block)).toBeGreaterThanOrEqual(1.95);
    expect(distanceBetween(freed, block)).toBeLessThan(3);
    expect(findFreePoint(room, { x: 9, z: 5 }).x).toBeLessThanOrEqual(6.8);
  });
});

describe('isWayClear', () => {
  const wall = townArea([{ x: 0, z: 0, halfWidth: 3, halfDepth: 1 }]);

  it('finds the rectangles between two points', () => {
    expect(isWayClear(wall, { x: 0, z: -5 }, { x: 1, z: 5 })).toBe(false);
    expect(isWayClear(wall, { x: 0, z: -5 }, { x: 1, z: -2 })).toBe(true);
    expect(isWayClear(wall, { x: 6, z: -4 }, { x: 6, z: 4 })).toBe(true);
    expect(isWayClear(wall, { x: 0, z: -4 }, { x: 7, z: 2 })).toBe(false);
    expect(isWayClear(wall, { x: 2, z: -4 }, { x: 9, z: 2 })).toBe(true);
  });

  it('leaves room for the player, also when it touches the wall', () => {
    expect(isWayClear(wall, { x: 3.6, z: -5 }, { x: 3.6, z: 5 })).toBe(false);
    expect(isWayClear(wall, { x: 3.7, z: -5 }, { x: 3.7, z: 5 })).toBe(true);
    expect(isWayClear(wall, { x: 0, z: 1.7 }, { x: 0, z: 8 })).toBe(true);
    expect(isWayClear(wall, { x: 0, z: 1.7 }, { x: 0, z: -8 })).toBe(false);
  });

  it('is false where the straight line leaves the carpet', () => {
    const [north, south] = [
      { x: 48.2, z: -9 },
      { x: 48.2, z: 9 },
    ];

    expect(isWayClear(townArea(), { x: 40, z: -12 }, { x: 40, z: 12 })).toBe(true);
    expect(isWayClear(townArea(), { x: 0, z: 0 }, { x: 60, z: 0 })).toBe(false);
    expect(staysOnCarpet(townArea(), north, north)).toBe(true);
    expect(staysOnCarpet(townArea(), south, south)).toBe(true);
    expect(isWayClear(townArea(), north, south)).toBe(false);
  });

  it('sees a gap in the carpet narrower than a step', () => {
    const outline: [number, number][] = [
      [-20, -12],
      [-0.1, -12],
      [-0.1, 0],
      [0.1, 0],
      [0.1, -12],
      [20, -12],
      [20, 12],
      [-20, 12],
    ];
    const area: CityArea = { kind: 'city', pieces: [{ anchor: { x: 0, z: 0, angle: 0 }, outline }], obstacles: [] };

    expect([5, 5.13, 5.27, 5.4].map((x) => staysOnCarpet(area, { x: -x, z: -6 }, { x: 6, z: -6 }))).toEqual([false, false, false, false]);
    expect(staysOnCarpet(area, { x: -5, z: 6 }, { x: 6, z: 6 })).toBe(true);
  });
});

describe('stepWalker with a direction', () => {
  it('moves at full speed whatever the length of the direction, at most 0.05 s for each frame', () => {
    const step = (direction: Point, dt: number) => stepWalker(createWalker({ x: 0, z: 0 }), { direction, speed: 10 }, townArea(), dt);

    expect(step({ x: 3, z: 4 }, 0.02).walker.at.x).toBeCloseTo(0.12);
    expect(step({ x: 3, z: 4 }, 0.02).walker.at.z).toBeCloseTo(0.16);
    expect(step(EAST, 2).moved).toBeCloseTo(0.5);
    expect(step({ x: 0, z: 0 }, 0.02).moved).toBe(0);
  });

  it('cancels the trip', () => {
    const { walker, ended } = stepWalker(travelling({ x: 0, z: 0 }, [{ x: 9, z: 0 }]), { direction: NORTH, speed: 7 }, townArea(), FRAME);

    expect(walker.route).toEqual([]);
    expect(ended).toBeNull();
  });

  it('is pushed out of a rectangle along the shorter gap', () => {
    const area = townArea([{ x: 5, z: 0, halfWidth: 2, halfDepth: 3 }]);

    expect(steer({ x: 0, z: 1 }, EAST, area, 1).at(-1)).toEqual({ x: expect.closeTo(2.3), z: 1 });
    expect(steer({ x: 5, z: 6 }, NORTH, area, 1).at(-1)).toEqual({ x: 5, z: expect.closeTo(3.7) });
  });

  it('slides around a circle on the side of the movement', () => {
    const circle = { x: 5, z: 0, radius: 1 };
    const area = townArea([circle]);

    for (const side of [-1, 1]) {
      const path = steer({ x: 0, z: 0.3 * side }, EAST, area, 2);
      expect(path.at(-1)!.x).toBeGreaterThan(7);
      expect(path.every(({ z }) => z * side > 0)).toBe(true);
      expect(Math.min(...path.map((point) => distanceBetween(point, circle)))).toBeGreaterThan(1.69);
    }
  });

  it('adds the slide of the mockup to the push of a circle', () => {
    const at = stepWalker(createWalker({ x: 3.3, z: 0.4 }), { direction: EAST, speed: 10 }, townArea([{ x: 5, z: 0, radius: 1 }]), 0.05).walker.at;
    const [dx, dz] = [-1.2, 0.4];
    const distance = Math.hypot(dx, dz);
    const slide = (-0.5 * 0.7) / distance;

    expect(at.x).toBeCloseTo(5 + (dx / distance) * 1.7 - dz * slide);
    expect(at.z).toBeCloseTo((dz / distance) * 1.7 + dx * slide);
  });

  it('stays on the carpet and slides along its edge', () => {
    const area = townArea();
    const east = steer({ x: 40, z: 5 }, EAST, area, 3).at(-1)!;
    const slanted = steer({ x: 47, z: 1 }, { x: 1, z: 1 }, area, 0.8).at(-1)!;

    expect(east.x).toBeGreaterThan(47);
    expect(east.x).toBeLessThan(50 * 0.97);
    expect(slanted.z).toBeGreaterThan(3);
  });
});

describe('the seam between two pieces', () => {
  const catalog = twoPieceCatalog();
  const open = buildCityArea(catalog, ['wood'], {});

  const closed = buildCityArea(catalog, [], {});
  const [townPiece] = closed.pieces;
  const wholeSide = Array.from({ length: 27 }, (_, index) => index - 13);
  const rhythms = [60, 30, 20].flatMap((rate) => Object.values(SPEEDS.city).map((speed) => ({ rate, speed })));

  it.each(rhythms)('can be crossed along the whole side at $rate frames per second and speed $speed', ({ rate, speed }) => {
    const west = buildCityArea(twoPieceCatalog(woodPiece({ x: -50, z: 0, angle: 180 })), ['wood'], {});
    const lastX = (x: number, z: number, direction: Point, area: CityArea) => steer({ x, z }, direction, area, 14 / speed, speed, 1 / rate).at(-1)!.x;

    for (const z of wholeSide) {
      expect(lastX(44, z, EAST, open)).toBeGreaterThan(56);
      expect(lastX(56, z, WEST, open)).toBeLessThan(44);
      expect(lastX(-44, z, WEST, west)).toBeLessThan(-56);
      expect(lastX(-56, z, EAST, west)).toBeGreaterThan(-44);
    }
  });

  it('needs two pieces: a notch in the edge of one piece stays closed', () => {
    const outline: [number, number][] = [
      [-20, -12],
      [0, -8],
      [20, -12],
      [20, 12],
      [-20, 12],
    ];
    const area: CityArea = { kind: 'city', pieces: [{ anchor: { x: 0, z: 0, angle: 0 }, outline }], obstacles: [] };

    expect(steer({ x: 0, z: 0 }, NORTH, area, 2).at(-1)!.z).toBeGreaterThan(-8 * 0.96);
  });

  it('reaches 2.5 units from the line of the anchor', () => {
    const crossesWithAnchorAt = (x: number) => {
      const wood = woodPiece({ x, z: 0, angle: 0 });
      wood.outline = wood.outline.map(([pointX, z]) => [pointX < 0 ? -1.2 : pointX, z]);
      return steer({ x: 44, z: 0 }, EAST, buildCityArea(twoPieceCatalog(wood), ['wood'], {}), 2).at(-1)!.x > 56;
    };

    expect(crossesWithAnchorAt(50.4)).toBe(true);
    expect(crossesWithAnchorAt(50.7)).toBe(false);
  });

  it('opens nothing beyond the side where the pieces join', () => {
    const directions = Array.from({ length: 16 }, (_, index) => ({ x: Math.cos((index * Math.PI) / 8), z: Math.sin((index * Math.PI) / 8) }));
    const isDrawn = (point: Point) => open.pieces.some(({ anchor, outline }) => isInside(outline, toLocal(anchor, point)));

    for (const direction of directions) {
      for (const z of [-14.5, -13, 13, 14.5]) expect(steer({ x: 48, z }, direction, open, 1).every(isDrawn)).toBe(true);
      for (const from of [{ x: 0, z: -28 }, { x: 0, z: 27 }, { x: -44, z: 0 }]) {
        expect(steer(from, direction, open, 2)).toEqual(steer(from, direction, closed, 2));
      }
    }
  });

  it('is a clear way only while both pieces are open', () => {
    expect(isWayClear(open, { x: 44, z: 5 }, { x: 56, z: 5 })).toBe(true);
    expect(isWayClear(closed, { x: 44, z: 5 }, { x: 56, z: 5 })).toBe(false);
  });

  it('is crossed by the trips along the streets', () => {
    const graph = buildStreetGraph(Object.values(catalog.pieces));
    const [town, wood] = [
      { x: 30, z: -1 },
      { x: 78, z: 0 },
    ];

    expect(simulateTrip(town, findRoute(graph, town, wood, open), open, 13, FRAME).ended).toBe('arrived');
    expect(simulateTrip(wood, findRoute(graph, wood, town, open), open, 13, FRAME).ended).toBe('arrived');
  });

  it.each(rhythms)('keeps the player in the town while the wood is closed, at $rate frames per second and speed $speed', ({ rate, speed }) => {
    for (const z of wholeSide) {
      const path = steer({ x: 44, z }, EAST, closed, 14 / speed, speed, 1 / rate);
      expect(path.every((point) => isInside(townPiece.outline, point, 0.96))).toBe(true);
    }
  });
});

describe('stepWalker in a room', () => {
  it('stays between the walls', () => {
    const area = roomWith([]);
    const farthest = (direction: Point) => steer({ x: 0, z: 5 }, direction, area, 3).at(-1)!;

    expect(farthest(EAST).x).toBe(6.8);
    expect(farthest(WEST).x).toBe(-6.8);
    expect(farthest(NORTH).z).toBe(0.6);
    expect(farthest({ x: 0, z: 1 }).z).toBe(9.8);
  });

  it('stays between the walls of the size in the sheet', () => {
    const area = roomWith([], undefined, { width: 24, depth: 16 });
    const farthest = (direction: Point) => steer({ x: 0, z: 8 }, direction, area, 3).at(-1)!;

    expect(farthest(EAST).x).toBeCloseTo(10.8);
    expect(farthest(WEST).x).toBeCloseTo(-10.8);
    expect(farthest(NORTH).z).toBe(0.6);
    expect(farthest({ x: 0, z: 1 }).z).toBeCloseTo(14.8);
  });

  it('uses the radius of the block as it is', () => {
    const block = { x: 0, z: 5, radius: 2 };
    const path = steer({ x: 0.2, z: 9 }, NORTH, roomWith([block]), 2);

    expect(Math.min(...path.map((point) => distanceBetween(point, block)))).toBeCloseTo(2, 1);
    expect(path.at(-1)!.z).toBeLessThan(3);
  });

  it('leaves the dead end between a block and the back wall', () => {
    const xAfterStep = (distanceFromWall: number) => {
      const area = roomWith([{ x: 0, z: 2 + distanceFromWall, radius: 2 }]);
      return stepWalker(createWalker({ x: 0.5, z: 0.6 + distanceFromWall }), { direction: WEST, speed: 5 }, area, FRAME).walker.at.x;
    };

    expect(xAfterStep(0)).toBeGreaterThan(xAfterStep(1) + 0.05);
  });
});

describe('stepWalker on a trip', () => {
  const area = townArea();

  it('stands still without a route', () => {
    const walker = createWalker({ x: 0, z: 0 });

    expect(stepWalker(walker, still, area, FRAME)).toEqual({ walker, moved: 0, ended: null });
  });

  it('skips a middle point within 1.5 and stops exactly on the target', () => {
    const target = { x: 6, z: 0 };
    const first = stepWalker(travelling({ x: 0, z: 0 }, [{ x: 1.4, z: 0 }, target]), still, area, FRAME);
    const far = stepWalker(travelling({ x: 0, z: 0 }, [{ x: 1.6, z: 0 }, target]), still, area, FRAME);

    expect(first.walker.route).toEqual([target]);
    expect(far.walker.route).toHaveLength(2);
    const trip = simulateTrip({ x: 0, z: 0 }, [target], area, 10, FRAME);
    expect(trip.ended).toBe('arrived');
    expect(distanceBetween(trip.at, target)).toBeLessThan(0.16);
  });

  it('arrives when it is blocked within 3 of the target and stalls farther away', () => {
    const wall = townArea([{ x: 5, z: 0, halfWidth: 1, halfDepth: 6 }]);

    expect(simulateTrip({ x: 0, z: 0 }, [{ x: 6, z: 0 }], wall, 10, FRAME).ended).toBe('arrived');
    expect(simulateTrip({ x: 0, z: 0 }, [{ x: 6.4, z: 0 }], wall, 10, FRAME).ended).toBe('stalled');
  });

  it('stalls at once when a step moves it less than 10% of the way', () => {
    const wall = townArea([{ x: 5, z: 0, halfWidth: 1, halfDepth: 6 }]);
    const blocked = stepWalker(travelling({ x: 3.3, z: 0 }, [{ x: 20, z: 0 }]), still, wall, FRAME);

    expect(blocked.moved).toBeLessThan(0.001);
    expect(blocked.ended).toBe('stalled');
  });

  it('stalls when 0.3 s bring it less than 15% of the way', () => {
    const goal = { x: 10, z: 0 };
    const endedAfter = (seconds: number, from: Point) =>
      stepWalker({ at: { x: 0, z: 0 }, route: [goal], stall: { goal, from, seconds, nearest: 10, sinceNearest: 0 } }, still, area, FRAME).ended;

    expect(endedAfter(0.29, { x: 0.1, z: 0 })).toBe('stalled');
    expect(endedAfter(0.29, { x: -0.5, z: 0 })).toBeNull();
    expect(endedAfter(0.2, { x: 0.1, z: 0 })).toBeNull();
  });

  it('stalls after 1 s without coming 0.05 nearer', () => {
    const goal = { x: 10, z: 0 };
    const endedWith = (nearest: number, sinceNearest: number) =>
      stepWalker({ at: { x: 0, z: 0 }, route: [goal], stall: { goal, from: { x: 0, z: 0 }, seconds: 0, nearest, sinceNearest } }, still, area, FRAME)
        .ended;

    expect(endedWith(9.86, 0.99)).toBe('stalled');
    expect(endedWith(9.86, 0.9)).toBeNull();
    expect(endedWith(9.9, 0.99)).toBeNull();
  });

  it('forgets the old target when the route changes', () => {
    let walker = travelling({ x: 0, z: 0 }, [{ x: 4, z: 0 }]);
    for (let frame = 0; frame < 15; frame++) walker = stepWalker(walker, still, area, FRAME).walker;
    const trip = { ...walker, route: [{ x: -20, z: 0 }] };
    const { stall } = stepWalker(trip, still, area, FRAME).walker;

    expect(stall.nearest).toBeGreaterThan(20);
    expect(stall.sinceNearest).toBeLessThan(0.02);
  });
});
