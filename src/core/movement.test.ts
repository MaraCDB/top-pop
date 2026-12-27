import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { tinyCatalog } from '../test/tiny-catalog';
import { woodPiece } from '../test/wood-piece';
import { distanceBetween, smoothOutline } from './geometry';
import { buildCityArea, buildRoomArea, createWalker, stepWalker, type CityArea, type RoomArea, type Walker } from './movement';
import type { Block, Point, SceneNode } from './sheets';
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

function twoPieceCatalog() {
  return { ...tinyCatalog(), pieces: { town: loadCatalog().pieces.town, wood: woodPiece() }, places: {} };
}

function roomWith(blocks: (Point & Block)[], variant?: string): RoomArea {
  const { home } = tinyCatalog().places;
  const nodes = blocks.map(({ x, z, ...block }, index): SceneNode => ({ id: `block-${index}`, shape: 'bush', x, z, block, variant }));
  return buildRoomArea({ ...home, interior: { entry: { x: 0, z: 8 }, nodes } });
}

function steer(from: Point, direction: Point, area: CityArea | RoomArea, seconds: number, speed = 7): Point[] {
  const path = [from];
  let walker = createWalker(from);
  for (let time = 0; time < seconds; time += FRAME) {
    walker = stepWalker(walker, { direction, speed }, area, FRAME).walker;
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
    const [bench] = catalog.pieces.town.nodes;
    bench.block = { radius: 1 };
    expect(buildCityArea(catalog, [], { 'bench-1': 'hidden' }).obstacles).toEqual([]);

    bench.variant = 'hidden';
    expect(buildCityArea(catalog, [], {}).obstacles).toEqual([]);
    expect(buildCityArea(catalog, [], { 'bench-1': 'painted' }).obstacles).toHaveLength(1);
  });
});

describe('buildRoomArea', () => {
  it('keeps the round blocks that are visible', () => {
    expect(roomWith([{ x: 1, z: 2, radius: 1 }]).obstacles).toEqual([{ x: 1, z: 2, radius: 1 }]);
    expect(roomWith([{ x: 1, z: 2, radius: 1 }], 'hidden').obstacles).toEqual([]);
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

  it.each([-2.5, 0, 2.5])('can be crossed in both directions at z %d', (z) => {
    expect(steer({ x: 44, z }, EAST, open, 2).at(-1)!.x).toBeGreaterThan(56);
    expect(steer({ x: 57, z }, WEST, open, 2).at(-1)!.x).toBeLessThan(45);
  });

  it('is crossed by the trips along the streets', () => {
    const graph = buildStreetGraph(Object.values(catalog.pieces));
    const [town, wood] = [
      { x: 30, z: -1 },
      { x: 78, z: 0 },
    ];

    expect(simulateTrip(town, findRoute(graph, town, wood), open, 13, FRAME).ended).toBe('arrived');
    expect(simulateTrip(wood, findRoute(graph, wood, town), open, 13, FRAME).ended).toBe('arrived');
  });

  it('keeps the player on the carpet while the second piece is closed', () => {
    const closed = buildCityArea(catalog, [], {});

    for (const z of [-2.5, 0, 2.5]) expect(steer({ x: 44, z }, EAST, closed, 2).at(-1)!.x).toBeLessThan(50 * 0.97);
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
