import { findZone } from './areas';
import { rollStatus } from './rules';
import type { Catalog, ShapeName, Spot, StorySheet, Time } from './sheets';
import { frontOfRoll, visitNode, visitPlace } from './spots';
import type { GameState } from './state';
import { openScenes, requiredTime, residentSpot, sceneOf, type StoryScene } from './story';

interface BaseSign {
  object: ShapeName;
  spot: Spot;
  isFollowed: boolean;
  needs: Time | null;
}

export type StorySign = BaseSign & { kind: 'story'; story: string; resident: string };
export type RollSign = BaseSign & { kind: 'roll'; piece: string };
export type Sign = StorySign | RollSign;

/**
 * Returns the time of day that a story needs and that is not the present one, or null when it can go on now.
 */
export function missingTime(state: GameState, catalog: Catalog, story: string): Time | null {
  const time = requiredTime(state, catalog, story);
  return time === state.time ? null : time;
}

function homeFront(catalog: Catalog, home: string): Spot | null {
  if (Object.hasOwn(catalog.places, home)) return visitPlace(catalog.places[home]).front;
  for (const { id, anchor, nodes } of Object.values(catalog.pieces)) {
    const node = nodes.find((candidate) => candidate.id === home);
    if (node) return visitNode(id, node, anchor)?.front ?? null;
  }
  return null;
}

function residentSignSpot(state: GameState, catalog: Catalog, { step, isStarted }: StoryScene, resident: string): Spot {
  const sheet = catalog.residents[resident];
  const movedTo = isStarted ? step.cast?.find((actor) => actor.resident === resident)?.at : undefined;
  const at = movedTo ?? residentSpot(sheet, state, catalog) ?? sheet.at;
  const isAtHome = (findZone(at.area, catalog)?.place.id ?? at.area) === sheet.home;
  return (movedTo || isAtHome || sheet.home === null ? null : homeFront(catalog, sheet.home)) ?? at;
}

function residentWhoWaits({ step, isStarted }: StoryScene, { leader }: StorySheet): string | null {
  if (!isStarted) return leader;
  return 'resident' in step ? step.resident : null;
}

function storySignSpot(state: GameState, catalog: Catalog, scene: StoryScene, resident: string, { leader, signAt }: StorySheet): Spot {
  return signAt && resident === leader ? signAt : residentSignSpot(state, catalog, scene, resident);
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
 * Only one sign is followed: the one of the followed story or, when no story has something to play now, the first roll that is ready.
 * `resident` is who waits for the player, the leader for a chapter to begin. `spot` is where the sign hangs, over the resident, the door or the roll, and `needs` is the time of day to change to, or null when the present one is right.
 */
export function visibleSigns(state: GameState, catalog: Catalog): Sign[] {
  const followed = followedStory(state, catalog);
  const signs = Object.values(catalog.stories).flatMap((sheet): Sign[] => {
    const scene = sceneOf(state, catalog, sheet.id);
    const resident = scene && residentWhoWaits(scene, sheet);
    if (!resident) return [];
    const { id: story, signObject: object } = sheet;
    const spot = storySignSpot(state, catalog, scene, resident, sheet);
    return [{ kind: 'story', story, resident, object, spot, isFollowed: story === followed, needs: missingTime(state, catalog, story) }];
  });
  const rolls = Object.values(catalog.pieces)
    .filter(({ id }) => rollStatus(state, catalog, id) === 'ready')
    .map((sheet, index): Sign => ({ kind: 'roll', piece: sheet.id, object: 'roll', spot: frontOfRoll(sheet, catalog), isFollowed: followed === null && index === 0, needs: null }));
  return [...signs, ...rolls];
}
