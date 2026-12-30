import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { tinyCatalog } from '../test/tiny-catalog';
import { addCatch, castLine, countCatches, listCatches, NOT_FISHING, pull, tickFishing, type Fishing } from './fishing';
import { newGame, type GameState } from './state';

const catalog = tinyCatalog();
const ids = Object.keys(catalog.catches);
const ALMOST_ONE = 1 - Number.EPSILON;
const bite: Fishing = tickFishing(castLine(() => 0), 2, false);
const withCatches = (...catches: string[]): GameState => catches.reduce(addCatch, newGame());

function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state / 2 ** 31;
  };
}

function inOrder(...numbers: number[]): () => number {
  const next = vi.fn<() => number>();
  for (const number of numbers) next.mockReturnValueOnce(number);
  return next;
}

describe('castLine', () => {
  it('waits from 2 to 5 seconds', () => {
    expect(castLine(() => 0)).toEqual({ phase: 'waiting', left: 2, catchId: null });
    expect(castLine(() => 0.5).left).toBeCloseTo(3.5);
    expect(castLine(() => ALMOST_ONE).left).toBeCloseTo(5);
  });
});

describe('tickFishing', () => {
  it('brings the bite only when the wait is over', () => {
    const waiting = castLine(() => 0);

    expect(tickFishing(waiting, 1.99, false).phase).toBe('waiting');
    expect(tickFishing(waiting, 2, false).phase).toBe('bite');
  });

  it.each([
    ['1.2', false],
    ['2.4', true],
  ])('leaves %s seconds to pull, with calm %s', (seconds, isCalm) => {
    const bitten = tickFishing(castLine(() => 0), 2, isCalm);

    expect(tickFishing(bitten, Number(seconds) - 0.01, isCalm).phase).toBe('bite');
    expect(tickFishing(bitten, Number(seconds), isCalm)).toEqual({ phase: 'missed', left: 0.4, catchId: null });
  });

  it('gives a whole bite also after one long step in the wait', () => {
    const late = tickFishing(castLine(() => 0), 60, false);

    expect(late).toEqual(bite);
    expect(tickFishing(late, 60, false).phase).toBe('missed');
  });

  it('runs down the 0.4 seconds after an escape and no further, and stays there', () => {
    const missed = tickFishing(bite, 2, false);
    const almostOver = tickFishing(missed, 0.3, false);

    expect(almostOver.phase).toBe('missed');
    expect(almostOver.left).toBeCloseTo(0.1);
    for (const fishing of [missed, almostOver]) expect(tickFishing(fishing, 60, false)).toEqual({ phase: 'missed', left: 0, catchId: null });
  });

  it('changes nothing before the throw, when the time after an escape is over, and after a catch', () => {
    const missed = tickFishing(tickFishing(bite, 2, false), 0.4, false);
    const caught = pull(bite, newGame(), catalog, () => 0);

    for (const fishing of [NOT_FISHING, missed, caught]) expect(tickFishing(fishing, 60, false)).toBe(fishing);
  });
});

describe('pull', () => {
  it('catches only during the bite', () => {
    const waiting = castLine(() => 0);
    const missed = tickFishing(bite, 2, false);

    for (const fishing of [NOT_FISHING, waiting, missed]) expect(pull(fishing, newGame(), catalog, () => 0)).toBe(fishing);
    expect(pull(bite, newGame(), catalog, () => 0)).toEqual({ phase: 'caught', left: 0, catchId: ids[0] });
  });

  it('always gives something new the first time', () => {
    for (const number of [0, 0.3, 0.7, ALMOST_ONE]) expect(ids).toContain(pull(bite, newGame(), catalog, () => number).catchId);
  });

  it('gives something new six times out of ten, otherwise something known', () => {
    const [first, second, third] = ids;
    const state = withCatches(second);

    expect(pull(bite, state, catalog, inOrder(0.59, 0)).catchId).toBe(first);
    expect(pull(bite, state, catalog, inOrder(0.59, 0.99)).catchId).toBe(third);
    expect(pull(bite, state, catalog, inOrder(0.6, 0.99)).catchId).toBe(second);
  });

  it('gives any of them when all are known', () => {
    const state = withCatches(...ids);
    const given = [0, 0.5, ALMOST_ONE].map((number) => pull(bite, state, catalog, () => number).catchId);

    expect(given).toEqual(ids);
  });

  it.each([
    ['the invented catches', catalog],
    ['the catches of the game', loadCatalog()],
  ])('lets %s all come out within 200 throws', (_, source) => {
    const random = seededRandom(18);
    let state = newGame();
    for (let count = 0; count < 200; count += 1) {
      const bitten = tickFishing(castLine(random), 5, false);
      state = addCatch(state, pull(bitten, state, source, random).catchId!);
    }

    expect([...state.album.catches].sort()).toEqual(Object.keys(source.catches).sort());
  });
});

describe('the album of the catches', () => {
  it('keeps a catch once, and leaves the rest of the game as it is', () => {
    const before = newGame();
    const after = addCatch(before, ids[0]);

    expect(after).toEqual({ ...before, album: { ...before.album, catches: [ids[0]] } });
    expect(before.album.catches).toEqual([]);
    expect(addCatch(after, ids[0])).toBe(after);
  });

  it('lists every catch by its number and tells which ones are there', () => {
    const list = listCatches(withCatches('left-boot'), catalog);

    expect(list.map(({ sheet, isCaught }) => [sheet.number, sheet.id, isCaught])).toEqual([
      [2, 'old-comb', false],
      [5, 'left-boot', true],
      [9, 'shy-squid', false],
    ]);
  });

  it('counts only the catches that the game has', () => {
    expect(countCatches('{count} di {total}', newGame(), catalog)).toBe('0 di 3');
    expect(countCatches('{count} di {total}', withCatches('left-boot', 'gone-fish'), catalog)).toBe('1 di 3');
    expect(countCatches('{count} di {total}', withCatches(...ids), catalog)).toBe('3 di 3');
  });
});
