import { roomSize } from './areas';
import { distanceBetween, isInside, smoothOutline, toLocal, toWorld, type Outline } from './geometry';
import type { Anchor, Block, Catalog, PieceSheet, PlaceSheet, Point } from './sheets';

type Round = Extract<Block, { radius: number }>;
type Rectangle = Exclude<Block, Round>;

interface Bounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityArea {
  kind: 'city';
  pieces: { anchor: Anchor; outline: Outline }[];
  obstacles: (Point & Block)[];
}

export interface RoomArea {
  kind: 'room';
  bounds: Bounds;
  obstacles: (Point & Round)[];
}

export interface Walker {
  at: Point;
  route: Point[];
  stall: { goal: Point | null; from: Point; seconds: number; nearest: number; sinceNearest: number };
}

export interface WalkerStep {
  walker: Walker;
  moved: number;
  ended: 'arrived' | 'stalled' | null;
}

export const SPEEDS = {
  city: { riding: 13, walking: 7 },
  room: { riding: 8.5, walking: 4.5 },
};

/**
 * The roll to the north of the town that waits for a piece still to be made: it is no piece of the catalog.
 */
export const NEXT_ROLL: Pick<PieceSheet, 'id' | 'anchor'> = { id: 'next-roll', anchor: { x: 2, z: -33, angle: 90 } };

const NEXT_ROLL_BLOCK: Point & Rectangle = { x: 1.56, z: 0, halfWidth: 2.6, halfDepth: 16 };
const HIDDEN = 'hidden';
const MAX_FRAME_SECONDS = 0.05;
const PLAYER_RADIUS = 0.7;
const OUTLINE_SCALE = 0.96;
const SEAM_REACH = 2.5;
const CONTACT_TOLERANCE = 0.05;
const CARPET_CHECK_SPACING = 0.1;
const SEARCH_SPACING = 0.25;
const SEARCH_RINGS = 60;
const SEARCH_DIRECTIONS = 32;
const SLIDE = 0.7;
const WALL_REACH = 1.2;
const BACK_WALL_Z = 0.6;
const BALCONY: Bounds = { minX: -6.6, maxX: 6.6, minZ: -2.6, maxZ: -0.8 };

const WAYPOINT_REACH = 1.5;
const TARGET_REACH = 3;
const ON_TARGET = 0.15;

const MIN_STEP_SHARE = 0.1;
const STALL_WINDOW_SECONDS = 0.3;
const MIN_WINDOW_SHARE = 0.15;
const MAX_SECONDS_WITHOUT_PROGRESS = 1;
const MIN_PROGRESS = 0.05;

const isRound = (block: Block): block is Round => 'radius' in block;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Returns the pieces the player can visit: the unrolled ones and those that open without a condition, like the town.
 */
export function openPieces(catalog: Catalog, unrolled: string[]): PieceSheet[] {
  return Object.entries(catalog.pieces)
    .filter(([id, { opens }]) => unrolled.includes(id) || Object.keys(opens).length === 0)
    .map(([, piece]) => piece);
}

/**
 * Tells whether no piece of the catalog is still rolled up.
 */
export function isEveryPieceOpen(catalog: Catalog, unrolled: string[]): boolean {
  return openPieces(catalog, unrolled).length === Object.keys(catalog.pieces).length;
}

function placeBlock(anchor: Anchor, point: Point, block: Block): Point & Block {
  const center = toWorld(anchor, point);
  if (isRound(block)) return { ...center, radius: block.radius };
  const isSideways = anchor.angle % 180 !== 0;
  return {
    ...center,
    halfWidth: isSideways ? block.halfDepth : block.halfWidth,
    halfDepth: isSideways ? block.halfWidth : block.halfDepth,
  };
}

/**
 * Builds the walkable city: the smoothed outline of every open piece and the obstacles of nodes and places, without those whose current variant is `hidden`, of the water and, when every piece is open, of the next roll.
 */
export function buildCityArea(catalog: Catalog, unrolled: string[], variants: Record<string, string>): CityArea {
  const pieces = openPieces(catalog, unrolled);
  const places = Object.values(catalog.places);
  const obstacles = pieces.flatMap(({ id, anchor, nodes, water = [] }) => [
    ...[...nodes, ...places.filter(({ at }) => at.area === id).map((place) => ({ ...place, ...place.at }))].flatMap((item) =>
      item.block && (variants[item.id] ?? item.variant) !== HIDDEN ? [placeBlock(anchor, item, item.block)] : [],
    ),
    ...water.map((pool) => placeBlock(anchor, pool, pool)),
  ]);
  return {
    kind: 'city',
    pieces: pieces.map(({ anchor, outline }) => ({ anchor, outline: smoothOutline(outline) })),
    obstacles: isEveryPieceOpen(catalog, unrolled) ? [...obstacles, placeBlock(NEXT_ROLL.anchor, NEXT_ROLL_BLOCK, NEXT_ROLL_BLOCK)] : obstacles,
  };
}

function roomBounds(place: PlaceSheet): Bounds {
  const { width, depth } = roomSize(place);
  const maxX = width / 2 - WALL_REACH;
  return { minX: -maxX, maxX, minZ: BACK_WALL_Z, maxZ: depth - WALL_REACH };
}

/**
 * Builds the walkable area of a room, or of the balcony over it; the radius of its round blocks already includes the player.
 */
export function buildRoomArea(place: PlaceSheet, variants: Record<string, string> = {}, isBalcony = false): RoomArea {
  const nodes = (isBalcony ? place.interior?.balcony : place.interior)?.nodes ?? [];
  return {
    kind: 'room',
    bounds: isBalcony ? BALCONY : roomBounds(place),
    obstacles: nodes.flatMap(({ id, x, z, block, variant }) =>
      block && isRound(block) && (variants[id] ?? variant) !== HIDDEN ? [{ x, z, radius: block.radius }] : [],
    ),
  };
}

/**
 * Creates a walker standing still; a trip starts by filling its `route`.
 */
export function createWalker(at: Point): Walker {
  return { at: { x: at.x, z: at.z }, route: [], stall: { goal: null, from: at, seconds: 0, nearest: 0, sinceNearest: 0 } };
}

function pushOutOfRectangle(spot: Point, { x, z, halfWidth, halfDepth }: Point & Rectangle): Point {
  const dx = spot.x - x;
  const dz = spot.z - z;
  const gapX = halfWidth + PLAYER_RADIUS - Math.abs(dx);
  const gapZ = halfDepth + PLAYER_RADIUS - Math.abs(dz);
  if (gapX <= 0 || gapZ <= 0) return spot;
  return gapX < gapZ ? { x: spot.x + Math.sign(dx) * gapX, z: spot.z } : { x: spot.x, z: spot.z + Math.sign(dz) * gapZ };
}

function meetsRectangle(from: Point, to: Point, { x, z, halfWidth, halfDepth }: Point & Rectangle): boolean {
  const halfX = (to.x - from.x) / 2;
  const halfZ = (to.z - from.z) / 2;
  const middleX = from.x + halfX - x;
  const middleZ = from.z + halfZ - z;
  const reachX = halfWidth + PLAYER_RADIUS - CONTACT_TOLERANCE;
  const reachZ = halfDepth + PLAYER_RADIUS - CONTACT_TOLERANCE;
  return (
    Math.abs(middleX) < reachX + Math.abs(halfX) &&
    Math.abs(middleZ) < reachZ + Math.abs(halfZ) &&
    Math.abs(halfX * middleZ - halfZ * middleX) < reachX * Math.abs(halfZ) + reachZ * Math.abs(halfX)
  );
}

/**
 * Tells whether the straight line between two points of the city never leaves the part of the carpet where the player can walk.
 */
export function staysOnCarpet(area: CityArea, from: Point, to: Point): boolean {
  const count = Math.max(1, Math.ceil(distanceBetween(from, to) / CARPET_CHECK_SPACING));
  return Array.from({ length: count + 1 }, (_, index) => index / count).every((share) =>
    isOnCarpet(area, { x: from.x + (to.x - from.x) * share, z: from.z + (to.z - from.z) * share }),
  );
}

/**
 * Tells whether the player can walk straight between two points of the city without meeting a rectangle or leaving the carpet; round obstacles do not count, because the player slides around them.
 */
export function isWayClear(area: CityArea, from: Point, to: Point): boolean {
  return !area.obstacles.some((obstacle) => !isRound(obstacle) && meetsRectangle(from, to, obstacle)) && staysOnCarpet(area, from, to);
}

function slideAround(spot: Point, center: Point, limit: number, move: Point, step: number, touchesBackWall: boolean): Point {
  const dx = spot.x - center.x;
  const dz = spot.z - center.z;
  const isDeadEnd = touchesBackWall && dz < 0;
  if (isDeadEnd && Math.abs(dx) < limit) return { x: center.x + (dx < 0 ? -limit : limit), z: spot.z + step * SLIDE };
  const distance = Math.hypot(dx, dz) || 0.01;
  if (distance >= limit) return spot;
  const side = dx * move.z < dz * move.x ? -1 : 1;
  const slide = (side * step * SLIDE) / distance;
  return { x: center.x + (dx / distance) * limit - dz * slide, z: center.z + (dz / distance) * limit + dx * slide };
}

type CarpetPiece = CityArea['pieces'][number];

const isOnPiece = ({ anchor, outline }: CarpetPiece, point: Point, scale = OUTLINE_SCALE) => isInside(outline, toLocal(anchor, point), scale);

function isOnSeam(pieces: CarpetPiece[], joined: CarpetPiece, point: Point): boolean {
  const { x, z } = toLocal(joined.anchor, point);
  if (Math.abs(x) >= SEAM_REACH || !isInside(joined.outline, { x: x + SEAM_REACH, z }, OUTLINE_SCALE)) return false;
  const across = toWorld(joined.anchor, { x: x - SEAM_REACH, z });
  return pieces.some((piece) => piece !== joined && isOnPiece(piece, across)) && pieces.some((piece) => isOnPiece(piece, point, 1));
}

function isOnCarpet({ pieces }: CityArea, point: Point): boolean {
  return pieces.some((piece) => isOnPiece(piece, point)) || pieces.some((piece) => isOnSeam(pieces, piece, point));
}

function covers(obstacle: Point & Block, { x, z }: Point): boolean {
  const reach = PLAYER_RADIUS - CONTACT_TOLERANCE;
  const dx = Math.abs(x - obstacle.x);
  const dz = Math.abs(z - obstacle.z);
  return isRound(obstacle) ? Math.hypot(dx, dz) < obstacle.radius + reach : dx < obstacle.halfWidth + reach && dz < obstacle.halfDepth + reach;
}

/**
 * Tells whether the player can stand on a point without touching an obstacle.
 */
export function isUncovered({ obstacles }: CityArea | RoomArea, point: Point): boolean {
  return !obstacles.some((obstacle) => covers(obstacle, point));
}

function isFreeInRoom({ bounds: { minX, maxX, minZ, maxZ }, obstacles }: RoomArea, point: Point): boolean {
  const isBetweenWalls = point.x >= minX && point.x <= maxX && point.z >= minZ && point.z <= maxZ;
  return isBetweenWalls && obstacles.every((obstacle) => distanceBetween(point, obstacle) >= obstacle.radius - CONTACT_TOLERANCE);
}

/**
 * Returns the point itself when the player can be there, otherwise the nearest free point of the carpet or of the room, searched in rings. An obstacle can appear on the player when the look of the city changes, or when a room is furnished in another way after a save.
 */
export function findFreePoint(area: CityArea | RoomArea, point: Point): Point {
  const isFree = (candidate: Point) =>
    area.kind === 'room' ? isFreeInRoom(area, candidate) : isUncovered(area, candidate) && isOnCarpet(area, candidate);
  if (isFree(point)) return point;
  for (let index = 0; index < SEARCH_RINGS * SEARCH_DIRECTIONS; index++) {
    const distance = (Math.floor(index / SEARCH_DIRECTIONS) + 1) * SEARCH_SPACING;
    const angle = (index * 2 * Math.PI) / SEARCH_DIRECTIONS;
    const candidate = { x: point.x + Math.cos(angle) * distance, z: point.z + Math.sin(angle) * distance };
    if (isFree(candidate)) return candidate;
  }
  return point;
}

function moveInCity(area: CityArea, from: Point, wanted: Point): Point {
  let spot = wanted;
  for (const obstacle of area.obstacles) if (!isRound(obstacle)) spot = pushOutOfRectangle(spot, obstacle);
  const move = { x: spot.x - from.x, z: spot.z - from.z };
  const step = Math.hypot(move.x, move.z);
  for (const obstacle of area.obstacles) {
    if (isRound(obstacle)) spot = slideAround(spot, obstacle, obstacle.radius + PLAYER_RADIUS, move, step, false);
  }
  const candidates = [spot, { x: spot.x, z: from.z }, { x: from.x, z: spot.z }];
  return candidates.find((candidate) => isOnCarpet(area, candidate)) ?? from;
}

function keepInside({ minX, maxX, minZ, maxZ }: Bounds, { x, z }: Point): Point {
  return { x: clamp(x, minX, maxX), z: clamp(z, minZ, maxZ) };
}

function moveInRoom({ bounds, obstacles }: RoomArea, from: Point, wanted: Point, step: number): Point {
  let spot = keepInside(bounds, wanted);
  const move = { x: spot.x - from.x, z: spot.z - from.z };
  for (const obstacle of obstacles) {
    const touchesBackWall = obstacle.z - obstacle.radius < bounds.minZ;
    spot = slideAround(spot, obstacle, obstacle.radius, move, step, touchesBackWall);
  }
  return keepInside(bounds, spot);
}

function advance(area: CityArea | RoomArea, from: Point, direction: Point, step: number): Point {
  const length = Math.hypot(direction.x, direction.z);
  const wanted = { x: from.x + (direction.x / length) * step, z: from.z + (direction.z / length) * step };
  return area.kind === 'city' ? moveInCity(area, from, wanted) : moveInRoom(area, from, wanted, step);
}

function watchStall(stall: Walker['stall'], at: Point, goal: Point, speed: number, seconds: number): { stall: Walker['stall']; isStalled: boolean } {
  const distance = distanceBetween(at, goal);
  const isSameGoal = stall.goal?.x === goal.x && stall.goal.z === goal.z;
  const current = isSameGoal ? stall : { goal, from: at, seconds: 0, nearest: distance, sinceNearest: 0 };
  const isNearer = distance < current.nearest - MIN_PROGRESS;
  const nearest = isNearer ? distance : current.nearest;
  const sinceNearest = isNearer ? 0 : current.sinceNearest + seconds;
  const windowSeconds = current.seconds + seconds;
  const isWindowOver = windowSeconds >= STALL_WINDOW_SECONDS;
  const isStanding = isWindowOver && distanceBetween(at, current.from) < windowSeconds * speed * MIN_WINDOW_SHARE;
  return {
    stall: { goal, from: isWindowOver ? at : current.from, seconds: isWindowOver ? 0 : windowSeconds, nearest, sinceNearest },
    isStalled: isStanding || sinceNearest > MAX_SECONDS_WITHOUT_PROGRESS,
  };
}

/**
 * Moves the walker by one frame: a direction cancels the trip, otherwise the walker follows its `route` until it arrives or stalls.
 */
export function stepWalker(
  walker: Walker,
  { direction, speed }: { direction: Point | null; speed: number },
  area: CityArea | RoomArea,
  dt: number,
): WalkerStep {
  const seconds = Math.min(dt, MAX_FRAME_SECONDS);
  if (direction && (direction.x !== 0 || direction.z !== 0)) {
    const at = advance(area, walker.at, direction, seconds * speed);
    return { walker: createWalker(at), moved: distanceBetween(walker.at, at), ended: null };
  }

  let reached = 0;
  while (reached < walker.route.length - 1 && distanceBetween(walker.at, walker.route[reached]) < WAYPOINT_REACH) reached++;
  const route = walker.route.slice(reached);
  if (route.length === 0) return { walker, moved: 0, ended: null };

  const [goal] = route;
  const endTrip = (at: Point, moved: number): WalkerStep => ({
    walker: createWalker(at),
    moved,
    ended: distanceBetween(at, route[route.length - 1]) < TARGET_REACH ? 'arrived' : 'stalled',
  });
  const remaining = distanceBetween(walker.at, goal);
  if (remaining <= ON_TARGET) return endTrip(walker.at, 0);

  const step = Math.min(remaining, seconds * speed);
  const at = advance(area, walker.at, { x: goal.x - walker.at.x, z: goal.z - walker.at.z }, step);
  const moved = distanceBetween(walker.at, at);
  const { stall, isStalled } = watchStall(walker.stall, at, goal, speed, seconds);
  if (moved < step * MIN_STEP_SHARE || isStalled) return endTrip(at, moved);
  return { walker: { at, route, stall }, moved, ended: null };
}
