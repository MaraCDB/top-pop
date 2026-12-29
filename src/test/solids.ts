import type { Block, Catalog, PieceSheet, Point } from '../core/sheets';

export type Solid = Point & { id: string; block: Block };

export const NARROWEST_GAP = 1.5;
export const WALKABLE_SCALE = 0.96;

/**
 * Returns the obstacles of the nodes of a piece, in its coordinates.
 */
export const solidsOf = (piece: PieceSheet) => piece.nodes.flatMap(({ id, x, z, block }): Solid[] => (block ? [{ id, x, z, block }] : []));

/**
 * Returns the obstacles of the places that stand in an area, in its coordinates.
 */
export const solidPlacesIn = ({ places }: Catalog, area: string) =>
  Object.values(places).flatMap(({ id, at, block }): Solid[] => (block && at.area === area ? [{ id, x: at.x, z: at.z, block }] : []));

const sizeOf = (block: Block) => ('radius' in block ? { halfWidth: 0, halfDepth: 0, radius: block.radius } : { ...block, radius: 0 });

/**
 * Returns the distance between two obstacles; it is not positive when they touch.
 */
export function gapBetween(first: Point & { block: Block }, second: Point & { block: Block }): number {
  const a = sizeOf(first.block);
  const b = sizeOf(second.block);
  const gapX = Math.abs(first.x - second.x) - a.halfWidth - b.halfWidth;
  const gapZ = Math.abs(first.z - second.z) - a.halfDepth - b.halfDepth;
  return Math.hypot(Math.max(0, gapX), Math.max(0, gapZ)) - a.radius - b.radius;
}

/**
 * Returns the distance between an obstacle and the nearest of some points.
 */
export const gapToPoints = (solid: Solid, points: Point[]) => Math.min(...points.map((point) => gapBetween(solid, { ...point, block: { radius: 0 } })));

/**
 * Tells whether a gap is open and yet too narrow for the player.
 */
export const isWedge = (gap: number) => gap > 0 && gap < NARROWEST_GAP;

/**
 * Returns the gap of every pair of different obstacles, with their names.
 */
export const pairsOf = (firsts: Solid[], seconds: Solid[]) =>
  firsts.flatMap((first) => seconds.filter(({ id }) => id !== first.id).map((second) => ({ pair: `${first.id} ${second.id}`, gap: gapBetween(first, second) })));
