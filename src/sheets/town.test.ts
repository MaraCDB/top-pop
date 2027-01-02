import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween, isInside, smoothOutline } from '../core/geometry';
import type { Crown, Line, PieceSheet } from '../core/sheets';
import { findZone, listZones } from '../core/areas';
import { describeVisit } from '../core/lines';
import { buildRoomArea, createWalker, openPieces, SPEEDS, stepWalker } from '../core/movement';
import { EXIT_REACH, exitOf, listVisitables } from '../core/spots';
import { isAreaOpen } from '../core/rules';
import { newGame } from '../core/state';
import { sampleStreet } from '../core/streets';
import { placement, placeParts } from '../scene/kit';
import { shapes } from '../scene/shapes';
import { ROLL_LENGTH } from '../scene/shapes/props';
import { gapBetween, gapToPoints, isWedge, NARROWEST_GAP, pairsOf, solidPlacesIn, solidsOf, WALKABLE_SCALE, type Solid } from '../test/solids';

const ASPHALT_HALF_WIDTH = 2.7;
const KERB_HALF_WIDTH = 3.15;
const PLAYER_RADIUS = 0.7;
const SQUARE_BLOCK = { halfWidth: 3, halfDepth: 2 };

const catalog = loadCatalog();
const { pieces, places } = catalog;
const { nodes, outline } = pieces.town;

const pointsOf = (piece: PieceSheet) => piece.streets.flatMap((street) => sampleStreet(street, 0.25));

const streetPoints = pointsOf(pieces.town);
const edge = smoothOutline(outline).map(([x, z]) => ({ x: x * WALKABLE_SCALE, z: z * WALKABLE_SCALE }));

const solidNodes = solidsOf(pieces.town);
const solidPlaces = solidPlacesIn(catalog, 'town');
const solids = [...solidPlaces, ...solidNodes];
const byShape = (...shapes: string[]) => nodes.filter(({ shape }) => shapes.includes(shape));
const withId = (ids: string[]) => solids.filter(({ id }) => ids.includes(id));

const trees = withId(byShape('tree', 'pine').map(({ id }) => id));
const hills = withId(byShape('hill').map(({ id }) => id));
const buildings = [...solidPlaces, ...withId(byShape('friend-house').map(({ id }) => id))];
const [squareNode] = byShape('square');
const square: Solid = { ...squareNode, block: SQUARE_BLOCK };

describe('the town', () => {
  it('has every place where it belongs', () => {
    expect(Object.fromEntries(Object.values(places).map(({ id, kind, at }) => [id, [kind, at.area, at.x, at.z]]))).toEqual({
      home: ['room', 'town', -25, -7.5],
      park: ['room', 'town', 12.7, -6.1],
      school: ['soon', 'town', -13.5, -13.5],
      'video-shop': ['room', 'town', 6.5, 12],
      pizzeria: ['shop', 'town', 25, -12],
      newsstand: ['shop', 'town', 6.4, -13.75],
      bakery: ['shop', 'town', -29.25, 8.5],
      'flower-shop': ['room', 'town', -44, 8.5],
      tower: ['room', 'wood', 10, -10.2],
      boat: ['soon', 'beach', 18.5, 8],
    });
  });

  it('has seven houses for the friends, all closed, each with something to say from the start', () => {
    const houses = byShape('friend-house');

    expect(houses).toHaveLength(7);
    expect(houses.every(({ variant, lines }) => variant === 'closed' && lines?.some(({ when }) => !when))).toBe(true);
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
    const fronts = listVisitables(catalog, newGame()).flatMap(({ front }) => (front.area === 'town' ? [front] : []));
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
    const rolls = listVisitables(catalog, newGame()).filter(({ kind }) => kind === 'roll');
    const lineOf = (id: string) => rolls.filter((roll) => roll.id === id).map((roll) => describeVisit(roll, newGame(), catalog, new Date(2026, 5, 1)).line);

    expect(byShape('roll')).toEqual([]);
    expect(rolls.map(({ id, front }) => [id, front.area, Math.round(front.x), Math.round(front.z) + 0]).sort()).toEqual([
      ['beach', 'town', -47, 0],
      ['wood', 'town', 47, 0],
    ]);
    expect(lineOf('beach')).toEqual(['Questo pezzo di città è ancora chiuso. Si srotola quando aiuti Ines a capire la sua cassetta.']);
    expect(lineOf('wood')).toEqual(['Questo pezzo di città è ancora chiuso. Si srotola quando aiuti Nilo a ritrovare il gusto segreto.']);
  });

  it('has a sentence for everything the player can visit', () => {
    const state = { ...newGame(), unrolled: Object.keys(pieces) };
    const kindsWithoutSentence = ['resident', 'fishing', 'catches'];
    const things = listVisitables(catalog, state).filter(({ kind, playsGame, changesLook, opensPanel }) => !kindsWithoutSentence.includes(kind) && !playsGame && !changesLook && !opensPanel);
    const visits = things.map((visitable) => ({ ...visitable, ...describeVisit(visitable, state, catalog, new Date(2026, 5, 1)) }));
    const isPassage = ({ id, leadsTo }: (typeof visits)[number]) => leadsTo !== undefined || findZone(id, catalog) !== undefined;
    const startsFinale = ({ id }: (typeof visits)[number]) => id === 'beach-screen';

    const placesInSight = Object.values(places).filter(({ variant }) => variant !== 'hidden');

    expect(visits.filter(({ front }) => front.area in pieces)).toHaveLength(placesInSight.length + byShape('friend-house').length + 2);
    expect(visits.filter(({ kind, front }) => kind === 'node' && front.area in pieces).filter((visit) => !startsFinale(visit))).toEqual([]);
    expect(visits.filter(({ kind }) => kind === 'next-roll').map(({ line }) => line)).toEqual(['Il prossimo pezzo è ancora in lavorazione.']);
    expect(visits.filter(isPassage).map(({ id }) => id)).toEqual(expect.arrayContaining(['home', 'park', 'home-stairs', 'home-stairs-down']));
    expect(visits.filter((visit) => ![visit.label, visit.title, ...(isPassage(visit) || startsFinale(visit) ? [] : [visit.line])].every((text) => text?.trim())).map(({ id }) => id)).toEqual([]);
  });

  it('keeps the space of the next roll free to the north, in every season', () => {
    const space = { minX: -14, maxX: 18, maxZ: -31.96 };
    const crowns: Crown[] = ['green', 'blossom', 'autumn', 'snow'];
    const boundsOf = ({ shape, x, z, angle = 0, scale = 1, variant, color }: (typeof nodes)[number], crown: Crown) =>
      placeParts(shapes[shape]({ crown, variant, color }), placement([x, 0, z], [0, angle, 0], [scale, scale, scale])).reduce(
        (bounds, { geometry }) => bounds.union(new Box3().setFromArray(geometry.getAttribute('position').array)),
        new Box3(),
      );
    const crossing = nodes.filter((node) =>
      crowns.some((crown) => {
        const { min, max } = boundsOf(node, crown);
        return min.z < space.maxZ && max.x > space.minX && min.x < space.maxX;
      }),
    );

    expect(crossing.map(({ id }) => id)).toEqual([]);
  });

  it('starts the game on the carpet, away from every obstacle', () => {
    const { x, z } = newGame().where;

    expect(isInside(outline, { x, z }, WALKABLE_SCALE)).toBe(true);
    expect(solids.filter((solid) => gapBetween(solid, { x, z, block: { radius: PLAYER_RADIUS } }) <= 0)).toEqual([]);
  });
});

describe('the rolled pieces', () => {
  const rolled = Object.values(pieces).filter((piece) => !openPieces(catalog, []).includes(piece));

  it.each(rolled.map((piece) => ({ piece, id: piece.id })))('$id is as wide as its roll and is straight where it joins the city', ({ piece }) => {
    const alongEdge = piece.outline.map(([, z]) => z);

    expect(Math.max(...alongEdge) - Math.min(...alongEdge)).toBe(ROLL_LENGTH);
    expect(piece.outline.filter(([x]) => x <= 0).map(([x]) => x)).toEqual([-0.6, -0.6, -0.6, -0.6, -0.6]);
  });

  it('are locked in the new game by the story of Nilo and by the one of Ines', () => {
    expect(rolled.map(({ id, opens }) => [id, opens]).sort()).toEqual([
      ['beach', { stars: { ines: 3 } }],
      ['wood', { stars: { nilo: 3 } }],
    ]);
  });
});

describe('the wood', () => {
  const [tower] = solidPlacesIn(catalog, 'wood');
  const { wood } = pieces;
  const woodSolids = solidsOf(wood);
  const woodStreet = pointsOf(wood);
  const woodEdge = smoothOutline(wood.outline).map(([x, z]) => ({ x: x * WALKABLE_SCALE, z: z * WALKABLE_SCALE }));
  const isTree = ({ id }: { id: string }) => /^(tree|pine)-/.test(id);

  it('keeps trees and lamps off the street, with no narrow gap around them', () => {
    expect(woodSolids.filter(isTree).length).toBeGreaterThan(30);
    expect(woodSolids.filter((solid) => gapToPoints(solid, woodStreet) < KERB_HALF_WIDTH).map(({ id }) => id)).toEqual([]);
    expect(pairsOf(woodSolids, woodSolids).filter(({ gap }) => gap < NARROWEST_GAP)).toEqual([]);
    expect(woodSolids.filter((solid) => isWedge(gapToPoints(solid, woodEdge.filter(({ x }) => x > 1)))).map(({ id }) => id)).toEqual([]);
    expect(woodSolids.filter(({ x, z }) => !isInside(wood.outline, { x, z }, WALKABLE_SCALE))).toEqual([]);
  });

  it('starts its street where the one of the city ends and leaves room for the tower at the end of the path', () => {
    expect(wood.streets[0].points[0]).toEqual([0, 0]);
    expect(places.tower.door.x).toBe(tower.x);
    expect(woodSolids.filter((solid) => gapBetween(tower, solid) < NARROWEST_GAP).map(({ id }) => id)).toEqual([]);
  });

  it('shows in the show every tree once, from the joint to the far end', () => {
    const treesOfWood = woodSolids.filter(isTree);
    const popped = wood.show!.pop.map((id) => treesOfWood.find((tree) => tree.id === id)!);

    expect(wood.show!.pop.toSorted()).toEqual(treesOfWood.map(({ id }) => id).sort());
    expect(popped[0].x).toBeLessThan(popped.at(-1)!.x);
  });
});

describe('the plants without a block', () => {
  it.each(Object.values(pieces).map((piece) => ({ piece, id: piece.id })))('do not stand inside an obstacle or one inside the other in $id', ({ piece }) => {
    const SHARED = 0.4;
    const plants = piece.nodes.filter(({ shape, block }) => !block && ['bush', 'flower'].includes(shape)).map((plant): Solid => ({ ...plant, block: { radius: 0 } }));
    const obstacles = [...solidsOf(piece), ...solidPlacesIn(catalog, piece.id)];

    expect(pairsOf(plants, obstacles).filter(({ gap }) => gap <= 0)).toEqual([]);
    expect(pairsOf(plants, plants).filter(({ gap }) => gap < SHARED)).toEqual([]);
  });
});

describe('the phrases of the shops', () => {
  const shops = Object.values(places).filter(({ kind }) => kind === 'shop');

  it.each(shops.map(({ id, lines }) => ({ id, lines })))('are at least six for $id: two free, one at night, one of a season and two after the stories', ({ lines }) => {
    const count = (fits: (when: Line['when']) => unknown) => lines.filter(({ when }) => fits(when)).length;

    expect(lines.length).toBeGreaterThanOrEqual(6);
    expect(count((when) => !when)).toBeGreaterThanOrEqual(2);
    expect(count((when) => when?.time === 'night')).toBeGreaterThanOrEqual(1);
    expect(count((when) => when?.season)).toBeGreaterThanOrEqual(1);
    expect(count((when) => when?.stars || when?.storyDone)).toBeGreaterThanOrEqual(2);
  });
});

describe('the shopkeepers', () => {
  const keepers = Object.values(catalog.residents).filter(({ home, onlyInStory }) => onlyInStory && places[home!].kind === 'shop');

  it('stand beside the door of their shop, not on it, and only in a story', () => {
    expect(keepers.map(({ home }) => home).sort()).toEqual(['bakery', 'newsstand', 'pizzeria']);
    for (const { home, at } of keepers) {
      const { door } = places[home!];
      expect(at.area).toBe(places[home!].at.area);
      expect(Math.hypot(at.x - door.x, at.z - door.z), home!).toBeCloseTo(1.6, 0);
      expect(Math.abs(at.x - door.x), home!).toBeGreaterThanOrEqual(1.5);
    }
  });
});

describe('the rooms', () => {
  const NARROWEST_PASSAGE = 1.4;
  const rooms = Object.values(places).filter(({ interior }) => interior);

  it('has the park, with what its stories need', () => {
    expect(rooms.map(({ id }) => id)).toContain('park');
    expect(places.park.interior!.nodes.map(({ id }) => id)).toEqual(expect.arrayContaining(['kiosk', 'freezer', 'fountain', 'blackboard']));
  });

  it('has the home, open from the start, with the things that the next tasks need', () => {
    const [room, balcony] = listZones(places.home);

    expect(places.home).toMatchObject({ opens: {}, shape: 'television' });
    expect(room.nodes.map(({ id }) => id)).toEqual(['wardrobe', 'home-television', 'home-desk', 'home-picture', 'home-stairs']);
    expect(balcony).toMatchObject({ id: 'home-balcony', nodes: [{ id: 'home-stairs-down', leadsTo: 'home' }] });
  });

  it('has the video shop, with a corner still covered for a story to come', () => {
    const { nodes } = places['video-shop'].interior!;

    expect(nodes.map(({ id }) => id)).toEqual(expect.arrayContaining(['video-shop-television', 'video-recorder', 'photo-wall', 'cinema-corner']));
    expect(nodes.find(({ id }) => id === 'cinema-corner')).toMatchObject({ shape: 'cinema-corner', variant: 'covered' });
  });

  it('has the tower in sight in the wood, closed until its story opens it, with the case still to appear inside', () => {
    const state = { ...newGame(), unrolled: Object.keys(pieces) };
    const interior = places.tower.interior!.nodes;

    expect(listVisitables(catalog, state).map(({ id }) => id)).toContain('tower');
    expect(isAreaOpen(state, catalog, 'tower')).toBe(false);
    expect(interior.map(({ id }) => id)).toEqual(['tower-lamp-switch', 'tower-lamp-inside', 'tower-case', 'tower-telescope']);
    expect(interior.filter(({ variant }) => variant === 'hidden').map(({ id }) => id)).toEqual(['tower-case']);
  });

  it.each(rooms.map((place) => ({ id: place.id, nodes: place.interior!.nodes, walls: buildRoomArea(place).bounds })))(
    'leave in $id at least 1.4 between two obstacles and between an obstacle and a wall, or no passage at all',
    ({ nodes, walls }) => {
      const obstacles = nodes.flatMap(({ id, x, z, block }) => (block && 'radius' in block ? [{ id, x, z, radius: block.radius }] : []));
      const isNarrow = (gap: number) => gap > 0 && gap < NARROWEST_PASSAGE;
      const pairs = obstacles.flatMap((first, index) =>
        obstacles.slice(index + 1).map((second) => ({
          pair: `${first.id} ${second.id}`,
          gap: Math.hypot(first.x - second.x, first.z - second.z) - first.radius - second.radius,
        })),
      );
      const sides = obstacles.flatMap(({ id, x, z, radius }) =>
        [x - walls.minX, walls.maxX - x, z - walls.minZ, walls.maxZ - z].map((distance, side) => ({ pair: `${id} wall ${side}`, gap: distance - radius })),
      );

      expect([...pairs, ...sides].filter(({ gap }) => isNarrow(gap))).toEqual([]);
    },
  );

  it.each(rooms.map((place) => ({ id: place.id, place })))('keep whoever has just entered $id inside for a second of scooter to the sides and to the back', ({ place }) => {
    const area = buildRoomArea(place);
    const exit = exitOf(place);

    for (const direction of [
      { x: 1, z: 0 },
      { x: -1, z: 0 },
      { x: 0, z: -1 },
    ]) {
      let walker = createWalker(place.interior!.entry);
      for (let frame = 0; frame < 60; frame++) {
        walker = stepWalker(walker, { direction, speed: SPEEDS.room.riding }, area, 1 / 60).walker;
        expect(distanceBetween(walker.at, exit)).toBeGreaterThan(EXIT_REACH);
      }
      expect(distanceBetween(walker.at, place.interior!.entry)).toBeGreaterThan(2);
    }
  });
});
