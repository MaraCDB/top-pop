import { describe, expect, it } from 'vitest';
import { playUntil } from '../core/playthrough';
import type { Catalog, Step } from '../core/sheets';
import { listVisitables, nearestVisitable } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { threeStoriesCatalog } from '../test/three-stories';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { loadCatalog } from './catalog';
import { areaBehind, interact, interactWithRoll, interactWithStory, mixPieces, panelsAfter, type Panel } from './interactions';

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

describe('mixPieces', () => {
  const pieces = ['a', 'b', 'c', 'd'].map((id) => ({ id, text: id }));

  it('never gives the solution, keeps every piece and mixes the same way every time', () => {
    for (let index = 0; index < 200; index += 1) {
      const stepId = `step-${index}`;
      const pair = pieces.slice(0, 2);
      expect(mixPieces(stepId, pieces)).not.toEqual(pieces);
      expect(mixPieces(stepId, pair)).toEqual([pair[1], pair[0]]);
      expect([...mixPieces(stepId, pieces)].sort((first, second) => first.id.localeCompare(second.id))).toEqual(pieces);
      expect(mixPieces(stepId, pieces)).toEqual(mixPieces(stepId, pieces));
    }
  });
});

describe('interact', () => {
  it('starts the chapter of a leader who has one to begin', () => {
    expect(visit('resident', 'nilo', newGame(), catalog)).toEqual({ panel: null, action: { type: 'start', story: 'nilo' } });
  });

  it('leaves the usual sentence to a resident whom no story needs', () => {
    expect(visit('resident', 'ines', newGame(), catalog)).toBeNull();
  });

  it('opens the talk, the question and the delivery of the resident who waits, with nothing sent yet', () => {
    const talk = reach('nilo', 'nilo-1', 'talk-to-nilo');
    expect(visit('resident', 'nilo', talk, catalog)).toEqual({
      panel: { kind: 'talk', title: 'Nilo', lines: ['Ciao.'], action: { type: 'talk', resident: 'nilo' } },
      action: null,
    });
    expect(visit('resident', 'nilo', reach('nilo', 'nilo-3', 'pick-name'), catalog)).toMatchObject({
      panel: { kind: 'choice', question: 'Come si chiama?' },
      action: null,
    });
    const bring = { ...reach('teo', 'teo-2', 'bring-glass'), time: 'night' as const };
    expect(visit('resident', 'teo', bring, catalog)).toMatchObject({ panel: { kind: 'talk', action: { type: 'give', resident: 'teo' } }, action: null });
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

  it.each(['first', 'second'])('gives at the door the talk of the followed story when the shopkeeper is awaited by two, here the %s', (followed) => {
    const talks = ['first', 'second'].map((id): Step => ({ ...talkStep('baker'), id, lines: [id] }) as Step);
    const { catalog: busy, state } = withSteps(loadCatalog(), talks);
    const following = { ...state, followed: `story-${followed}` };
    expect(visit('place', 'bakery', following, busy)).toMatchObject({ panel: { lines: [followed] } });
    expect(visit('resident', 'baker', following, busy)).toMatchObject({ panel: { lines: [followed] } });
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
  });
});

describe('interactWithStory', () => {
  it('has nothing for a step where something must be found, and for a story that waits', () => {
    expect(interactWithStory('ines', reach('ines', 'ines-1', 'find-tape'), catalog)).toBeNull();
    expect(interactWithStory('ines', newGame(), catalog)).toBeNull();
  });
});

describe('panelsAfter', () => {
  const talk: Panel = { kind: 'talk', title: 'Nilo', lines: ['Ciao.'], action: null };

  it('opens the first talk of a chapter that begins', () => {
    const state = reach('nilo', 'nilo-1', 'talk-to-nilo');
    expect(panelsAfter([], { type: 'chapterStarted', story: 'nilo', id: 'nilo-1' }, state, catalog)).toMatchObject([{ kind: 'talk', lines: ['Ciao.'] }]);
  });

  it('counts a wrong order on the open puzzle, and turns it into a confirmation when it is right', () => {
    const state = reach('nilo', 'nilo-2', 'sort-morning');
    const { panel } = interactWithStory('nilo', state, catalog)!;
    const [wrong] = panelsAfter([panel!], { type: 'wrongOrder', story: 'nilo' }, state, catalog);
    expect(wrong).toEqual({ ...panel, wrongAnswers: 1 });

    const done = reach('nilo', 'nilo-2');
    expect(panelsAfter([wrong], { type: 'stepDone', story: 'nilo', id: 'sort-morning' }, done, catalog)).toEqual([
      { kind: 'talk', title: 'Un capitolo', lines: [texts['right-order']], action: null },
    ]);
  });

  it('closes the chapter in one panel, with what was won and what has opened, after the panels still to read', () => {
    const state = reach('nilo', 'nilo-3');
    const events = [
      { type: 'chapterDone', story: 'nilo', id: 'nilo-3' },
      { type: 'reward', item: 'ice-cream-lamp' },
      { type: 'storyDone', story: 'nilo', id: 'nilo' },
      { type: 'rollReady', piece: 'wood' },
      { type: 'rollReady', piece: 'beach' },
    ] as const;
    const panels = events.reduce<Panel[]>((queue, event) => panelsAfter(queue, event, state, catalog), [talk]);

    expect(panels).toEqual([
      talk,
      {
        kind: 'closing',
        title: 'Evviva!',
        lines: ['Hai finito «Un capitolo».', 'Hai vinto: Lampada gelato!', 'La storia di Nilo è completa!', texts['roll-ready']],
      },
    ]);
  });
});
