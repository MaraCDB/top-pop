import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { buildStep, threeStoriesCatalog } from '../test/three-stories';
import { tinyCatalog } from '../test/tiny-catalog';
import { allOrders, findBlockedSteps, playUntil, solvingAction, type ChapterRef } from './playthrough';
import { availableChapter, cityLevel, rollStatus, unrollPiece } from './rules';
import type { Catalog, Step, Time } from './sheets';
import { newGame, type GameState } from './state';
import { advanceStory, currentStep, helpTarget } from './story';

const catalog = threeStoriesCatalog();
const nameOf = ({ chapter }: ChapterRef) => chapter;

const unrollReady = (state: GameState) => Object.keys(catalog.pieces).reduce((open, piece) => unrollPiece(open, catalog, piece), state);

function playChapterAtWrongTime(state: GameState, { story, chapter }: ChapterRef): GameState {
  expect(availableChapter(state, catalog, story)?.id).toBe(chapter);
  let played = advanceStory(state, catalog, { type: 'start', story }).state;
  for (let step = currentStep(played, catalog, story); step; step = currentStep(played, catalog, story)) {
    const { time } = helpTarget(played, catalog, story)!;
    const wrongTime: Time = time === 'night' ? 'day' : 'night';
    const helped = { ...played, time: time ?? wrongTime };
    if (time !== null && 'resident' in step) {
      const late = { ...played, time: wrongTime };
      expect(advanceStory(late, catalog, solvingAction(story, step)).state).toBe(late);
    }
    played = advanceStory(helped, catalog, solvingAction(story, step)).state;
  }
  return unrollReady(played);
}

describe('allOrders', () => {
  it('gives the 21 orders of the three stories, all complete and different', () => {
    const orders = allOrders(catalog).map((order) => order.map(nameOf));

    expect(orders).toHaveLength(21);
    expect(new Set(orders.map((order) => order.join())).size).toBe(21);
    for (const order of orders) {
      expect(order).toHaveLength(9);
      expect(new Set(order).size).toBe(9);
      expect(order[0]).toBe('nilo-1');
      expect(order[8]).toBe('ines-3');
    }
  });

  it('can be finished with the wrong time before each step, thanks to the help', () => {
    for (const order of allOrders(catalog)) {
      expect(cityLevel(order.reduce(playChapterAtWrongTime, newGame()), catalog)).toBe(9);
    }
  });

  it('opens the wood and then the beach of the real city in every order, each one right after the chapter that gives it', () => {
    const city = loadCatalog();

    for (const order of allOrders(city)) {
      const openings: string[][] = [];
      order.reduce((state, target) => {
        const played = playUntil(city, state, target);
        const ready = Object.keys(city.pieces).filter((piece) => rollStatus(played, city, piece) === 'ready');
        openings.push(...ready.map((piece) => [target.chapter, piece]));
        return ready.reduce((open, piece) => unrollPiece(open, city, piece), played);
      }, newGame());
      expect(openings, order.map(nameOf).join()).toEqual([
        ['nilo-3', 'wood'],
        ['ines-3', 'beach'],
      ]);
    }
  });

  it('gives one empty order without stories', () => {
    expect(allOrders({ ...catalog, stories: {} })).toEqual([[]]);
  });
});

describe('playUntil', () => {
  it('finishes a chapter, or stops where one of its steps begins', () => {
    const tiny = tinyCatalog();
    const atSearch = playUntil(tiny, newGame(), { story: 'nilo', chapter: 'nilo-1', step: 'search' });
    expect(atSearch.stories.nilo).toEqual({ done: [], step: 'search', hint: 1, choices: {} });

    const finished = playUntil(tiny, atSearch, { story: 'nilo', chapter: 'nilo-1' });
    expect(finished.stories.nilo).toEqual({ done: ['nilo-1'], step: null, hint: 1, choices: {} });
    expect(playUntil(tiny, finished, { story: 'nilo', chapter: 'nilo-1', step: 'ask' })).toBe(finished);
  });

  it('plays first what the chapter waits for', () => {
    const atTeo = playUntil(catalog, newGame(), { story: 'teo', chapter: 'teo-1', step: 'talk-to-teo' });
    expect(atTeo.unrolled).toEqual(['wood']);
    expect(atTeo.time).toBe('night');
    expect(atTeo.stories.nilo.done).toHaveLength(3);
    expect(atTeo.stories.ines).toBeUndefined();

    const finale = playUntil(catalog, newGame(), { story: 'finale', chapter: 'finale-1' });
    expect(cityLevel(finale, catalog)).toBe(9);
    expect(rollStatus(finale, catalog, 'beach')).toBe('open');
  });

  it('goes on from a state with several stories in progress', () => {
    const inProgress = ['nilo', 'ines'].reduce(
      (state, story) => advanceStory(state, catalog, { type: 'start', story }).state,
      playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-1' }),
    );

    expect(playUntil(catalog, inProgress, { story: 'nilo', chapter: 'nilo-2' }).stories).toMatchObject({
      nilo: { done: ['nilo-1', 'nilo-2'] },
      ines: { done: [], step: 'find-tape' },
    });
  });

  it('throws when the point cannot be reached', () => {
    expect(() => playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-9' })).toThrow('nilo/nilo-9');
    expect(() => playUntil(catalog, newGame(), { story: 'nobody', chapter: 'one' })).toThrow('nobody/one');
    expect(() => playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-1', step: 'typo' })).toThrow('nilo/nilo-1/typo');
    expect(() => playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-2', step: 'talk-to-nilo' })).toThrow('nilo/nilo-2/talk-to-nilo');

    const tiny = tinyCatalog();
    const atSearch = playUntil(tiny, newGame(), { story: 'nilo', chapter: 'nilo-1', step: 'search' });
    expect(() => playUntil(tiny, atSearch, { story: 'nilo', chapter: 'nilo-1', step: 'ask' })).toThrow('nilo/nilo-1/ask');
  });
});

describe('findBlockedSteps', () => {
  function blockedIn(change: (changed: Catalog) => void) {
    const changed = threeStoriesCatalog();
    change(changed);
    return { blocked: findBlockedSteps(changed), orders: allOrders(changed) };
  }

  it('finds none when every story can be finished', () => {
    expect(findBlockedSteps(catalog)).toEqual([]);
  });

  it('finds a resident who is away at the time of the chapter, unless they are in the cast', () => {
    const { blocked, orders } = blockedIn(({ stories }) => (stories.teo.chapters[1].time = 'day'));
    expect(blocked).toEqual([
      { story: 'teo', chapter: 'teo-2', step: 'bring-glass', isStarted: true },
      { story: 'finale', chapter: 'finale-1', step: 'watch', isStarted: false },
      { story: 'ines', chapter: 'ines-3', step: 'talk-to-ines', isStarted: false },
    ]);
    expect(Math.max(...orders.map((order) => order.length))).toBe(6);

    const withCast = blockedIn(({ stories }) => {
      stories.teo.chapters[1].time = 'day';
      stories.teo.chapters[1].steps[0].cast = [{ resident: 'teo', at: { area: 'wood', x: 20, z: 3 } }];
    });
    expect(withCast.blocked).toEqual([]);
  });

  it('finds a step in an area that is still closed when the chapter starts', () => {
    const { blocked } = blockedIn(({ stories }) => {
      stories.ines.chapters[1].steps = [buildStep('too-early', { area: 'wood', x: 20, z: 3 }, { kind: 'use', node: 'bench-1', line: 'Fatto.' })];
    });

    expect(blocked).toEqual([{ story: 'ines', chapter: 'ines-2', step: 'too-early', isStarted: true }]);
  });

  it('finds a step that is blocked in only one of the 21 orders', () => {
    const { blocked, orders } = blockedIn(({ places, stories }) => {
      places.shop = { ...places.home, id: 'shop', opens: { cityLevel: 3 } };
      stories.ines.chapters[1].steps[0].guide = { area: 'shop', x: 0, z: 0 };
    });

    expect(blocked).toEqual([{ story: 'ines', chapter: 'ines-2', step: 'use-bench', isStarted: true }]);
    const names = orders.map((order) => order.map(nameOf).join());
    const missing = allOrders(catalog).map((order) => order.map(nameOf).join()).filter((order) => !names.includes(order));
    expect(missing).toEqual([expect.stringMatching(/^nilo-1,ines-1,ines-2,/)]);
  });

  it('finds a resident or a node in an area that is still closed, even when the guide is in an open one', () => {
    const inTown = { area: 'town', x: 0, z: 3 };
    const inWood = { area: 'wood', x: 20, z: 3 };
    const blockedStart = (step: Step, change: (changed: Catalog) => void = () => {}) =>
      blockedIn((changed) => {
        changed.stories.nilo.chapters[0].steps = [step];
        change(changed);
      }).blocked.some(({ step: name, isStarted }) => name === step.id && isStarted);
    const talkToTeo = buildStep('meet-teo', inTown, { kind: 'talk', resident: 'teo', lines: ['Ciao.'] });
    const useBench = buildStep('use-it', inTown, { kind: 'use', node: 'bench-1', line: 'Fatto.' });

    expect(blockedStart(talkToTeo)).toBe(true);
    expect(blockedStart({ ...talkToTeo, cast: [{ resident: 'teo', at: inTown }] })).toBe(false);
    expect(blockedStart({ ...talkToTeo, cast: [{ resident: 'teo', at: inWood }] })).toBe(true);
    expect(blockedStart(useBench)).toBe(false);
    expect(blockedStart(useBench, ({ pieces }) => pieces.wood.nodes.push(...pieces.town.nodes.splice(0)))).toBe(true);
    expect(blockedStart({ ...useBench, node: 'home-plant' } as Step, ({ places }) => (places.home.opens = { cityLevel: 1 }))).toBe(true);
  });

  it('finds the finale that cannot be played', () => {
    const { blocked, orders } = blockedIn(({ stories }) => (stories.finale.chapters[0].condition = { cityLevel: 10 }));

    expect(blocked).toEqual([{ story: 'finale', chapter: 'finale-1', step: 'watch', isStarted: false }]);
    expect(orders).toHaveLength(21);
  });
});
