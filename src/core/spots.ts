import { distanceBetween, toWorld } from './geometry';
import { openPieces, staysOnCarpet, type CityArea } from './movement';
import type { Block, Catalog, Point, Spot } from './sheets';
import { newGame } from './state';

const STEP_BEFORE_FRONT = 1.5;

/**
 * Returns the saved spot when the player can still be there, otherwise the starting spot: that happens with an unknown area, a place without an interior, a piece still rolled up or a point off the carpet.
 */
export function findSafeSpot(spot: Spot, catalog: Catalog, unrolled: string[], area: CityArea): Spot {
  const piece = openPieces(catalog, unrolled).find(({ id }) => id === spot.area);
  const point = piece && toWorld(piece.anchor, spot);
  const isSafe = point
    ? staysOnCarpet(area, point, point)
    : Object.hasOwn(catalog.places, spot.area) && catalog.places[spot.area].interior !== undefined;
  return isSafe ? spot : newGame().where;
}

/**
 * Returns the point where the player stops in front of a building, in the coordinates of its piece.
 */
export function frontOf({ x, z, block }: Point & { block: Block }): Point {
  return { x, z: z + ('radius' in block ? block.radius : block.halfDepth) + STEP_BEFORE_FRONT };
}

/**
 * Returns the door closest to the spot among the places of the same piece, or null when the piece has none.
 */
export function nearestDoor(spot: Spot, catalog: Catalog): Spot | null {
  const [nearest] = Object.values(catalog.places)
    .filter(({ at }) => at.area === spot.area)
    .map(({ door }) => ({ area: spot.area, ...door }))
    .sort((first, second) => distanceBetween(spot, first) - distanceBetween(spot, second));
  return nearest ?? null;
}
