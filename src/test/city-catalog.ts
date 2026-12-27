import { distanceBetween, isInside, smoothOutline } from '../core/geometry';
import type { Block, Catalog, PieceSheet, PlaceSheet, SceneNode, ShapeName } from '../core/sheets';
import { sampleStreet } from '../core/streets';
import townSheet from '../sheets/pieces/town.json';
import { tinyCatalog } from './tiny-catalog';

const place = (id: string, x: number, z: number, doorDistance: number, block: Block): PlaceSheet => ({
  id,
  name: id,
  kind: 'closed',
  at: { area: 'town', x, z },
  door: { x, z: z + doorDistance },
  shape: 'house',
  block,
  opens: {},
  lockedLine: 'Ancora chiuso.',
  lines: [],
});

const toyBlock = { halfWidth: 4.2, halfDepth: 2.5 };
const shopBlock = { halfWidth: 3, halfDepth: 2.4 };

const places = [
  place('home', -25, -7.5, 4.2, toyBlock),
  place('park', 13, -5.5, 4.2, toyBlock),
  place('school', -13.5, -13.5, 4, { halfWidth: 3.8, halfDepth: 2.4 }),
  place('video-shop', 6.5, 12, 4, shopBlock),
  place('pizzeria', 25, -12, 4, shopBlock),
  place('newsstand', 6, -14, 4, shopBlock),
  place('bakery', -29.5, 8.5, 4, shopBlock),
  place('flower-shop', -44, 8.5, 4, { halfWidth: 2.7, halfDepth: 2.4 }),
];

const node = (id: string, shape: ShapeName, x: number, z: number, block: Block): SceneNode => ({ id, shape, x, z, block });

const friendHouses = [
  [14, -14.5],
  [16, 14],
  [44, 10],
  [22, 14],
  [-24, -14.6],
  [-42.5, -20],
  [42.5, -23],
].map(([x, z], index) => node(`house-${index + 1}`, 'friend-house', x, z, { halfWidth: 2.5, halfDepth: 2.1 }));

const hills = [
  [-31, -30.2, 4.6],
  [-24, -31.2, 3.6],
  [-8, -30.6, 4],
  [11, -31.1, 3.4],
  [29, -30.2, 4.8],
].map(([x, z, radius], index) => node(`hill-${index + 1}`, 'hill', x, z, { halfWidth: radius * 1.25, halfDepth: radius * 0.75 }));

const landmarks = [
  node('roundabout-star', 'roundabout-star', -10, 0, { radius: 2.6 }),
  node('pond', 'pond', -13, 12, { radius: 2.6 }),
  node('windmill', 'windmill', 44, -12, { radius: 0.9 }),
  node('board', 'notice-board', 3, 7.2, { halfWidth: 1.2, halfDepth: 0.4 }),
  node('car-1', 'car', -4.4, 27.6, { halfWidth: 0.9, halfDepth: 1.6 }),
  node('car-2', 'car', 2.2, 27.6, { halfWidth: 0.9, halfDepth: 1.6 }),
];

const TREE_RADIUS = 0.7;
const CLEARANCE = 1.5;
const TREE_REACH = TREE_RADIUS + CLEARANCE;
const WALKABLE_SCALE = 0.96;

function plantTrees(town: PieceSheet, obstacles: { x: number; z: number; block?: Block }[]): SceneNode[] {
  let seed = 41;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const outline = smoothOutline(town.outline);
  const edge = outline.map(([x, z]) => ({ x: x * WALKABLE_SCALE, z: z * WALKABLE_SCALE }));
  const roads = town.streets.flatMap((street) => sampleStreet(street, 1));
  const trees: SceneNode[] = [];
  for (let attempt = 0; attempt < 2000 && trees.length < 60; attempt++) {
    const spot = { x: random() * 100 - 50, z: random() * 68 - 34 };
    const isCrowded =
      !isInside(outline, spot, WALKABLE_SCALE) ||
      edge.some((point) => distanceBetween(point, spot) < TREE_REACH) ||
      roads.some((road) => distanceBetween(road, spot) < 4.3) ||
      places.some(({ door }) => distanceBetween(door, spot) < 3.6) ||
      trees.some((tree) => distanceBetween(tree, spot) < TREE_REACH + TREE_RADIUS) ||
      obstacles.some(({ x, z, block }) => {
        if (!block) return false;
        if ('radius' in block) return distanceBetween({ x, z }, spot) < block.radius + TREE_REACH;
        return Math.abs(x - spot.x) < block.halfWidth + TREE_REACH && Math.abs(z - spot.z) < block.halfDepth + TREE_REACH;
      });
    if (!isCrowded) trees.push(node(`tree-${trees.length + 1}`, 'tree', spot.x, spot.z, { radius: TREE_RADIUS }));
  }
  return trees;
}

/**
 * Builds the real town with the places and the obstacles planned for it, until the sheets of the game hold them.
 */
export function cityCatalog(): Catalog {
  const town = townSheet as unknown as PieceSheet;
  const nodes = [...friendHouses, ...hills, ...landmarks];
  const trees = plantTrees(town, [...nodes, ...places.map(({ at, block }) => ({ ...at, block }))]);
  return {
    ...tinyCatalog(),
    pieces: { town: { ...town, nodes: [...nodes, ...trees] } },
    places: Object.fromEntries(places.map((sheet) => [sheet.id, sheet])),
    residents: {},
    stories: {},
  };
}
