import { listZones } from './areas';
import { availableChapter, isAreaOpen, nextChapter, nextHelp, progressOf, rollStatus, unrollPiece } from './rules';
import type { Catalog, SceneNode, Step } from './sheets';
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
 * Returns the action that completes a step of a story; for a choice it is the first answer.
 */
export function solvingAction(story: string, step: Step): StoryAction {
  switch (step.kind) {
    case 'talk':
      return { type: 'talk', story, resident: step.resident };
    case 'deliver':
      return { type: 'give', story, resident: step.resident };
    case 'find':
      return { type: 'take', object: step.object };
    case 'use':
      return { type: 'use', node: step.node };
    case 'choose':
      return { type: 'choose', story, option: step.options[0].id };
    case 'order':
      return { type: 'order', story, pieces: step.pieces.map(({ id }) => id) };
  }
}

const isChapterDone = (state: GameState, { story, chapter }: ChapterRef) => progressOf(state, story).done.includes(chapter);

function areaOfNode({ pieces, places }: Catalog, node: string): string | undefined {
  const holdsNode = (nodes: SceneNode[]) => nodes.some(({ id }) => id === node);
  const holder = Object.values(pieces).find(({ nodes }) => holdsNode(nodes)) ?? Object.values(places).flatMap(listZones).find(({ nodes }) => holdsNode(nodes));
  return holder?.id;
}

function actionArea(catalog: Catalog, step: Step): string | undefined {
  switch (step.kind) {
    case 'find':
      return step.at.area;
    case 'use':
      return areaOfNode(catalog, step.node);
    case 'order':
      return undefined;
    default: {
      const inCast = step.cast?.find(({ resident }) => resident === step.resident);
      return (inCast ?? catalog.residents[step.resident])?.at.area;
    }
  }
}

function playStep(state: GameState, catalog: Catalog, story: string): GameState {
  const step = currentStep(state, catalog, story);
  if (!step) return advanceStory(state, catalog, { type: 'start', story }).state;
  const areas = [step.guide.area, actionArea(catalog, step) ?? step.guide.area];
  if (!areas.every((area) => isAreaOpen(state, catalog, area))) return state;
  const time = helpTarget(state, catalog, story)?.time ?? state.time;
  const ready = { ...advanceStory(state, catalog, { type: 'follow', story }).state, time };
  const played = advanceStory(ready, catalog, solvingAction(story, step)).state;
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
 * It throws when the point cannot be reached, also because the step is not in the chapter or is already behind.
 */
export function playUntil(catalog: Catalog, state: GameState, target: ChapterRef & { step?: string }): GameState {
  if (isChapterDone(state, target)) return state;

  const isAtStep = (reached: GameState) =>
    nextChapter(reached, catalog, target.story)?.id === target.chapter && currentStep(reached, catalog, target.story)?.id === target.step;
  const isThere = (reached: GameState) => (target.step === undefined ? isChapterDone(reached, target) : isAtStep(reached));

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
 * Returns the steps that cannot be played when their turn comes in at least one order, for every kind of story: the place, the resident or the object is in a closed area, or the resident is away. `isStarted` is false when the condition of the chapter never comes true.
 * Each chapter is played without interruption, so a step that has to wait for another story counts as blocked.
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
