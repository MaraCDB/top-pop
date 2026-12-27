import { availableChapter, isAreaOpen, nextChapter, nextHelp, progressOf, rollStatus, unrollPiece } from './rules';
import type { Catalog, Step } from './sheets';
import { newGame, type GameState } from './state';
import { advanceStory, currentStep, helpTarget, type StoryAction } from './story';

export interface ChapterRef {
  story: string;
  chapter: string;
}

export interface BlockedStep extends ChapterRef {
  step: string;
  isStarted: boolean;
}

interface Milestone {
  state: GameState;
  moves: { chapter: ChapterRef; next: Milestone }[];
}

/**
 * Returns the action that completes a step; for a choice it is the first answer.
 */
export function solvingAction(step: Step): StoryAction {
  switch (step.kind) {
    case 'talk':
      return { type: 'talk', resident: step.resident };
    case 'deliver':
      return { type: 'give', resident: step.resident };
    case 'find':
      return { type: 'take', object: step.object };
    case 'use':
      return { type: 'use', node: step.node };
    case 'choose':
      return { type: 'choose', option: step.options[0].id };
    case 'order':
      return { type: 'order', pieces: step.pieces.map(({ id }) => id) };
  }
}

const isChapterDone = (state: GameState, { story, chapter }: ChapterRef) => progressOf(state, story).done.includes(chapter);

function playStep(state: GameState, catalog: Catalog, story: string): GameState {
  const step = currentStep(state, catalog, story);
  if (!step) return advanceStory(state, catalog, { type: 'start', story }).state;
  const areas = step.kind === 'find' ? [step.guide.area, step.at.area] : [step.guide.area];
  if (!areas.every((area) => isAreaOpen(state, catalog, area))) return state;
  const time = helpTarget(state, catalog, story)?.time ?? state.time;
  const ready = { ...advanceStory(state, catalog, { type: 'follow', story }).state, time };
  const played = advanceStory(ready, catalog, solvingAction(step)).state;
  return played === ready ? state : played;
}

function playWhilePossible(state: GameState, play: (state: GameState) => GameState, isThere: (state: GameState) => boolean): GameState {
  let reached = state;
  while (!isThere(reached)) {
    const next = play(reached);
    if (next === reached) break;
    reached = next;
  }
  return reached;
}

/**
 * Plays from a state to a point of a story and returns the state reached there, playing first the other stories and unrolling the pieces that the point waits for.
 * With `step` it stops when that step begins, without it when the chapter is finished. A chapter already finished gives back the same state.
 * It throws when the point cannot be reached.
 */
export function playUntil(catalog: Catalog, state: GameState, target: ChapterRef & { step?: string }): GameState {
  const isThere = (reached: GameState) =>
    isChapterDone(reached, target) || (target.step !== undefined && currentStep(reached, catalog, target.story)?.id === target.step);

  function playTowards(reached: GameState): GameState {
    if (availableChapter(reached, catalog, target.story)) return playStep(reached, catalog, target.story);
    const help = nextHelp(reached, catalog, nextChapter(reached, catalog, target.story)?.condition ?? {});
    if (!help) return reached;
    if ('roll' in help) return unrollPiece(reached, catalog, help.roll);
    const helped = Object.values(catalog.stories).find(({ kind, leader }) => kind === 'resident' && leader === help.resident)!;
    return playStep(reached, catalog, helped.id);
  }

  const end = playWhilePossible(state, playTowards, isThere);
  if (!isThere(end)) throw new Error(`Cannot reach ${[target.story, target.chapter, target.step].filter(Boolean).join('/')}`);
  return end;
}

function unrollReadyPieces(state: GameState, catalog: Catalog): GameState {
  const unrollNext = (current: GameState) => {
    const ready = Object.keys(catalog.pieces).find((piece) => rollStatus(current, catalog, piece) === 'ready');
    return ready === undefined ? current : unrollPiece(current, catalog, ready);
  };
  return playWhilePossible(state, unrollNext, () => false);
}

function exploreOrders(catalog: Catalog): Milestone[] {
  const milestones = new Map<string, Milestone>();
  const stories = Object.values(catalog.stories)
    .filter(({ kind }) => kind === 'resident')
    .map(({ id }) => id);

  function visit(played: GameState): Milestone {
    const state = unrollReadyPieces(played, catalog);
    const key = stories.map((story) => progressOf(state, story).done.length).join();
    const known = milestones.get(key);
    if (known) return known;
    const milestone: Milestone = { state, moves: [] };
    milestones.set(key, milestone);
    for (const story of stories) {
      const available = availableChapter(state, catalog, story);
      if (!available) continue;
      const chapter = { story, chapter: available.id };
      const isDone = (reached: GameState) => isChapterDone(reached, chapter);
      const end = playWhilePossible(state, (reached) => playStep(reached, catalog, story), isDone);
      if (isDone(end)) milestone.moves.push({ chapter, next: visit(end) });
    }
    return milestone;
  }

  visit(newGame());
  return [...milestones.values()];
}

/**
 * Returns every order in which the chapters of the residents can be played from a new game, unrolling each piece as soon as it is ready. The finale and the special days are left out.
 * A chapter that cannot be finished is missing from the orders: `findBlockedSteps` tells where it stops.
 */
export function allOrders(catalog: Catalog): ChapterRef[][] {
  const ordersFrom = ({ moves }: Milestone): ChapterRef[][] =>
    moves.length === 0 ? [[]] : moves.flatMap(({ chapter, next }) => ordersFrom(next).map((order) => [chapter, ...order]));
  return ordersFrom(exploreOrders(catalog)[0]);
}

/**
 * Returns the steps where a story stops for good in at least one of the orders of `allOrders`, for every kind of story. `isStarted` is false when the condition of the chapter never comes true.
 * It plays each reachable point once, not once for each order, so that the sheet check stays fast when the stories grow.
 */
export function findBlockedSteps(catalog: Catalog): BlockedStep[] {
  const blocked = new Map<string, BlockedStep>();
  for (const { state, moves } of exploreOrders(catalog)) {
    for (const story of Object.keys(catalog.stories)) {
      const playOn = (reached: GameState) => unrollReadyPieces(playStep(reached, catalog, story), catalog);
      const end = playWhilePossible(state, playOn, () => false);
      const chapter = nextChapter(end, catalog, story);
      const step = currentStep(end, catalog, story);
      if (chapter && (step || moves.length === 0)) {
        const stop = { story, chapter: chapter.id, step: (step ?? chapter.steps[0]).id, isStarted: step !== null };
        blocked.set(`${story}/${stop.step}`, stop);
      }
    }
  }
  return [...blocked.values()];
}
