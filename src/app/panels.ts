import type { Catalog, Time } from '../core/sheets';
import { missingTime } from '../core/signs';
import type { GameState } from '../core/state';
import { isPresent, sceneOf, type GameEvent, type StoryAction, type StoryScene } from '../core/story';

export interface Piece {
  id: string;
  text: string;
}

export type Panel =
  | { kind: 'talk'; title: string; lines: string[]; action: StoryAction | null }
  | { kind: 'choice'; story: string; title: string; question: string; options: { id: string; text: string; reply: string }[] }
  | { kind: 'time'; story: string; needs: Time }
  | { kind: 'order'; story: string; title: string; prompt: string; pieces: Piece[]; wrongAnswers: number }
  | { kind: 'closing'; title: string; lines: string[] }
  | { kind: 'unroll'; piece: string; question: string }
  | { kind: 'note' }
  | { kind: 'install' };

const HASH_FACTOR = 31;
const HASH_LIMIT = 2 ** 31;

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

/**
 * Returns the panel of the step a story is at: the talk, the question or the puzzle. It is null when the step waits for something else, as an object to find.
 */
export function stepPanel(catalog: Catalog, { story, chapter, step }: StoryScene): Panel | null {
  switch (step.kind) {
    case 'talk':
    case 'deliver': {
      const { kind, resident, lines } = step;
      return { kind: 'talk', title: catalog.residents[resident].name, lines, action: { type: kind === 'talk' ? 'talk' : 'give', story, resident } };
    }
    case 'choose':
      return { kind: 'choice', story, title: catalog.residents[step.resident].name, question: step.question, options: step.options };
    case 'order':
      return { kind: 'order', story, title: chapter.title, prompt: step.prompt, pieces: mixPieces(step.id, step.pieces), wrongAnswers: 0 };
    default:
      return null;
  }
}

/**
 * Returns the panel that offers to change the time of day, when the resident a story waits for is not around now, or null when nobody is missing.
 */
export function timePanel(story: string, state: GameState, catalog: Catalog): Panel | null {
  const step = sceneOf(state, catalog, story)?.step;
  const needs = missingTime(state, catalog, story);
  const isMissing = needs && step && 'resident' in step && !isPresent(catalog.residents[step.resident], state, catalog);
  return isMissing ? { kind: 'time', story, needs } : null;
}

function closingWith(panels: Panel[], line: string): Panel[] {
  return panels.map((panel) => (panel.kind === 'closing' && panel === panels.at(-1) && !panel.lines.includes(line) ? { ...panel, lines: [...panel.lines, line] } : panel));
}

/**
 * Returns the queue of the panels after an event of the stories: a new chapter opens its first step, a puzzle opens when its step begins, a wrong order clears it, and the end of a chapter closes with what the player has won. The end of a finale adds the message that closes this part of the game.
 */
export function panelsAfter(panels: Panel[], event: GameEvent, state: GameState, catalog: Catalog): Panel[] {
  const { texts } = catalog;
  switch (event.type) {
    case 'chapterStarted': {
      const scene = sceneOf(state, catalog, event.story);
      const panel = timePanel(event.story, state, catalog) ?? (scene?.isStarted ? stepPanel(catalog, scene) : null);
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
      return closingWith(panels, texts.reward.replace('{name}', () => catalog.items[event.item].name));
    case 'storyDone': {
      const { kind, leader } = catalog.stories[event.story];
      if (kind === 'finale') return [...panels, { kind: 'closing', title: texts['part-done'], lines: [texts['part-done-next'], texts['part-done-city']] }];
      const { name } = catalog.residents[leader];
      return closingWith(panels, texts['story-done'].replace('{name}', () => name));
    }
    case 'rollReady':
      return closingWith(panels, texts['roll-ready']);
  }
}
