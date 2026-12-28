import { nextChapter, nextHelp, progressOf, rollStatus, type Help } from './rules';
import type { Catalog } from './sheets';
import { followedStory } from './signs';
import type { GameState } from './state';
import { sceneOf } from './story';

export interface StoryNote {
  kind: 'story';
  story: string;
  resident: string;
  title: string;
  goal: string;
  hint: string;
  isFollowed: boolean;
  waitsFor: Help | null;
  hasPuzzle: boolean;
}

export type Note = StoryNote | { kind: 'roll'; piece: string };

export interface HintClock {
  tick(dt: number, isPlaying: boolean): boolean;
  reset(): void;
}

export const HINT_DELAY_SECONDS = 60;

/**
 * Creates the clock of the second hint: `tick` adds the seconds of real play and returns true once, when they reach `HINT_DELAY_SECONDS`; `reset` starts again from zero.
 */
export function createHintClock(): HintClock {
  let played = 0;
  return {
    tick(dt, isPlaying) {
      if (!isPlaying || played >= HINT_DELAY_SECONDS) return false;
      played += dt;
      return played >= HINT_DELAY_SECONDS;
    },
    reset() {
      played = 0;
    },
  };
}

/**
 * Returns the entries of the mission note: one for each story that can go on, with the goal and the hint of its step, one for each story already begun that waits for something else, with whom to help in `waitsFor`, and one for each piece ready to unroll. The followed story comes first.
 * `hasPuzzle` tells that the step in progress is a puzzle, which can be opened from the note.
 */
export function missionNotes(state: GameState, catalog: Catalog): Note[] {
  const followed = followedStory(state, catalog);
  const sheets = Object.values(catalog.stories).sort((first, second) => Number(second.id === followed) - Number(first.id === followed));
  const stories = sheets.flatMap(({ id: story, leader: resident }): Note[] => {
    const scene = sceneOf(state, catalog, story);
    const { done, hint } = progressOf(state, story);
    if (scene) {
      const { chapter, step, isStarted } = scene;
      const { goal, hints } = step;
      const hasPuzzle = isStarted && step.kind === 'order';
      return [{ kind: 'story', story, resident, title: chapter.title, goal, hint: hints[hint - 1], isFollowed: story === followed, waitsFor: null, hasPuzzle }];
    }
    const chapter = nextChapter(state, catalog, story);
    const waitsFor = chapter && done.length > 0 ? nextHelp(state, catalog, chapter.condition) : null;
    if (!chapter || !waitsFor) return [];
    return [{ kind: 'story', story, resident, title: chapter.title, goal: '', hint: '', isFollowed: false, waitsFor, hasPuzzle: false }];
  });
  const rolls = Object.keys(catalog.pieces)
    .filter((piece) => rollStatus(state, catalog, piece) === 'ready')
    .map((piece): Note => ({ kind: 'roll', piece }));
  return [...stories, ...rolls];
}
