import { toLocal, toWorld } from './geometry';
import { openPieces } from './movement';
import { rollStatus } from './rules';
import type { Catalog, PieceSheet, ShapeName, Spot, StorySheet, Time } from './sheets';
import { frontOfPerson, visitNode, visitPlace } from './spots';
import type { GameState } from './state';
import { openScenes, requiredTime, residentSpot, sceneOf, type StoryScene } from './story';

interface BaseSign {
  object: ShapeName;
  spot: Spot;
  isFollowed: boolean;
  needs: Time | null;
}

export type StorySign = BaseSign & { kind: 'story'; story: string };
export type RollSign = BaseSign & { kind: 'roll'; piece: string };
export type Sign = StorySign | RollSign;

const IN_FRONT_OF_ROLL = { x: -3, z: 0 };

/**
 * Returns the time of day that a story needs and that is not the present one, or null when it can go on now.
 */
export function missingTime(state: GameState, catalog: Catalog, story: string): Time | null {
  const time = requiredTime(state, catalog, story);
  return time === state.time ? null : time;
}

function homeFront(catalog: Catalog, home: string): Spot | null {
  if (Object.hasOwn(catalog.places, home)) return visitPlace(catalog.places[home]).front;
  for (const { id, nodes } of Object.values(catalog.pieces)) {
    const node = nodes.find((candidate) => candidate.id === home);
    if (node) return visitNode(id, node)?.front ?? null;
  }
  return null;
}

function residentSignSpot(state: GameState, catalog: Catalog, { step, isStarted }: StoryScene, resident: string): Spot {
  const sheet = catalog.residents[resident];
  const movedTo = isStarted ? step.cast?.find((actor) => actor.resident === resident)?.at : undefined;
  const at = movedTo ?? residentSpot(sheet, state, catalog) ?? sheet.at;
  const isAtHome = at.area === sheet.home;
  return (movedTo || isAtHome || sheet.home === null ? null : homeFront(catalog, sheet.home)) ?? frontOfPerson(at);
}

function storySignSpot(state: GameState, catalog: Catalog, scene: StoryScene, { leader, signAt }: StorySheet): Spot | null {
  const { step, isStarted } = scene;
  const awaited = 'resident' in step ? step.resident : null;
  if (isStarted && !awaited) return null;
  if (signAt && (!isStarted || awaited === leader)) return signAt;
  return residentSignSpot(state, catalog, scene, isStarted && awaited ? awaited : leader);
}

function rollFront({ anchor }: PieceSheet, state: GameState, catalog: Catalog): Spot {
  const [piece] = openPieces(catalog, state.unrolled);
  return { area: piece.id, ...toLocal(piece.anchor, toWorld(anchor, IN_FRONT_OF_ROLL)) };
}

/**
 * Returns the followed story when it has something to play now, otherwise the first one that has, or null.
 */
export function followedStory(state: GameState, catalog: Catalog): string | null {
  return openScenes(state, catalog)[0]?.story ?? null;
}

/**
 * Returns the signs to show over the city and the rooms: one for each story with a chapter to begin or with a resident who waits for the player, and one for each piece ready to unroll. The steps where something must be found, used or put in order have none: the sign never tells where a thing is.
 * The sign of a chapter to begin, or of the leader of the story who waits, is at `signAt`; the others are at the home of the resident, or at the resident when they have no home, are inside it or the step has moved them.
 * `spot` is where the player stops, and `needs` is the time of day to change to, or null when the present one is right.
 */
export function visibleSigns(state: GameState, catalog: Catalog): Sign[] {
  const followed = followedStory(state, catalog);
  const signs = Object.values(catalog.stories).flatMap((sheet): Sign[] => {
    const scene = sceneOf(state, catalog, sheet.id);
    const spot = scene && storySignSpot(state, catalog, scene, sheet);
    if (!spot) return [];
    const { id: story, signObject: object } = sheet;
    return [{ kind: 'story', story, object, spot, isFollowed: story === followed, needs: missingTime(state, catalog, story) }];
  });
  const rolls = Object.values(catalog.pieces)
    .filter(({ id }) => rollStatus(state, catalog, id) === 'ready')
    .map((sheet): Sign => ({ kind: 'roll', piece: sheet.id, object: 'roll', spot: rollFront(sheet, state, catalog), isFollowed: false, needs: null }));
  return [...signs, ...rolls];
}
