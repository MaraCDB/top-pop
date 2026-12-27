import type { Catalog, Step } from '../core/sheets';
import { newGame, type GameState } from '../core/state';

/**
 * Returns the catalog with one more story for each step, and a new game where all these stories have reached their step.
 */
export function withSteps(catalog: Catalog, steps: Step[]): { catalog: Catalog; state: GameState } {
  const stories = steps.map((step): Catalog['stories'][string] => ({
    id: `story-${step.id}`,
    kind: 'resident',
    leader: 'nilo',
    signObject: 'flower',
    chapters: [{ id: `chapter-${step.id}`, title: 'Prova', condition: {}, steps: [step], changes: [], rewards: [] }],
  }));
  return {
    catalog: { ...catalog, stories: { ...catalog.stories, ...Object.fromEntries(stories.map((story) => [story.id, story])) } },
    state: {
      ...newGame(),
      stories: Object.fromEntries(stories.map(({ id, chapters: [{ steps: [step] }] }) => [id, { done: [], step: step.id, hint: 1, choices: {} }])),
    },
  };
}

const help: Pick<Step, 'goal' | 'hints'> = { goal: 'Prova', hints: ['Uno.', 'Due.'] };

export const talkStep = (resident: string): Step => ({ ...help, id: `talk-${resident}`, kind: 'talk', resident, guide: { area: 'town', x: 0, z: 0 }, lines: ['Ciao.'] });
export const useStep = (node: string): Step => ({ ...help, id: `use-${node}`, kind: 'use', node, guide: { area: 'town', x: 0, z: 0 }, line: 'Fatto.' });
export const findStep = (object: string, at: Extract<Step, { kind: 'find' }>['at']): Step => ({
  ...help,
  id: `find-${object}`,
  kind: 'find',
  object,
  shape: 'flower',
  guide: at,
  at,
  line: 'Eccolo!',
});
