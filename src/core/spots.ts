import { distanceBetween, toLocal, toWorld } from './geometry';
import { findFreePoint, openPieces, staysOnCarpet, type CityArea } from './movement';
import type { Block, Catalog, PlaceSheet, Point, SceneNode, Spot } from './sheets';
import { newGame } from './state';

export interface Visitable {
  kind: 'place' | 'friend-house' | 'roll';
  id: string;
  front: Spot;
}

const STEP_BEFORE_FRONT = 1.5;
const STEP_BEFORE_ROLL = 3;
const VISIT_DISTANCE = 3.4;

/**
 * Returns the saved spot when the player can still be there, otherwise the starting spot: that happens with an unknown area, a place without an interior, a piece still rolled up or a point off the carpet. When an obstacle covers the spot, returns the nearest free one.
 */
export function findSafeSpot(spot: Spot, catalog: Catalog, unrolled: string[], area: CityArea): Spot {
  const piece = openPieces(catalog, unrolled).find(({ id }) => id === spot.area);
  if (!piece) return Object.hasOwn(catalog.places, spot.area) && catalog.places[spot.area].interior ? spot : newGame().where;
  const point = toWorld(piece.anchor, spot);
  if (!staysOnCarpet(area, point, point)) return newGame().where;
  const free = findFreePoint(area, point);
  return free === point ? spot : { area: piece.id, ...toLocal(piece.anchor, free) };
}

/**
 * Returns the point where the player stops in front of a building, in the coordinates of its piece.
 */
export function frontOf({ x, z, block }: Point & { block: Block }): Point {
  return { x, z: z + ('radius' in block ? block.radius : block.halfDepth) + STEP_BEFORE_FRONT };
}

/**
 * Returns the point where the player stops in front of a roll, in the coordinates of its piece: on the side of the centre, because the rest is off the carpet.
 */
function frontOfRoll({ x, z, block }: Point & { block: Block }): Point {
  const halfWidth = 'radius' in block ? block.radius : block.halfWidth;
  return { x: x - Math.sign(x) * (halfWidth + STEP_BEFORE_ROLL), z };
}

/**
 * Returns the place as a thing to visit: the player stops at its door.
 */
export function visitPlace({ id, at, door }: PlaceSheet): Visitable {
  return { kind: 'place', id, front: { area: at.area, ...door } };
}

/**
 * Returns the friend's house or the roll as a thing to visit, or null when it is hidden, not solid or has nothing to say. The nodes of other shapes are never visited.
 */
export function visitNode(area: string, { id, shape, x, z, block, lines, variant }: SceneNode): Visitable | null {
  if (!block || !lines || variant === 'hidden') return null;
  if (shape === 'roll') return { kind: shape, id, front: { area, ...frontOfRoll({ x, z, block }) } };
  return shape === 'friend-house' ? { kind: shape, id, front: { area, ...frontOf({ x, z, block }) } } : null;
}

/**
 * Returns everything the player can visit in the open pieces: places, friends' houses and rolls.
 */
export function listVisitables(catalog: Catalog, unrolled: string[]): Visitable[] {
  const places = Object.values(catalog.places);
  return openPieces(catalog, unrolled).flatMap((piece) => [
    ...places.filter(({ at }) => at.area === piece.id).map(visitPlace),
    ...piece.nodes.flatMap((node) => visitNode(piece.id, node) ?? []),
  ]);
}

/**
 * Returns the thing whose front is nearest to the player, or null when none is within 3.4 units or the player is not in a piece of the city.
 */
export function nearestVisitable(spot: Spot, visitables: Visitable[], { pieces }: Catalog): Visitable | null {
  if (!Object.hasOwn(pieces, spot.area)) return null;
  const inCity = (point: Spot) => toWorld(pieces[point.area].anchor, point);
  const player = inCity(spot);
  const [nearest] = visitables
    .map((visitable) => ({ visitable, distance: distanceBetween(player, inCity(visitable.front)) }))
    .filter(({ distance }) => distance <= VISIT_DISTANCE)
    .sort((first, second) => first.distance - second.distance);
  return nearest?.visitable ?? null;
}
