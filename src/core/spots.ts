import { findZone, listZones, roomSize, type Zone } from './areas';
import { distanceBetween, toLocal, toWorld } from './geometry';
import { buildRoomArea, findFreePoint, NEXT_ROLL, openPieces, staysOnCarpet, type CityArea } from './movement';
import type { RoomPanel } from './names';
import { isAreaOpen, isNextRollVisible } from './rules';
import type { Anchor, Block, Catalog, GuestName, PieceSheet, PlaceSheet, Point, SceneNode, ShapeName, Spot } from './sheets';
import { newGame, type GameState } from './state';
import { finaleStarts, residentSpot, scenesInProgress, stepsInProgress } from './story';

export interface Visitable {
  kind: 'place' | 'friend-house' | 'fishing' | 'catches' | 'roll' | 'next-roll' | 'resident' | 'object' | 'node' | 'order';
  id: string;
  front: Spot;
  isNeeded?: true;
  leadsTo?: string;
  playsGame?: GuestName;
  changesLook?: true;
  opensPanel?: RoomPanel;
}

export interface Passage {
  front: Spot;
  landing: Spot;
}

export interface Actor {
  kind: 'resident' | 'object';
  id: string;
  at: Spot;
  shape?: ShapeName;
  isNeeded?: true;
  isTurned?: true;
}

const HIDDEN = 'hidden';
const CITY = 'city';
const STEP_BEFORE_FRONT = 1.5;
const STEP_BEFORE_PERSON = 1.4;
const STEP_BESIDE_PERSON = 1.7;
const STEP_BEFORE_FURNITURE = 0.3;
const VISIT_DISTANCE = 3.4;
const CLOSE_VISIT_DISTANCE = 2;
const DOORMAT_BEFORE_EDGE = 1.6;
const IN_FRONT_OF_ROLL = { x: -3, z: 0 };
const KIND_BY_SHAPE: Partial<Record<ShapeName, 'friend-house' | 'fishing' | 'catches'>> = {
  'friend-house': 'friend-house',
  'fishing-rod': 'fishing',
  'fishing-shop': 'catches',
};

/**
 * How near the doormat of a room the player goes back to the city.
 */
export const EXIT_REACH = 0.9;

/**
 * The size of the doormat of a room, which has `exitOf` in its middle.
 */
export const DOORMAT = { width: 2, depth: 1 };

/**
 * Returns the saved spot when the player can still be there, otherwise the starting spot: that happens with an unknown area, a place without an interior or still closed, a piece still rolled up or a point off the carpet. When an obstacle covers the spot, in the city or inside a place, returns the nearest free one. `variants` are the ones of the look in force: what they hide inside a place covers nothing.
 */
export function findSafeSpot(spot: Spot, state: GameState, catalog: Catalog, area: CityArea, variants: Record<string, string> = {}): Spot {
  const piece = openPieces(catalog, state.unrolled).find(({ id }) => id === spot.area);
  if (!piece) return canEnter(state, catalog, spot.area) ? findSafeSpotInside(spot, findZone(spot.area, catalog)!, variants) : newGame().where;
  const point = toWorld(piece.anchor, spot);
  if (!staysOnCarpet(area, point, point)) return newGame().where;
  const free = findFreePoint(area, point);
  return free === point ? spot : { area: piece.id, ...toLocal(piece.anchor, free) };
}

function findSafeSpotInside(spot: Spot, { place, isBalcony }: Zone, variants: Record<string, string>): Spot {
  const free = findFreePoint(buildRoomArea(place, variants, isBalcony), spot);
  return free === spot ? spot : { area: spot.area, ...free };
}

/**
 * Returns the ground a spot belongs to, which is `city` for every piece of carpet and the area itself for a room or a balcony, with the point in the coordinates of that ground.
 */
export function toGround({ area, x, z }: Spot, { pieces }: Catalog): { ground: string; point: Point } {
  return Object.hasOwn(pieces, area) ? { ground: CITY, point: toWorld(pieces[area].anchor, { x, z }) } : { ground: area, point: { x, z } };
}

/**
 * Tells whether the player can be inside a place now, in its room or on its balcony: it has an interior and its condition is met.
 */
export function canEnter(state: GameState, catalog: Catalog, area: string): boolean {
  return findZone(area, catalog) !== undefined && isAreaOpen(state, catalog, area);
}

/**
 * Returns the spot of a room where the player goes back to the city: the doormat, on the side of the room open to the player.
 */
export function exitOf(place: PlaceSheet): Spot {
  return { area: place.id, x: place.interior?.entry.x ?? 0, z: roomSize(place).depth - DOORMAT_BEFORE_EDGE };
}

function stepFrom({ x, z }: Point, offset: Point, anchor?: Anchor): Point {
  const turned = anchor ? toLocal({ x: 0, z: 0, angle: anchor.angle }, offset) : offset;
  return { x: x + turned.x, z: z + turned.z };
}

/**
 * Returns the point where the player stops in front of a building, in the coordinates of its piece. With the anchor of the piece the point is on the side of the city that faces the viewer, however the piece is turned.
 */
export function frontOf({ x, z, block }: Point & { block: Block }, anchor?: Anchor): Point {
  return stepFrom({ x, z }, { x: 0, z: ('radius' in block ? block.radius : block.halfDepth) + STEP_BEFORE_FRONT }, anchor);
}

/**
 * Returns the spot where the player stops in front of a piece still rolled up: on the starting piece, just before the edge where the roll waits.
 */
export function frontOfRoll({ anchor }: Pick<PieceSheet, 'anchor'>, catalog: Catalog): Spot {
  const [start] = openPieces(catalog, []);
  return { area: start.id, ...toLocal(start.anchor, toWorld(anchor, IN_FRONT_OF_ROLL)) };
}

/**
 * Returns the place as a thing to visit: the player stops at its door.
 */
export function visitPlace({ id, at, door }: PlaceSheet): Visitable {
  return { kind: 'place', id, front: { area: at.area, ...door } };
}

/**
 * Returns the point where the player stops near a resident: in front and to the left, so that the face of the resident stays in sight. A resident on a piece needs its anchor, one in a room has none.
 */
export function frontOfPerson(at: Spot, anchor?: Anchor): Spot {
  return { ...at, ...stepFrom(at, { x: -STEP_BESIDE_PERSON, z: STEP_BEFORE_PERSON }, anchor) };
}

/**
 * Returns the first passage on the way to an area, with the spot where the player takes it and the one where it ends: the door of a place, the stairs between a room and its balcony, or the way out to the city. It is null when the area is unknown or on the ground where the player already is.
 */
export function passageTo(area: string, where: Spot, catalog: Catalog): Passage | null {
  const [here, there] = [findZone(where.area, catalog), findZone(area, catalog)];
  if (!here) return there ? { front: visitPlace(there.place).front, landing: { area: there.place.id, ...there.place.interior!.entry } } : null;
  if (here.id === area || (!there && !Object.hasOwn(catalog.pieces, area))) return null;
  const [room, balcony] = listZones(here.place);
  if (here.isBalcony) return { front: frontOfStairs(here, room), landing: frontOfStairs(room, here) };
  if (balcony?.id === area) return { front: frontOfStairs(room, balcony), landing: { area, ...balcony.entry } };
  return { front: exitOf(here.place), landing: visitPlace(here.place).front };
}

/**
 * Returns where to go first to reach a spot: the spot itself on the ground where the player is, otherwise the first passage on the way.
 */
export function wayTo(spot: Spot, where: Spot, catalog: Catalog): Spot {
  if (toGround(spot, catalog).ground === toGround(where, catalog).ground) return spot;
  return passageTo(spot.area, where, catalog)?.front ?? spot;
}

/**
 * Tells whether the player can visit the nodes of a shape in the city without a story that needs them.
 */
export function isVisitedShape(shape: ShapeName): boolean {
  return KIND_BY_SHAPE[shape] !== undefined;
}

/**
 * Returns a friend's house, the fishing rod or the shop with the catches as a thing to visit, or null when it is hidden, and for a friend's house also when it is not solid or has nothing to say. The nodes of other shapes are never visited. `anchor` is the one of the piece.
 */
export function visitNode(area: string, node: SceneNode, anchor?: Anchor): Visitable | null {
  const kind = KIND_BY_SHAPE[node.shape];
  if (!kind || node.variant === HIDDEN) return null;
  if (kind === 'friend-house' && (!node.block || !node.lines)) return null;
  return { kind, id: node.id, front: visitUsableNode(area, false, false, node, anchor).front };
}

/**
 * Returns a node as a thing to visit: the player stops in front of it, nearer in a room or on a balcony than in the city. `anchor` is the one of the piece; a room and a balcony have none.
 */
export function visitUsableNode(area: string, isRoom: boolean, isNeeded: boolean, { id, x, z, block, leadsTo, playsGame, changesLook, opensPanel }: SceneNode, anchor?: Anchor): Visitable {
  const radius = block && 'radius' in block ? block.radius : 0;
  const front = isRoom || !block ? stepFrom({ x, z }, { x: 0, z: (radius || STEP_BEFORE_PERSON) + STEP_BEFORE_FURNITURE }, anchor) : frontOf({ x, z, block }, anchor);
  return { kind: 'node', id, front: { area, ...front }, ...(isNeeded && { isNeeded }), ...(leadsTo && { leadsTo }), ...(playsGame && { playsGame }), ...(changesLook && { changesLook: true as const }), ...(opensPanel && { opensPanel }) };
}

function frontOfStairs({ id, nodes, entry }: Zone, end: Zone): Spot {
  const stairs = nodes.find(({ leadsTo }) => leadsTo === end.id);
  return stairs ? visitUsableNode(id, true, false, stairs).front : { area: id, ...entry };
}

/**
 * Returns who and what stands on the ground now, in the open pieces and in the rooms: the residents who are around and the objects to find in the steps in progress. The ones a step needs are marked with `isNeeded`, the residents whom its `cast` turns with their back to the viewer with `isTurned`.
 */
export function listActors(catalog: Catalog, state: GameState): Actor[] {
  const steps = stepsInProgress(state, catalog);
  const cast = steps.flatMap((step) => step.cast ?? []);
  const residents = Object.values(catalog.residents).flatMap((resident): Actor[] => {
    const at = residentSpot(resident, state, catalog);
    if (!at) return [];
    const isAwaited = steps.some((step) => 'resident' in step && step.resident === resident.id);
    const isTurned = cast.find((member) => member.resident === resident.id)?.isTurned;
    return [{ kind: 'resident', id: resident.id, at, ...(isAwaited && { isNeeded: true }), ...(isTurned && { isTurned }) }];
  });
  const objects = steps.flatMap((step): Actor[] =>
    step.kind === 'find' ? [{ kind: 'object', id: step.object, at: step.at, shape: step.shape, isNeeded: true }] : [],
  );
  return [...residents, ...objects].filter(({ at }) => isAreaOpen(state, catalog, at.area));
}

function visitActor({ kind, id, at, isNeeded }: Actor, { pieces }: Catalog): Visitable {
  const front = kind === 'resident' ? frontOfPerson(at, pieces[at.area]?.anchor) : at;
  return { kind, id, front, ...(isNeeded && { isNeeded }) };
}

/**
 * Returns everything the player can visit now in the open pieces and in the rooms: places, friends' houses, the fishing rod and the shop with the catches, the rolls of the pieces still closed or, when none is left, the next roll, the residents who are around, the object to find, the node to use and the puzzle to try again in the steps in progress, and the node that starts a finale. In a room and on a balcony the nodes with a sentence, the doors, the stairs, the wardrobe and the things that open a guest game or a panel are always there. A roll has the id of its piece; a puzzle has the id of its story and stands at the guide of its step.
 * `variants` are the ones of the look in force: what they hide is left out, and what a step needs is marked with `isNeeded`.
 */
export function listVisitables(catalog: Catalog, state: GameState, variants: Record<string, string> = {}): Visitable[] {
  const places = Object.values(catalog.places);
  const used = new Set([
    ...stepsInProgress(state, catalog).flatMap((step) => (step.kind === 'use' ? [step.node] : [])),
    ...finaleStarts(state, catalog).map(({ node }) => node),
  ]);
  const withLook = <Item extends { id: string; variant?: string }>(items: Item[]) =>
    items.map((item) => ({ ...item, variant: variants[item.id] ?? item.variant })).filter(({ variant }) => variant !== HIDDEN);
  const open = openPieces(catalog, state.unrolled);
  const rolls = Object.values(catalog.pieces)
    .filter((piece) => !open.includes(piece))
    .map((piece): Visitable => ({ kind: 'roll', id: piece.id, front: frontOfRoll(piece, catalog) }));
  const nextRolls: Visitable[] = isNextRollVisible(state, catalog) ? [{ kind: 'next-roll', id: NEXT_ROLL.id, front: frontOfRoll(NEXT_ROLL, catalog) }] : [];
  const inPieces = open.flatMap((piece) => [
    ...withLook(places.filter(({ at }) => at.area === piece.id)).map(visitPlace),
    ...withLook(piece.nodes).flatMap((node) => (used.has(node.id) ? visitUsableNode(piece.id, false, true, node, piece.anchor) : (visitNode(piece.id, node, piece.anchor) ?? []))),
  ]);
  const inRooms = places
    .filter(({ id }) => isAreaOpen(state, catalog, id))
    .flatMap(listZones)
    .flatMap(({ id, nodes }) =>
      withLook(nodes).flatMap((node) => (used.has(node.id) || node.lines || node.leadsTo || node.playsGame || node.changesLook || node.opensPanel ? visitUsableNode(id, true, used.has(node.id), node) : [])),
    );
  const puzzles = scenesInProgress(state, catalog).flatMap(({ story, step }): Visitable[] =>
    step.kind === 'order' ? [{ kind: 'order', id: story, front: step.guide, isNeeded: true }] : [],
  );
  return [...inPieces, ...rolls, ...nextRolls, ...inRooms, ...listActors(catalog, state).map((actor) => visitActor(actor, catalog)), ...puzzles];
}

/**
 * Returns what the player can visit from where they are, or null when nothing is within reach: 3.4 units in the city, 2 in a room and for an object to find.
 * What a step in progress needs comes first; then the nearest front wins.
 */
export function nearestVisitable(spot: Spot, visitables: Visitable[], catalog: Catalog): Visitable | null {
  const player = toGround(spot, catalog);
  const [nearest] = visitables
    .flatMap((visitable) => {
      const { ground, point } = toGround(visitable.front, catalog);
      const reach = ground !== CITY || visitable.kind === 'object' ? CLOSE_VISIT_DISTANCE : VISIT_DISTANCE;
      const distance = distanceBetween(player.point, point);
      return ground === player.ground && distance <= reach ? [{ visitable, distance }] : [];
    })
    .sort((first, second) => Number(second.visitable.isNeeded ?? false) - Number(first.visitable.isNeeded ?? false) || first.distance - second.distance);
  return nearest?.visitable ?? null;
}
