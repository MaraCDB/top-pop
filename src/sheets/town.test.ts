import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { isInside, smoothOutline } from '../core/geometry';
import type { Block, Point } from '../core/sheets';
import { describeVisit } from '../core/lines';
import { listVisitables } from '../core/spots';
import { newGame } from '../core/state';
import { sampleStreet } from '../core/streets';

type Solid = Point & { id: string; block: Block };

const ASPHALT_HALF_WIDTH = 2.7;
const KERB_HALF_WIDTH = 3.15;
const NARROWEST_GAP = 1.5;
const WALKABLE_SCALE = 0.96;
const PLAYER_RADIUS = 0.7;
const SQUARE_BLOCK = { halfWidth: 3, halfDepth: 2 };

const catalog = loadCatalog();
const { pieces, places } = catalog;
const { nodes, outline, streets } = pieces.town;
const streetPoints = streets.flatMap((street) => sampleStreet(street, 0.25));
const edge = smoothOutline(outline).map(([x, z]) => ({ x: x * WALKABLE_SCALE, z: z * WALKABLE_SCALE }));

const solidNodes = nodes.flatMap(({ id, x, z, block }): Solid[] => (block ? [{ id, x, z, block }] : []));
const solidPlaces = Object.values(places).flatMap(({ id, at, block }): Solid[] => (block ? [{ id, x: at.x, z: at.z, block }] : []));
const solids = [...solidPlaces, ...solidNodes];
const byShape = (...shapes: string[]) => nodes.filter(({ shape }) => shapes.includes(shape));
const withId = (ids: string[]) => solids.filter(({ id }) => ids.includes(id));

const trees = withId(byShape('tree', 'pine').map(({ id }) => id));
const hills = withId(byShape('hill').map(({ id }) => id));
const buildings = [...solidPlaces, ...withId(byShape('friend-house').map(({ id }) => id))];
const [squareNode] = byShape('square');
const square: Solid = { ...squareNode, block: SQUARE_BLOCK };

const sizeOf = (block: Block) => ('radius' in block ? { halfWidth: 0, halfDepth: 0, radius: block.radius } : { ...block, radius: 0 });

function gapBetween(first: Point & { block: Block }, second: Point & { block: Block }): number {
  const a = sizeOf(first.block);
  const b = sizeOf(second.block);
  const gapX = Math.abs(first.x - second.x) - a.halfWidth - b.halfWidth;
  const gapZ = Math.abs(first.z - second.z) - a.halfDepth - b.halfDepth;
  return Math.hypot(Math.max(0, gapX), Math.max(0, gapZ)) - a.radius - b.radius;
}

const gapToPoints = (solid: Solid, points: Point[]) => Math.min(...points.map((point) => gapBetween(solid, { ...point, block: { radius: 0 } })));
const isWedge = (gap: number) => gap > 0 && gap < NARROWEST_GAP;
const pairsOf = (firsts: Solid[], seconds: Solid[]) =>
  firsts.flatMap((first) => seconds.filter(({ id }) => id !== first.id).map((second) => ({ pair: `${first.id} ${second.id}`, gap: gapBetween(first, second) })));

describe('the town', () => {
  it('has every place where it belongs', () => {
    expect(Object.fromEntries(Object.values(places).map(({ id, kind, at }) => [id, [kind, at.area, at.x, at.z]]))).toEqual({
      home: ['closed', 'town', -25, -7.5],
      park: ['closed', 'town', 12.7, -6.1],
      school: ['soon', 'town', -13.5, -13.5],
      'video-shop': ['closed', 'town', 6.5, 12],
      pizzeria: ['shop', 'town', 25, -12],
      newsstand: ['shop', 'town', 6.4, -13.75],
      bakery: ['shop', 'town', -29.25, 8.5],
      'flower-shop': ['shop', 'town', -44, 8.5],
    });
  });

  it('has seven houses for the friends, all closed', () => {
    const houses = byShape('friend-house');

    expect(houses).toHaveLength(7);
    expect(houses.every(({ variant, lines }) => variant === 'closed' && lines?.length === 1)).toBe(true);
  });

  it('keeps every building off the streets and the square off the asphalt', () => {
    expect(buildings).toHaveLength(15);
    expect(buildings.filter((building) => gapToPoints(building, streetPoints) < KERB_HALF_WIDTH).map(({ id }) => id)).toEqual([]);
    expect(gapToPoints(square, streetPoints)).toBeGreaterThanOrEqual(ASPHALT_HALF_WIDTH);
  });

  it('keeps buildings and square apart from every other obstacle', () => {
    const [board] = withId(['board']);
    const others = solids.filter(({ id }) => id !== board.id);

    expect(pairsOf(buildings, solids).filter(({ gap }) => gap <= 0)).toEqual([]);
    expect(pairsOf([square], others).filter(({ gap }) => gap <= 0)).toEqual([]);
    expect({ x: board.x, z: board.z }).toEqual({ x: square.x, z: square.z });
  });

  it('leaves no narrow gap around trees and between hills and the edge of the carpet', () => {
    expect(trees.length).toBeGreaterThan(0);
    expect(hills).toHaveLength(5);
    expect(pairsOf(trees, solids).filter(({ gap }) => isWedge(gap))).toEqual([]);
    expect([...trees, ...hills].filter((solid) => isWedge(gapToPoints(solid, edge))).map(({ id }) => id)).toEqual([]);
  });

  it('lines the pavements with street lamps that never stop the player', () => {
    const lamps = withId(byShape('street-lamp').map(({ id }) => id));
    const fronts = listVisitables(catalog, []).map(({ front }) => front);
    const distances = lamps.map((lamp) => gapToPoints(lamp, streetPoints));

    expect(lamps).toHaveLength(24);
    expect(Math.min(...distances)).toBeGreaterThanOrEqual(KERB_HALF_WIDTH);
    expect(Math.max(...distances)).toBeLessThan(KERB_HALF_WIDTH + 1);
    expect(pairsOf(lamps, solids).filter(({ gap }) => isWedge(gap))).toEqual([]);
    expect(lamps.filter((lamp) => isWedge(gapToPoints(lamp, edge)) || gapToPoints(lamp, fronts) < NARROWEST_GAP).map(({ id }) => id)).toEqual([]);
    expect(lamps.filter(({ x, z }) => !isInside(outline, { x, z }, WALKABLE_SCALE))).toEqual([]);
  });

  it('keeps the western lawn free', () => {
    const lawn: Solid = { id: 'lawn', x: -21, z: 14, block: { halfWidth: 3.2, halfDepth: 2.2 } };

    expect(solids.filter((solid) => gapBetween(lawn, solid) <= 0)).toEqual([]);
    expect(byShape('flower').some((flower) => gapBetween(lawn, { ...flower, block: { radius: 0 } }) <= 0)).toBe(true);
  });

  it('ends the streets to the east and to the west against a closed roll, that says so', () => {
    const rolls = byShape('roll');
    const reach = Math.max(...edge.map(({ x }) => x));

    expect(rolls.map(({ x, z }) => [x, z])).toEqual([
      [52.6, 0],
      [-52.6, 0],
    ]);
    expect(rolls.every(({ variant, lines }) => variant === undefined && lines?.[0].text === 'Questo pezzo di città è ancora chiuso.')).toBe(true);
    for (const { x, block } of withId(rolls.map(({ id }) => id))) expect(Math.abs(x) - sizeOf(block).halfWidth - reach).toBeLessThan(NARROWEST_GAP * 2);
  });

  it('has a sentence for everything the player can visit', () => {
    const visits = listVisitables(catalog, Object.keys(pieces)).map((visitable) => ({ id: visitable.id, ...describeVisit(visitable, catalog) }));

    expect(visits).toHaveLength(Object.keys(places).length + byShape('friend-house', 'roll').length);
    expect(visits.filter(({ label, title, line }) => ![label, title, line].every((text) => text?.trim()))).toEqual([]);
  });

  it('starts the game on the carpet, away from every obstacle', () => {
    const { x, z } = newGame().where;

    expect(isInside(outline, { x, z }, WALKABLE_SCALE)).toBe(true);
    expect(solids.filter((solid) => gapBetween(solid, { x, z, block: { radius: PLAYER_RADIUS } }) <= 0)).toEqual([]);
  });
});
