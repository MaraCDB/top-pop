import { findZone } from './areas';
import { isEveryPieceOpen, openPieces } from './movement';
import type { Catalog, Chapter, Condition, StorySheet } from './sheets';
import type { GameState, StoryProgress } from './state';

export type Help = { resident: string } | { roll: string };

const MAX_STARS = 3;

/**
 * Returns the progress of a story, or the initial one when the player has not begun it.
 */
export function progressOf(state: GameState, story: string): StoryProgress {
  return state.stories[story] ?? { done: [], step: null, hint: 1, choices: {} };
}

function residentStories(catalog: Catalog): StorySheet[] {
  return Object.values(catalog.stories).filter(({ kind }) => kind === 'resident');
}

function countDone(state: GameState, stories: StorySheet[]): number {
  return stories.reduce((total, { id, chapters }) => {
    const { done } = progressOf(state, id);
    return total + chapters.filter((chapter) => done.includes(chapter.id)).length;
  }, 0);
}

/**
 * Returns the stars of a resident: the finished chapters of the story they lead, without the finale and the special days. A resident without a story has none.
 */
export function starsOf(state: GameState, catalog: Catalog, resident: string): 0 | 1 | 2 | 3 {
  const stories = residentStories(catalog).filter(({ leader }) => leader === resident);
  return Math.min(countDone(state, stories), MAX_STARS) as 0 | 1 | 2 | 3;
}

/**
 * Returns the level of the city: all the finished chapters of the residents' stories, without the finale and the special days.
 */
export function cityLevel(state: GameState, catalog: Catalog): number {
  return countDone(state, residentStories(catalog));
}

function isPieceOpen(state: GameState, catalog: Catalog, piece: string): boolean {
  return openPieces(catalog, state.unrolled).some(({ id }) => id === piece);
}

/**
 * Tells whether every part of a condition is met; an empty condition always is.
 */
export function isMet(state: GameState, catalog: Catalog, { cityLevel: level = 0, stars = {}, unrolled }: Condition): boolean {
  return (
    cityLevel(state, catalog) >= level &&
    Object.entries(stars).every(([resident, atLeast]) => starsOf(state, catalog, resident) >= atLeast) &&
    (unrolled === undefined || isPieceOpen(state, catalog, unrolled))
  );
}

/**
 * Tells whether the player can be in an area: a piece that is open, or a place whose condition is met in an open piece, with its room and its balcony.
 */
export function isAreaOpen(state: GameState, catalog: Catalog, area: string): boolean {
  const place = catalog.places[area] ?? findZone(area, catalog)?.place;
  return place ? isPieceOpen(state, catalog, place.at.area) && isMet(state, catalog, place.opens) : isPieceOpen(state, catalog, area);
}

/**
 * Returns the first chapter of a story that is not finished, even when its condition is not met yet, or undefined when the story is over.
 */
export function nextChapter(state: GameState, catalog: Catalog, story: string): Chapter | undefined {
  if (!Object.hasOwn(catalog.stories, story)) return undefined;
  const { done } = progressOf(state, story);
  return catalog.stories[story].chapters.find(({ id }) => !done.includes(id));
}

/**
 * Tells whether every chapter of a story is finished. A story with chapters still to write, marked with `isUnfinished`, is never over.
 */
export function isStoryOver(state: GameState, catalog: Catalog, story: string): boolean {
  return Object.hasOwn(catalog.stories, story) && !catalog.stories[story].isUnfinished && nextChapter(state, catalog, story) === undefined;
}

/**
 * Returns the chapter of a story that can be played now: the one in progress, or the next one when its condition is met.
 */
export function availableChapter(state: GameState, catalog: Catalog, story: string): Chapter | null {
  const chapter = nextChapter(state, catalog, story);
  if (!chapter) return null;
  return progressOf(state, story).step !== null || isMet(state, catalog, chapter.condition) ? chapter : null;
}

/**
 * Returns the state of a piece of carpet: still rolled up, ready for the player to unroll, or open.
 */
export function rollStatus(state: GameState, catalog: Catalog, piece: string): 'locked' | 'ready' | 'open' {
  if (isPieceOpen(state, catalog, piece)) return 'open';
  const sheet = catalog.pieces[piece];
  return sheet && isMet(state, catalog, sheet.opens) ? 'ready' : 'locked';
}

/**
 * Tells whether the roll of the piece still to be made waits to the north of the town: only when every piece of the catalog is open.
 */
export function isNextRollVisible({ unrolled }: GameState, catalog: Catalog): boolean {
  return isEveryPieceOpen(catalog, unrolled);
}

/**
 * Tells whether the roll of the piece still to be made has its padlock: only when a finale is over, because what comes next belongs to another part of the game.
 */
export function isNextRollLocked(state: GameState, catalog: Catalog): boolean {
  return Object.values(catalog.stories).some(({ id, kind }) => kind === 'finale' && isStoryOver(state, catalog, id));
}

/**
 * Opens a piece that is ready; in any other case it returns the same state.
 */
export function unrollPiece(state: GameState, catalog: Catalog, piece: string): GameState {
  return rollStatus(state, catalog, piece) === 'ready' ? { ...state, unrolled: [...state.unrolled, piece] } : state;
}

function findHelp(state: GameState, catalog: Catalog, condition: Condition, visited: Set<Condition>): Help | null {
  if (visited.has(condition)) return null;
  visited.add(condition);

  const { cityLevel: level = 0, stars = {}, unrolled } = condition;
  const isLevelMissing = cityLevel(state, catalog) < level;
  const stories = residentStories(catalog);
  const missingStars = stories.filter(({ leader }) => starsOf(state, catalog, leader) < (stars[leader] ?? 0));
  for (const { id, leader } of isLevelMissing ? [...missingStars, ...stories] : missingStars) {
    if (availableChapter(state, catalog, id)) return { resident: leader };
    const chapter = nextChapter(state, catalog, id);
    const help = chapter ? findHelp(state, catalog, chapter.condition, visited) : null;
    if (help) return help;
  }

  if (unrolled === undefined || !catalog.pieces[unrolled]) return null;
  const status = rollStatus(state, catalog, unrolled);
  if (status === 'ready') return { roll: unrolled };
  return status === 'locked' ? findHelp(state, catalog, catalog.pieces[unrolled].opens, visited) : null;
}

/**
 * Returns what the player can do now to bring a condition closer: help a resident or unroll a piece. It climbs the chain of the conditions that wait for each other.
 * It returns null when the condition is already met or nobody can help.
 */
export function nextHelp(state: GameState, catalog: Catalog, condition: Condition): Help | null {
  return findHelp(state, catalog, condition, new Set());
}
