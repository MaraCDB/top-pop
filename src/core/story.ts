import { availableChapter, isStoryOver, progressOf, rollStatus } from './rules';
import type { Catalog, Change, Chapter, ResidentSheet, Spot, Step, Time } from './sheets';
import type { GameState, StoryProgress } from './state';

export type StoryAction =
  | { type: 'start' | 'follow' | 'moreHelp'; story: string }
  | { type: 'talk' | 'give'; story: string; resident: string }
  | { type: 'take'; object: string }
  | { type: 'use'; node: string }
  | { type: 'choose'; story: string; option: string }
  | { type: 'order'; story: string; pieces: string[] };

export type GameEvent =
  | { type: 'chapterStarted' | 'stepDone' | 'chapterDone' | 'storyDone'; story: string; id: string }
  | { type: 'reward'; item: string }
  | { type: 'wrongOrder'; story: string }
  | { type: 'rollReady'; piece: string };

type StepAction = Exclude<StoryAction, { type: 'start' | 'follow' | 'moreHelp' }>;

interface StoryResult {
  state: GameState;
  events: GameEvent[];
}

export interface StoryScene {
  story: string;
  chapter: Chapter;
  step: Step;
  isStarted: boolean;
}

/**
 * Returns the chapter that a story can play now with its step in progress, or null when there is none. Before the chapter starts `isStarted` is false and the step is the first one.
 */
export function sceneOf(state: GameState, catalog: Catalog, story: string): StoryScene | null {
  const chapter = availableChapter(state, catalog, story);
  if (!chapter || chapter.steps.length === 0) return null;
  const { step: savedStep } = progressOf(state, story);
  const step = chapter.steps.find(({ id }) => id === savedStep) ?? chapter.steps[0];
  return { story, chapter, step, isStarted: savedStep !== null };
}

/**
 * Returns the only time of day when a resident is around, or null when they always are.
 */
export function residentTime(catalog: Catalog, resident: string): Time | null {
  const presence = catalog.residents[resident]?.presence ?? 'always';
  return presence === 'always' ? null : presence;
}

function sceneTime(catalog: Catalog, { chapter, step }: Pick<StoryScene, 'chapter' | 'step'>): Time | null {
  return step.time ?? chapter.time ?? ('resident' in step ? residentTime(catalog, step.resident) : null);
}

/**
 * Returns the step in progress, or null when no chapter of the story is in progress. When the saved step is no longer in the sheet the chapter starts again from its first step.
 */
export function currentStep(state: GameState, catalog: Catalog, story: string): Step | null {
  const scene = sceneOf(state, catalog, story);
  return scene?.isStarted ? scene.step : null;
}

/**
 * Returns the time of day that the story needs now, or null when any will do: the one of the step, then of the chapter, then the one when the resident of the step is around.
 * Before an available chapter starts it looks at its first step.
 */
export function requiredTime(state: GameState, catalog: Catalog, story: string): Time | null {
  const scene = sceneOf(state, catalog, story);
  return scene && sceneTime(catalog, scene);
}

/**
 * Returns where "take me there" leads and the time of day it needs, or null when the story has nothing to play now. Before an available chapter starts it leads to its first step.
 */
export function helpTarget(state: GameState, catalog: Catalog, story: string): { time: Time | null; spot: Spot } | null {
  const scene = sceneOf(state, catalog, story);
  return scene && { time: sceneTime(catalog, scene), spot: scene.step.guide };
}

/**
 * Returns what every story can play now, started or not: the followed story comes first.
 */
export function openScenes(state: GameState, catalog: Catalog): StoryScene[] {
  const stories = Object.keys(catalog.stories);
  const followedFirst = state.followed === null ? stories : [...new Set([state.followed, ...stories])];
  return followedFirst.flatMap((story) => sceneOf(state, catalog, story) ?? []);
}

/**
 * Returns the chapters the player is playing now, each with its step: the followed story comes first.
 */
export function scenesInProgress(state: GameState, catalog: Catalog): StoryScene[] {
  return openScenes(state, catalog).filter(({ isStarted }) => isStarted);
}

/**
 * Returns the steps the player is playing now, one for each chapter in progress: the followed story comes first.
 */
export function stepsInProgress(state: GameState, catalog: Catalog): Step[] {
  return scenesInProgress(state, catalog).map(({ step }) => step);
}

/**
 * Returns the finales that can begin now and are not started, each with the node that starts it: the one of the first `use` step of its chapter.
 */
export function finaleStarts(state: GameState, catalog: Catalog): { story: string; node: string }[] {
  return openScenes(state, catalog).flatMap(({ story, chapter, isStarted }) => {
    if (isStarted || catalog.stories[story].kind !== 'finale') return [];
    const step = chapter.steps.find(({ kind }) => kind === 'use');
    return step?.kind === 'use' ? [{ story, node: step.node }] : [];
  });
}

/**
 * Returns where a resident is now, or null when they are not around. The `cast` of a step in progress, in any story, gives them a place of its own; otherwise they stand in their usual place.
 * There they are at their time of day, or at any time when the `cast` of a chapter in progress names them. A resident who is only in the stories also needs a step or a `cast` that names them.
 */
export function residentSpot(resident: ResidentSheet, state: GameState, catalog: Catalog): Spot | null {
  const { id, at, presence, onlyInStory } = resident;
  const scenes = scenesInProgress(state, catalog);
  const member = scenes.flatMap(({ step }) => step.cast ?? []).find((actor) => actor.resident === id);
  if (member) return member.at;
  if (scenes.some(({ chapter }) => chapter.cast?.includes(id))) return at;
  const isCalled = !onlyInStory || scenes.some(({ step }) => 'resident' in step && step.resident === id);
  return isCalled && (presence === 'always' || presence === state.time) ? at : null;
}

/**
 * Tells whether a resident is around now.
 */
export function isPresent(resident: ResidentSheet, state: GameState, catalog: Catalog): boolean {
  return residentSpot(resident, state, catalog) !== null;
}

function canAnswer(state: GameState, catalog: Catalog, resident: string): boolean {
  const sheet = catalog.residents[resident];
  return !sheet || isPresent(sheet, state, catalog);
}

function isServedBy(state: GameState, catalog: Catalog, step: Step, action: StepAction): boolean {
  switch (step.kind) {
    case 'talk':
      return action.type === 'talk' && action.resident === step.resident && canAnswer(state, catalog, step.resident);
    case 'deliver':
      return action.type === 'give' && action.resident === step.resident && canAnswer(state, catalog, step.resident);
    case 'find':
      return action.type === 'take' && action.object === step.object;
    case 'use':
      return action.type === 'use' && action.node === step.node;
    case 'choose':
      return action.type === 'choose' && step.options.some(({ id }) => id === action.option) && canAnswer(state, catalog, step.resident);
    case 'order':
      return action.type === 'order' && action.pieces.every((piece) => step.pieces.some(({ id }) => id === piece));
  }
}

function isWrongOrder(step: Step, action: StepAction): boolean {
  return (
    step.kind === 'order' &&
    action.type === 'order' &&
    (action.pieces.length !== step.pieces.length || step.pieces.some(({ id }, index) => id !== action.pieces[index]))
  );
}

function withProgress(state: GameState, story: string, change: Partial<StoryProgress>): GameState {
  return { ...state, followed: story, stories: { ...state.stories, [story]: { ...progressOf(state, story), hint: 1, ...change } } };
}

function enterStep(state: GameState, catalog: Catalog, { story, chapter }: StoryScene, step: Step): GameState {
  return { ...withProgress(state, story, { step: step.id }), time: sceneTime(catalog, { chapter, step }) ?? state.time };
}

function finishChapter(state: GameState, catalog: Catalog, { story, chapter }: StoryScene): StoryResult {
  const rewards = [...new Set(chapter.rewards)].filter((item) => !state.items.includes(item));
  const { done } = progressOf(state, story);
  const finished = { ...withProgress(state, story, { step: null, done: [...done, chapter.id] }), items: [...state.items, ...rewards] };
  const readyPieces = Object.keys(catalog.pieces).filter(
    (piece) => rollStatus(finished, catalog, piece) === 'ready' && rollStatus(state, catalog, piece) === 'locked',
  );
  return {
    state: finished,
    events: [
      { type: 'chapterDone', story, id: chapter.id },
      ...rewards.map((item): GameEvent => ({ type: 'reward', item })),
      ...(isStoryOver(finished, catalog, story) ? [{ type: 'storyDone', story, id: story } as const] : []),
      ...readyPieces.map((piece): GameEvent => ({ type: 'rollReady', piece })),
    ],
  };
}

function finishStep(state: GameState, catalog: Catalog, scene: StoryScene, action: StepAction): StoryResult {
  const { story, chapter, step } = scene;
  const stepDone: GameEvent = { type: 'stepDone', story, id: step.id };
  const answered =
    action.type === 'choose'
      ? withProgress(state, story, { choices: { ...progressOf(state, story).choices, [step.id]: action.option } })
      : state;
  const followingStep = chapter.steps[chapter.steps.indexOf(step) + 1];
  if (followingStep) return { state: enterStep(answered, catalog, scene, followingStep), events: [stepDone] };
  const finished = finishChapter(answered, catalog, scene);
  return { state: finished.state, events: [stepDone, ...finished.events] };
}

function playStepAction(state: GameState, catalog: Catalog, action: StepAction): StoryResult {
  const isMeantFor = (story: string) => !('story' in action) || action.story === story;
  const scene = scenesInProgress(state, catalog).find(({ story, step }) => isMeantFor(story) && isServedBy(state, catalog, step, action));
  if (!scene) return { state, events: [] };
  return isWrongOrder(scene.step, action)
    ? { state, events: [{ type: 'wrongOrder', story: scene.story }] }
    : finishStep(state, catalog, scene, action);
}

/**
 * Applies what the player does to the stories and returns the new state with the events to show, in the order in which they happen.
 * An action that no open story needs returns the same state and no events. Talking, giving, choosing and ordering name the story they are for, and only that one moves on; when several stories need the same object or node, the followed one takes it. The story that moves on becomes the followed one.
 * Entering a step sets the time of day it needs. Talking, giving and choosing need the resident to be around; taking, using and ordering work at any time.
 * In an `order` step the order of `pieces` in the sheet is the solution: the interface must show them mixed. A wrong order returns the same state and `wrongOrder`, and the player tries again.
 */
export function advanceStory(state: GameState, catalog: Catalog, action: StoryAction): StoryResult {
  const unchanged: StoryResult = { state, events: [] };
  switch (action.type) {
    case 'start': {
      const scene = sceneOf(state, catalog, action.story);
      if (!scene || scene.isStarted) return unchanged;
      return {
        state: enterStep(state, catalog, scene, scene.step),
        events: [{ type: 'chapterStarted', story: scene.story, id: scene.chapter.id }],
      };
    }
    case 'follow':
      if (state.followed === action.story || !availableChapter(state, catalog, action.story)) return unchanged;
      return { state: { ...state, followed: action.story }, events: [] };
    case 'moreHelp': {
      const { story } = action;
      const progress = progressOf(state, story);
      if (progress.hint === 2 || !currentStep(state, catalog, story)) return unchanged;
      return { state: { ...state, stories: { ...state.stories, [story]: { ...progress, hint: 2 } } }, events: [] };
    }
    default:
      return playStepAction(state, catalog, action);
  }
}

function countStepsBehind(chapter: Chapter, done: string[], scene: StoryScene | null): number {
  if (done.includes(chapter.id)) return chapter.steps.length;
  return scene?.chapter === chapter ? chapter.steps.indexOf(scene.step) : 0;
}

/**
 * Returns the permanent changes in force: the ones of the answers given, from the moment of the choice, the ones of the steps behind the player and the ones of the finished chapters.
 * They follow the order of the story: step by step, the answer before the step, and the ones of a chapter after those of its steps. When two touch the same node the last one wins.
 * A step counts as behind once the player is past it: the one in progress does not, and when the saved step is no longer in the sheet the chapter in progress has none behind.
 */
export function activeChanges(state: GameState, catalog: Catalog): Change[] {
  return Object.values(catalog.stories).flatMap(({ id, chapters }) => {
    const { done, choices } = progressOf(state, id);
    const scene = sceneOf(state, catalog, id);
    return chapters.flatMap((chapter) => {
      const stepsBehind = countStepsBehind(chapter, done, scene);
      const ofSteps = chapter.steps.flatMap((step, position) => {
        const answer = step.kind === 'choose' ? step.options.find((option) => option.id === choices[step.id]) : undefined;
        return [...(answer?.changes ?? []), ...(position < stepsBehind ? (step.changes ?? []) : [])];
      });
      return done.includes(chapter.id) ? [...ofSteps, ...chapter.changes] : ofSteps;
    });
  });
}
