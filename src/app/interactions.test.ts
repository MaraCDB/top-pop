import { describe, expect, it } from 'vitest';
import { playUntil } from '../core/playthrough';
import type { Catalog, Step } from '../core/sheets';
import { listVisitables, nearestVisitable, type Visitable } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { cinemaCatalog, threeStoriesCatalog } from '../test/three-stories';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { loadCatalog } from './catalog';
import { areaBehind, interact, interactWithRoll, interactWithStory } from './interactions';

const catalog: Catalog = { ...threeStoriesCatalog(), texts: loadCatalog().texts };
const { texts } = catalog;
const reach = (story: string, chapter: string, step?: string) => playUntil(catalog, newGame(), { story, chapter, step });
const visit = (kind: string, id: string, state: GameState, source: Catalog) =>
  interact(listVisitables(source, state).find((visitable) => visitable.kind === kind && visitable.id === id)!, state, source);

describe('areaBehind', () => {
  const real = loadCatalog();
  const areaOf = (id: string) => areaBehind(listVisitables(real, newGame()).find((visitable) => visitable.id === id)!, newGame(), real);

  it('is the room of a place, the city beyond the door and the other end of the stairs', () => {
    expect(['home', 'park', 'home-door', 'home-stairs', 'home-stairs-down'].map(areaOf)).toEqual(['home', 'park', 'town', 'home-balcony', 'home']);
  });

  it('is nothing for what only shows a sentence', () => {
    expect(['wardrobe', 'home-television', 'bakery', 'house-1', 'wood'].map(areaOf)).toEqual([null, null, null, null, null]);
  });
});

describe('interact', () => {
  it('starts the chapter of a leader who has one to begin', () => {
    expect(visit('resident', 'nilo', newGame(), catalog)).toEqual({ panel: null, action: { type: 'start', story: 'nilo' } });
  });

  it('leaves the usual sentence to a resident whom no story needs', () => {
    expect(visit('resident', 'ines', newGame(), catalog)).toBeNull();
  });

  it.each([
    ['fishing', 'fishing-rod'],
    ['catches', 'fishing-shop'],
  ])('leaves the panel of %s to the visits, and goes nowhere', (kind, id) => {
    const real = loadCatalog();
    const state = { ...newGame(), unrolled: Object.keys(real.pieces) };

    expect(visit(kind, id, state, real)).toBeNull();
    expect(areaBehind(listVisitables(real, state).find((visitable) => visitable.id === id)!, state, real)).toBeNull();
  });

  it('opens the talk, the question and the delivery of the resident who waits, with nothing sent yet', () => {
    const talk = reach('nilo', 'nilo-1', 'talk-to-nilo');
    expect(visit('resident', 'nilo', talk, catalog)).toEqual({
      panel: { kind: 'talk', title: 'Nilo', lines: ['Ciao.'], action: { type: 'talk', story: 'nilo', resident: 'nilo' } },
      action: null,
    });
    expect(visit('resident', 'nilo', reach('nilo', 'nilo-3', 'pick-name'), catalog)).toMatchObject({
      panel: { kind: 'choice', story: 'nilo', question: 'Come si chiama?' },
      action: null,
    });
    const bring = { ...reach('teo', 'teo-2', 'bring-glass'), time: 'night' as const };
    expect(visit('resident', 'teo', bring, catalog)).toMatchObject({ panel: { kind: 'talk', action: { type: 'give', story: 'teo', resident: 'teo' } }, action: null });
  });

  it('shows the sentence of an object and of a node, and moves the story at once', () => {
    const steps: Step[] = [findStep('spoon', { area: 'park', x: -4, z: 8 }), useStep('freezer')];
    const { catalog: busy, state } = withSteps(loadCatalog(), steps);
    expect(visit('object', 'spoon', state, busy)).toEqual({
      panel: { kind: 'talk', title: 'Prova', lines: ['Eccolo!'], action: null },
      action: { type: 'take', object: 'spoon' },
    });
    expect(visit('node', 'freezer', state, busy)).toMatchObject({ panel: { lines: ['Fatto.'] }, action: { type: 'use', node: 'freezer' } });
  });

  it('opens the talk with the shopkeeper who waits also from the door of the shop, and no longer without the step', () => {
    const { catalog: busy, state } = withSteps(loadCatalog(), [talkStep('baker')]);
    const talk = { panel: { kind: 'talk', title: 'Duilio', lines: ['Ciao.'] } };
    expect(visit('resident', 'baker', state, busy)).toMatchObject(talk);
    expect(visit('place', 'bakery', state, busy)).toMatchObject(talk);
    expect(visit('place', 'pizzeria', state, busy)).toBeNull();
    expect(visit('place', 'bakery', newGame(), loadCatalog())).toBeNull();
  });

  it.each(['first', 'second'])('gives the talk of the followed story when the shopkeeper is awaited by two, at the door and in person, and moves on that one, here the %s', (followed) => {
    const talks = ['first', 'second'].map((id): Step => ({ ...talkStep('baker'), id, lines: [id] }) as Step);
    const { catalog: busy, state } = withSteps(loadCatalog(), talks);
    const following = { ...state, followed: `story-${followed}` };
    const talk = { panel: { lines: [followed], action: { type: 'talk', story: `story-${followed}`, resident: 'baker' } } };
    expect(visit('place', 'bakery', following, busy)).toMatchObject(talk);
    expect(visit('resident', 'baker', following, busy)).toMatchObject(talk);
  });

  it('starts the chapter of the followed story before the talk of another one with the same resident, and the other way round', () => {
    const { catalog: busy, state } = withSteps(loadCatalog(), [talkStep('nilo')]);
    expect(visit('resident', 'nilo', { ...state, followed: 'nilo' }, busy)).toEqual({ panel: null, action: { type: 'start', story: 'nilo' } });
    for (const followed of ['story-talk-nilo', null]) {
      expect(visit('resident', 'nilo', { ...state, followed }, busy)).toMatchObject({ panel: { action: { type: 'talk', story: 'story-talk-nilo' } } });
    }
  });

  it('offers to change the time at the door of a shopkeeper who is not there now', () => {
    const { catalog: busy, state } = withSteps(loadCatalog(), [talkStep('baker')]);
    expect(visit('place', 'bakery', { ...state, time: 'night' }, busy)).toEqual({ panel: { kind: 'time', story: 'story-talk-baker', needs: 'day' }, action: null });
  });

  it('opens the puzzle at its guide, mixed, at any time of day', () => {
    const state: GameState = { ...reach('nilo', 'nilo-2', 'sort-morning'), time: 'night' };
    const { panel } = visit('order', 'nilo', state, catalog)!;
    expect(panel).toMatchObject({ kind: 'order', story: 'nilo', title: 'Un capitolo', prompt: 'In ordine!', wrongAnswers: 0 });
    expect(panel?.kind === 'order' && panel.pieces.map(({ id }) => id)).not.toEqual(['milk', 'cartoon', 'park']);
  });
});

describe('the start of a finale', () => {
  const cinema: Catalog = { ...cinemaCatalog(), texts };
  const beachOpen: GameState = { ...newGame(), unrolled: ['wood', 'beach'] };
  const inFinale = (step?: string) => playUntil(cinema, beachOpen, { story: 'finale', chapter: 'finale-1', step });
  const cloth: Visitable = { kind: 'node', id: 'cloth', front: { area: 'beach', x: 14, z: 1.3 }, isNeeded: true };
  const start = { panel: null, action: { type: 'start', story: 'finale' } };

  it('does not come from its leader, who starts her own story as always', () => {
    const inesWaits: GameState = { ...beachOpen, stories: { nilo: { done: ['nilo-1'], step: null, hint: 1, choices: {} } } };

    expect(visit('resident', 'ines', beachOpen, cinema)).toBeNull();
    expect(visit('resident', 'ines', { ...beachOpen, followed: 'finale' }, cinema)).toBeNull();
    expect(visit('resident', 'ines', { ...inesWaits, followed: 'finale' }, cinema)).toEqual({ panel: null, action: { type: 'start', story: 'ines' } });
  });

  it('comes from the sign and from the first thing it uses, at any time of day', () => {
    for (const time of ['day', 'night'] as const) {
      expect(interactWithStory('finale', { ...beachOpen, time }, cinema)).toEqual(start);
      expect(visit('node', 'cloth', { ...beachOpen, time }, cinema)).toEqual(start);
    }
  });

  it('leaves the leader to answer once it is started, and the node to its step', () => {
    expect(visit('resident', 'ines', inFinale('have-idea'), cinema)).toMatchObject({ panel: { kind: 'talk', lines: ['Un cinema!'], action: { type: 'talk', story: 'finale' } } });
    expect(interact(cloth, inFinale('have-idea'), cinema)).toBeNull();
    expect(visit('node', 'cloth', inFinale('raise-cloth'), cinema)).toMatchObject({ panel: { lines: ['Su!'] }, action: { type: 'use', node: 'cloth' } });
  });

  it('gives nothing before the finale can begin and when it is over', () => {
    expect(interact(cloth, newGame(), cinema)).toBeNull();
    expect(interact(cloth, inFinale(), cinema)).toBeNull();
    expect(interactWithStory('finale', inFinale(), cinema)).toBeNull();
  });
});

describe('an ordering puzzle of Nilo, closed where it has opened', () => {
  const real = loadCatalog();
  const steps = real.stories.nilo.chapters.flatMap((chapter) => chapter.steps.map((step, index) => ({ chapter: chapter.id, step, before: chapter.steps[index - 1] })));
  const puzzles = steps.filter(({ step }) => step.kind === 'order').map(({ step, ...rest }) => [step.id, { step, ...rest }] as const);

  it.each(puzzles)('"%s" is the thing in reach from where the step before leaves the player, and at its own guide', (_, { chapter, step, before }) => {
    const state = playUntil(real, newGame(), { story: 'nilo', chapter, step: step.id });
    for (const { guide } of [before, step]) {
      const near = nearestVisitable(guide, listVisitables(real, state), real)!;
      expect(near).toMatchObject({ kind: 'order', id: 'nilo' });
      expect(interact(near, state, real)).toMatchObject({ panel: { kind: 'order', story: 'nilo' } });
    }
  });
});

describe('interactWithRoll', () => {
  const ready = reach('nilo', 'nilo-3');

  it('asks only when the piece is ready, with the sentence of the piece or the common one', () => {
    expect(interactWithRoll('wood', newGame(), catalog)).toBeNull();
    expect(interactWithRoll('wood', { ...ready, unrolled: ['wood'] }, catalog)).toBeNull();
    expect(interactWithRoll('wood', ready, catalog)).toEqual({ panel: { kind: 'unroll', piece: 'wood', question: texts['roll-ready'] }, action: null });

    const pieces = { ...catalog.pieces, wood: { ...catalog.pieces.wood, readyLine: 'Pronti?' } };
    expect(interactWithRoll('wood', ready, { ...catalog, pieces })).toMatchObject({ panel: { question: 'Pronti?' } });
  });

  it('answers also to a visit, and leaves the sentence of a closed roll to the visits', () => {
    expect(visit('roll', 'wood', ready, catalog)).toMatchObject({ panel: { kind: 'unroll', piece: 'wood' } });
    expect(visit('roll', 'wood', newGame(), catalog)).toBeNull();
    expect(visit('next-roll', 'next-roll', { ...newGame(), unrolled: ['wood', 'beach'] }, catalog)).toBeNull();
  });
});

describe('interactWithStory', () => {
  it('has nothing for a step where something must be found, and for a story that waits', () => {
    expect(interactWithStory('ines', reach('ines', 'ines-1', 'find-tape'), catalog)).toBeNull();
    expect(interactWithStory('ines', newGame(), catalog)).toBeNull();
  });
});
