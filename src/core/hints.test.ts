import { describe, expect, it } from 'vitest';
import { threeStoriesCatalog } from '../test/three-stories';
import { createHintClock, HINT_DELAY_SECONDS, missionNotes } from './hints';
import { playUntil } from './playthrough';
import { newGame, type GameState } from './state';
import { advanceStory } from './story';

const catalog = threeStoriesCatalog();
const reach = (story: string, chapter: string, step?: string) => playUntil(catalog, newGame(), { story, chapter, step });
const noteOf = (story: string, state: GameState) => missionNotes(state, catalog).find((note) => note.kind === 'story' && note.story === story);

describe('createHintClock', () => {
  it('says once that the second hint is due, after 60 seconds of play', () => {
    const clock = createHintClock();
    const ticks = Array.from({ length: HINT_DELAY_SECONDS + 5 }, () => clock.tick(1, true));
    expect(ticks.indexOf(true)).toBe(59);
    expect(ticks.filter(Boolean)).toHaveLength(1);
  });

  it('does not count the time when the player is not playing', () => {
    const clock = createHintClock();
    expect(clock.tick(HINT_DELAY_SECONDS * 2, false)).toBe(false);
    expect(clock.tick(HINT_DELAY_SECONDS - 1, true)).toBe(false);
    expect(clock.tick(HINT_DELAY_SECONDS, false)).toBe(false);
    expect(clock.tick(1, true)).toBe(true);
  });

  it('starts again from zero after a reset, also when it had already ended', () => {
    const clock = createHintClock();
    expect(clock.tick(HINT_DELAY_SECONDS, true)).toBe(true);
    clock.reset();
    expect(clock.tick(HINT_DELAY_SECONDS - 1, true)).toBe(false);
    expect(clock.tick(1, true)).toBe(true);
  });
});

describe('missionNotes', () => {
  it('has the goal and the first hint also for a chapter not begun', () => {
    expect(missionNotes(newGame(), catalog)).toEqual([
      {
        kind: 'story',
        story: 'nilo',
        resident: 'nilo',
        title: 'Un capitolo',
        goal: 'Vai avanti',
        hint: 'Guarda in giro.',
        isFollowed: true,
        waitsFor: null,
        hasPuzzle: false,
      },
    ]);
  });

  it('puts the followed story first and leaves the others in the order of the catalog', () => {
    const state = reach('nilo', 'nilo-2');
    const storiesWith = (followed: string) => missionNotes({ ...state, followed }, catalog).flatMap((note) => (note.kind === 'story' ? [note.story] : []));

    expect(storiesWith('ines')).toEqual(['ines', 'nilo']);
    expect(storiesWith('nilo')).toEqual(['nilo', 'ines']);
  });

  it('passes to the second hint after more help', () => {
    const begun = advanceStory(newGame(), catalog, { type: 'start', story: 'nilo' }).state;
    expect(noteOf('nilo', advanceStory(begun, catalog, { type: 'moreHelp', story: 'nilo' }).state)).toMatchObject({ hint: 'Guarda meglio.' });
  });

  it('offers the puzzle only while its step is in progress', () => {
    expect(noteOf('nilo', reach('nilo', 'nilo-1'))).toMatchObject({ hasPuzzle: false });
    expect(noteOf('nilo', reach('nilo', 'nilo-2', 'sort-morning'))).toMatchObject({ hasPuzzle: true });
  });

  it('names whom to help for a story that waits, without a goal', () => {
    const waiting = { ...reach('ines', 'ines-2'), unrolled: ['wood'] };
    const { waitsFor, goal, isFollowed } = noteOf('ines', waiting) as Extract<ReturnType<typeof noteOf>, { kind: 'story' }>;
    expect({ goal, isFollowed }).toEqual({ goal: '', isFollowed: false });
    expect(waitsFor).toHaveProperty('resident');

    const withWood = { ...playUntil(catalog, waiting, { story: 'nilo', chapter: 'nilo-3' }), unrolled: ['wood'] };
    expect(noteOf('ines', withWood)).toMatchObject({ waitsFor: { resident: 'teo' } });
  });

  it('asks to unroll the piece when that is what a story waits for', () => {
    const ready = playUntil(catalog, reach('ines', 'ines-2'), { story: 'nilo', chapter: 'nilo-3' });
    expect(noteOf('ines', ready)).toMatchObject({ waitsFor: { roll: 'wood' } });
  });

  it('leaves out a story that has never begun and cannot begin yet', () => {
    expect(noteOf('teo', newGame())).toBeUndefined();
    expect(noteOf('ines', newGame())).toBeUndefined();
  });

  it('has an entry for each roll that is ready', () => {
    const ready = reach('nilo', 'nilo-3');
    expect(missionNotes(ready, catalog)).toContainEqual({ kind: 'roll', piece: 'wood' });
    expect(missionNotes({ ...ready, unrolled: ['wood'] }, catalog)).not.toContainEqual({ kind: 'roll', piece: 'wood' });
    expect(missionNotes({ ...ready, unrolled: ['wood', 'beach'] }, catalog).filter(({ kind }) => kind === 'roll')).toEqual([]);
  });
});
