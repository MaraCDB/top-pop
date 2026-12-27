import type { Catalog, Time } from '../core/sheets';
import { rollStatus } from '../core/rules';
import { missingTime, visibleSigns } from '../core/signs';
import { canEnter, type Visitable } from '../core/spots';
import type { GameState } from '../core/state';
import { isPresent, openScenes, sceneOf, scenesInProgress, type GameEvent, type StoryAction, type StoryScene } from '../core/story';

export interface Piece {
  id: string;
  text: string;
}

export type Panel =
  | { kind: 'talk'; title: string; lines: string[]; action: StoryAction | null }
  | { kind: 'choice'; title: string; question: string; options: { id: string; text: string; reply: string }[] }
  | { kind: 'time'; story: string; needs: Time }
  | { kind: 'order'; story: string; title: string; prompt: string; pieces: Piece[]; wrongAnswers: number }
  | { kind: 'closing'; title: string; lines: string[] }
  | { kind: 'unroll'; piece: string; question: string }
  | { kind: 'note' };

export interface Interaction {
  panel: Panel | null;
  action: StoryAction | null;
}

const HASH_FACTOR = 31;
const HASH_LIMIT = 2 ** 31;

const opening = (panel: Panel): Interaction => ({ panel, action: null });

/**
 * Returns the pieces of a puzzle in a mixed order, always the same for the same step and never the one of the sheet, which is the solution.
 */
export function mixPieces(stepId: string, pieces: Piece[]): Piece[] {
  const rankOf = (id: string) => [...`${stepId} ${id}`].reduce((hash, letter) => (hash * HASH_FACTOR + letter.charCodeAt(0)) % HASH_LIMIT, 7);
  const mixed = pieces
    .map((piece) => ({ piece, rank: rankOf(piece.id) }))
    .sort((first, second) => first.rank - second.rank)
    .map(({ piece }) => piece);
  const isSolution = mixed.every((piece, index) => piece === pieces[index]);
  return isSolution ? [...mixed.slice(1), ...mixed.slice(0, 1)] : mixed;
}

function stepPanel(catalog: Catalog, { story, chapter, step }: StoryScene): Panel | null {
  switch (step.kind) {
    case 'talk':
    case 'deliver': {
      const { kind, resident, lines } = step;
      return { kind: 'talk', title: catalog.residents[resident].name, lines, action: { type: kind === 'talk' ? 'talk' : 'give', resident } };
    }
    case 'choose':
      return { kind: 'choice', title: catalog.residents[step.resident].name, question: step.question, options: step.options };
    case 'order':
      return { kind: 'order', story, title: chapter.title, prompt: step.prompt, pieces: mixPieces(step.id, step.pieces), wrongAnswers: 0 };
    default:
      return null;
  }
}

/**
 * Returns what happens when the player is where a story wants them: the chapter to begin starts, the resident who waits talks or asks, the puzzle opens. When the resident is not around at this time of day a panel offers to change it.
 * It returns null when the story waits for something else, as an object to find.
 */
export function interactWithStory(story: string, state: GameState, catalog: Catalog): Interaction | null {
  const scene = sceneOf(state, catalog, story);
  if (!scene) return null;
  const { step, isStarted } = scene;
  const needs = missingTime(state, catalog, story);
  if (needs && 'resident' in step && !isPresent(catalog.residents[step.resident], state, catalog)) return opening({ kind: 'time', story, needs });
  if (!isStarted) return { panel: null, action: { type: 'start', story } };
  const panel = stepPanel(catalog, scene);
  return panel && opening(panel);
}

function storyOfResident(resident: string, state: GameState, catalog: Catalog): string | undefined {
  const awaited = scenesInProgress(state, catalog).find(({ step }) => 'resident' in step && step.resident === resident);
  const toStart = openScenes(state, catalog).find(({ story, isStarted }) => !isStarted && catalog.stories[story].leader === resident);
  return (awaited ?? toStart)?.story;
}

function storyAtDoor({ front }: Visitable, state: GameState, catalog: Catalog): string | undefined {
  const signs = visibleSigns(state, catalog).filter(({ spot }) => spot.area === front.area && spot.x === front.x && spot.z === front.z);
  const sign = signs.find(({ isFollowed }) => isFollowed) ?? signs[0];
  return sign?.kind === 'story' ? sign.story : undefined;
}

/**
 * Returns the question of a piece ready to unroll, or null when it is still closed or already open.
 */
export function interactWithRoll(piece: string, state: GameState, catalog: Catalog): Interaction | null {
  if (rollStatus(state, catalog, piece) !== 'ready') return null;
  return opening({ kind: 'unroll', piece, question: catalog.pieces[piece].readyLine ?? catalog.texts['roll-ready'] });
}

/**
 * Returns what the stories do with the thing the player opens, or null when no story needs it and it shows its usual sentence. The tap, the arrival, the approach button and Enter all come here.
 * A house or a shop answers for the resident whose sign is over it. A roll that is ready asks to be unrolled. For an object to take and a node to use, the panel shows the sentence of the step and the action goes to the story at once.
 */
export function interact(visitable: Visitable, state: GameState, catalog: Catalog): Interaction | null {
  const { kind, id } = visitable;
  switch (kind) {
    case 'object':
    case 'node': {
      const scene = scenesInProgress(state, catalog).find(({ step }) => (step.kind === 'find' && step.object === id) || (step.kind === 'use' && step.node === id));
      if (!scene || !('line' in scene.step)) return null;
      const { chapter, step } = scene;
      return {
        panel: { kind: 'talk', title: chapter.title, lines: [step.line], action: null },
        action: step.kind === 'find' ? { type: 'take', object: id } : { type: 'use', node: id },
      };
    }
    case 'order':
      return interactWithStory(id, state, catalog);
    case 'resident':
    case 'place':
    case 'friend-house': {
      const story = kind === 'resident' ? storyOfResident(id, state, catalog) : storyAtDoor(visitable, state, catalog);
      return story === undefined ? null : interactWithStory(story, state, catalog);
    }
    case 'roll':
      return interactWithRoll(id, state, catalog);
  }
}

/**
 * Returns the area where the player goes by opening a thing that no story needs: the room of a place that can be entered, or the other end of a door or of the stairs. It is null for everything else.
 */
export function areaBehind({ kind, id, leadsTo }: Visitable, state: GameState, catalog: Catalog): string | null {
  if (leadsTo) return leadsTo;
  return kind === 'place' && canEnter(state, catalog, id) ? id : null;
}

function closingWith(panels: Panel[], line: string): Panel[] {
  return panels.map((panel) => (panel.kind === 'closing' && panel === panels.at(-1) && !panel.lines.includes(line) ? { ...panel, lines: [...panel.lines, line] } : panel));
}

/**
 * Returns the queue of the panels after an event of the stories: a new chapter opens its first step, a puzzle opens when its step begins, a wrong order clears it, and the end of a chapter closes with what the player has won.
 */
export function panelsAfter(panels: Panel[], event: GameEvent, state: GameState, catalog: Catalog): Panel[] {
  const { texts } = catalog;
  switch (event.type) {
    case 'chapterStarted': {
      const { panel } = interactWithStory(event.story, state, catalog) ?? { panel: null };
      return panel ? [...panels, panel] : panels;
    }
    case 'stepDone': {
      const solved = panels.map((panel): Panel =>
        panel.kind === 'order' && panel.story === event.story ? { kind: 'talk', title: panel.title, lines: [texts['right-order']], action: null } : panel,
      );
      const scene = sceneOf(state, catalog, event.story);
      const puzzle = scene?.isStarted && scene.step.kind === 'order' ? stepPanel(catalog, scene) : null;
      return puzzle ? [...solved, puzzle] : solved;
    }
    case 'wrongOrder':
      return panels.map((panel) => (panel.kind === 'order' && panel.story === event.story ? { ...panel, wrongAnswers: panel.wrongAnswers + 1 } : panel));
    case 'chapterDone': {
      const title = catalog.stories[event.story].chapters.find(({ id }) => id === event.id)?.title ?? '';
      return [...panels, { kind: 'closing', title: texts['chapter-done'], lines: [texts['chapter-name'].replace('{title}', () => title)] }];
    }
    case 'reward':
      return closingWith(panels, texts['reward-at-home'].replace('{name}', () => catalog.items[event.item].name));
    case 'storyDone': {
      const { name } = catalog.residents[catalog.stories[event.story].leader];
      return closingWith(panels, texts['story-done'].replace('{name}', () => name));
    }
    case 'rollReady':
      return closingWith(panels, texts['roll-ready']);
  }
}
