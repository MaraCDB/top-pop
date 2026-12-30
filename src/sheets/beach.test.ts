import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween, isInside, smoothOutline, toLocal, toWorld } from '../core/geometry';
import { listChangeableNodes } from '../core/look';
import { buildCityArea, createWalker, SPEEDS, stepWalker } from '../core/movement';
import type { Point, SceneNode } from '../core/sheets';
import { listVisitables, nearestVisitable, toGround, visitNode, visitPlace, visitUsableNode } from '../core/spots';
import { newGame } from '../core/state';
import { buildStreetGraph, findRoute } from '../core/streets';
import { placement, placeParts } from '../scene/kit';
import { shapes } from '../scene/shapes';
import { gapToPoints, isWedge, pairsOf, solidPlacesIn, solidsOf, WALKABLE_SCALE, type Solid } from '../test/solids';

const catalog = loadCatalog();
const { beach } = catalog.pieces;
const { boat } = catalog.places;
const { nodes, water = [] } = beach;
const area = buildCityArea(catalog, ['beach'], {});
const graph = buildStreetGraph(Object.values(catalog.pieces));

const WALKER_HEIGHT = 1.8;
const JOINT = toWorld(beach.anchor, { x: 0, z: 0 });
const RESERVED_ZONES = {
  'the way to the end of the pier': { minX: -0.6, maxX: 33, minZ: -2.5, maxZ: 2.5, owners: ['pier', 'fishing-rod'] },
  'the place of the fishing shop': { minX: 15.5, maxX: 21, minZ: -13, maxZ: -5, owners: ['fishing-shop'] },
  'the place of the finale': { minX: 3, maxX: 15.5, minZ: 3.5, maxZ: 13.5, owners: ['screen', 'projector', 'cinema-chairs'] },
};
const nodeOf = (wanted: string) => nodes.find(({ id }) => id === wanted)!;
const rod = visitNode('beach', nodeOf('fishing-rod'), beach.anchor)!;
const shop = visitNode('beach', nodeOf('fishing-shop'), beach.anchor)!;
const frontOf = (id: string): Point => visitUsableNode('beach', false, true, nodeOf(id), beach.anchor).front;
const boatDoor = toLocal(beach.anchor, toGround(visitPlace(boat).front, catalog).point);
const finaleStops = { 'the screen': frontOf('beach-screen'), 'the projector': frontOf('beach-projector'), 'the chairs': frontOf('beach-chairs') };
const otherStops = { 'the fishing rod': rod.front, 'the fishing shop': shop.front, 'the boat': boatDoor };
const stops: Record<string, Point> = { ...otherStops, ...finaleStops };
const paces = Object.entries(SPEEDS.city).flatMap(([gait, speed]) => [60, 30, 20].map((rate) => ({ gait, speed, rate })));
const byShape = (shape: SceneNode['shape']) => nodes.filter((node) => node.shape === shape);

const isInWater = (point: Point) => {
  const { x, z } = toLocal(beach.anchor, point);
  return water.some((pool) => Math.abs(x - pool.x) < pool.halfWidth && Math.abs(z - pool.z) < pool.halfDepth);
};

function travel(from: Point, to: Point, speed: number, rate: number): Point[] {
  const path = [from];
  let walker = { ...createWalker(from), route: findRoute(graph, from, to, area) };
  for (let time = 0; time < 60 / speed; time += 1 / rate) {
    walker = stepWalker(walker, { direction: null, speed }, area, 1 / rate).walker as typeof walker;
    path.push(walker.at);
  }
  return path;
}

function lowBoundsOf({ shape, x, z, angle = 0, scale = 1, color }: SceneNode): Box3 {
  const parts = placeParts(shapes[shape]({ crown: 'green', color }), placement([x, 0, z], [0, angle, 0], [scale, scale, scale]));
  const boxes = parts.map(({ geometry }) => new Box3().setFromArray(geometry.getAttribute('position').array));
  return boxes.filter(({ min }) => min.y < WALKER_HEIGHT).reduce((all, box) => all.union(box), new Box3());
}

describe('the things of the beach', () => {
  it('has the boat under repair on the sand near the shore, with its door towards the viewer', () => {
    expect(boat).toMatchObject({ kind: 'soon', name: 'Barca', at: { area: 'beach' }, lines: [], opens: {} });
    expect(boat.door.z).toBeLessThan(boat.at.z);
    expect(toWorld(beach.anchor, boat.door).z).toBeGreaterThan(toWorld(beach.anchor, boat.at).z);
  });

  it('has umbrellas of different colours, each with a towel or a deck chair, that open in the show from the joint to the sea', () => {
    const umbrellas = byShape('beach-umbrella');
    const seats = [...byShape('beach-towel'), ...byShape('deck-chair')];

    expect(new Set(umbrellas.map(({ color }) => color)).size).toBe(umbrellas.length);
    for (const umbrella of umbrellas) expect(Math.min(...seats.map((seat) => distanceBetween(seat, umbrella))), umbrella.id).toBeLessThan(2);
    expect(seats).toHaveLength(umbrellas.length);
    expect(beach.show).toEqual({ pop: [...umbrellas].sort((first, second) => first.x - second.x).map(({ id }) => id), finish: 'wave' });
    expect(beach.winterShow).toEqual({ pop: [], finish: 'gulls' });
  });

  it('can be read by night along the shore and at the pier', () => {
    const lamps = byShape('street-lamp');

    expect(lamps.length).toBeGreaterThanOrEqual(4);
    expect(lamps.length).toBeLessThanOrEqual(6);
    expect(Math.max(...lamps.map(({ x }) => x))).toBeGreaterThan(29);
  });

  it('has few things that a look can change', () => {
    const changeable = listChangeableNodes(catalog);

    expect(nodes.filter(({ id }) => changeable.has(id)).length).toBeLessThan(10);
  });

  it('leaves no narrow gap around its obstacles', () => {
    const edge = smoothOutline(beach.outline).map(([x, z]) => ({ x: x * WALKABLE_SCALE, z: z * WALKABLE_SCALE }));
    const pools = water.map(({ x, z, ...block }, index): Solid => ({ id: `water-${index}`, x, z, block }));
    const solids = [...solidsOf(beach), ...solidPlacesIn(catalog, 'beach')];

    expect(solids.length).toBeGreaterThan(10);
    expect(pairsOf(solids, [...solids, ...pools]).filter(({ gap }) => isWedge(gap))).toEqual([]);
    expect(solids.filter((solid) => isWedge(gapToPoints(solid, edge))).map(({ id }) => id)).toEqual([]);
    expect(nodes.filter((node) => !isInside(beach.outline, node)).map(({ id }) => id)).toEqual([]);
  });
});

describe('the fishing', () => {
  const visitablesWith = (unrolled: string[]) => listVisitables(catalog, { ...newGame(), unrolled });

  it.each([
    ['the rod', rod, 'fishing'],
    ['the shop', shop, 'catches'],
  ] as const)('has %s with its stop on the side of the viewer, the first thing in reach there', (_, visitable, kind) => {
    const node = nodeOf(visitable.id);

    expect(visitable.kind).toBe(kind);
    expect(toWorld(beach.anchor, visitable.front).z).toBeGreaterThan(toWorld(beach.anchor, node).z + 1);
    expect(nearestVisitable(visitable.front, visitablesWith(['wood', 'beach']), catalog)).toEqual(visitable);
  });

  it('has the rod at the end of the pier, where it leaves the way free', () => {
    const pier = lowBoundsOf(byShape('pier')[0]);

    expect(pier.max.x - nodeOf('fishing-rod').x).toBeLessThan(2);
    expect(isInWater(toWorld(beach.anchor, rod.front))).toBe(false);
  });

  it('cannot be visited while the beach is rolled up', () => {
    const idsWith = (unrolled: string[]) => visitablesWith(unrolled).map(({ id }) => id);

    expect(idsWith(['wood', 'beach'])).toEqual(expect.arrayContaining([rod.id, shop.id]));
    for (const id of [rod.id, shop.id]) expect(idsWith(['wood'])).not.toContain(id);
  });
});

describe('the places reserved on the beach', () => {
  it.each(Object.entries(RESERVED_ZONES))('has nothing else on %s', (_, { minX, maxX, minZ, maxZ, owners }) => {
    const isOwner = (id: string) => owners.some((owner) => nodeOf(id)?.shape === owner);
    const blocks = [...solidsOf(beach), ...solidPlacesIn(catalog, 'beach')].filter(({ id }) => !isOwner(id));
    const middle: Solid = { id: 'zone', x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, block: { halfWidth: (maxX - minX) / 2, halfDepth: (maxZ - minZ) / 2 } };
    const drawnInside = nodes.filter((node) => {
      const { min, max } = lowBoundsOf(node);
      return !isOwner(node.id) && min.x < maxX && max.x > minX && min.z < maxZ && max.z > minZ;
    });

    expect(drawnInside.map(({ id }) => id)).toEqual([]);
    expect(pairsOf([middle], blocks).filter(({ gap }) => gap <= 0)).toEqual([]);
  });

  it.each(Object.entries(finaleStops))('has the stop points of the other places at least 6 from each other and from %s', (_, finaleStop) => {
    const points = [...Object.values(otherStops), finaleStop];
    const distances = points.flatMap((first, index) => points.slice(index + 1).map((second) => distanceBetween(first, second)));

    expect(distances).toHaveLength(6);
    expect(Math.min(...distances)).toBeGreaterThanOrEqual(6);
  });

  const trips = Object.entries(stops).flatMap(([name, stop]) => paces.map((pace) => ({ name, stop, ...pace })));

  it.each(trips)('lets the player reach $name from the joint, $gait at $rate frames per second, without getting wet', ({ stop, speed, rate }) => {
    const to = toWorld(beach.anchor, stop);
    const path = travel(JOINT, to, speed, rate);

    expect(distanceBetween(path.at(-1)!, to)).toBeLessThan(0.5);
    expect(path.filter(isInWater)).toEqual([]);
  });

  const walks = Object.entries(stops).flatMap(([start, from]) =>
    Object.entries(stops).flatMap(([end, to]) => (start === end ? [] : paces.map((pace) => ({ start, from, end, to, ...pace })))),
  );

  it.each(walks)('lets the player go from $start to $end, $gait at $rate frames per second, without getting wet or leaving the beach', ({ from, to, speed, rate }) => {
    const path = travel(toWorld(beach.anchor, from), toWorld(beach.anchor, to), speed, rate);

    expect(distanceBetween(path.at(-1)!, toWorld(beach.anchor, to))).toBeLessThan(0.5);
    expect(path.filter(isInWater)).toEqual([]);
    expect(path.filter((point) => toLocal(beach.anchor, point).x < -0.6)).toEqual([]);
  });
});
