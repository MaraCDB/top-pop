import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '../app/game';
import { dayKey } from '../core/calendar';
import { progressOf, rollStatus, unrollPiece } from '../core/rules';
import { visibleSigns } from '../core/signs';
import { newGame } from '../core/state';
import { BROKEN_KEY_PREFIX, loadGame, SAVE_KEY } from '../save/storage';
import { FakeStorage } from '../test/fake-storage';
import { threeStoriesCatalog } from '../test/three-stories';
import { chooseDay, goToPoint, PREVIEW_KEY, previewClock, previewStorage, restart, setPieceChoice } from './session';

const REAL_SAVE = JSON.stringify({ ...newGame(), revision: 7, items: ['keep-me'] });

function previewGame(catalog = threeStoriesCatalog()) {
  const storage = new FakeStorage({ [SAVE_KEY]: REAL_SAVE });
  const reads = vi.spyOn(storage, 'getItem');
  const game = createGame(catalog, previewStorage(storage), previewClock);
  const expectRealSaveUntouched = () => {
    expect(reads.mock.calls.map(([key]) => key)).not.toContain(SAVE_KEY);
    expect(storage.writes).not.toContain(SAVE_KEY);
    reads.mockRestore();
    expect(storage.getItem(SAVE_KEY)).toBe(REAL_SAVE);
  };
  return { game, storage, expectRealSaveUntouched };
}

afterEach(() => {
  chooseDay(null);
  vi.restoreAllMocks();
});

describe('the storage of the preview', () => {
  it('starts from a new game and leaves the real progress alone', () => {
    const { game, storage, expectRealSaveUntouched } = previewGame();
    expect(game.state.items).toEqual([]);
    game.change((state) => ({ ...state, time: 'night' }));
    expect(storage.writes).toEqual([PREVIEW_KEY]);
    expectRealSaveUntouched();
  });

  it('keeps the copy of a broken save under its own prefix', () => {
    const storage = new FakeStorage({ [SAVE_KEY]: REAL_SAVE, [PREVIEW_KEY]: 'broken', [`${BROKEN_KEY_PREFIX}1`]: 'broken' });
    const wrapped = previewStorage(storage)!;
    expect(loadGame(wrapped).status).toBe('unreadable');
    expect(loadGame(wrapped).status).toBe('unreadable');
    expect(storage.writes).toHaveLength(1);
    expect(storage.writes[0].startsWith(`${PREVIEW_KEY}:${BROKEN_KEY_PREFIX}`)).toBe(true);
    expect(wrapped.length).toBe(2);
    wrapped.clear();
    expect(storage.getItem(SAVE_KEY)).toBe(REAL_SAVE);
    expect(storage.length).toBe(2);
  });

  it('is missing when the storage of the browser is', () => {
    expect(previewStorage(null)).toBeNull();
  });
});

describe('the clock of the preview', () => {
  it('shows the chosen day, then today again', () => {
    chooseDay('2027-10-15');
    expect(dayKey(previewClock())).toBe('2027-10-15');
    chooseDay(null);
    expect(dayKey(previewClock())).toBe(dayKey(new Date()));
  });
});

describe('a point of a story', () => {
  it('brings the game to chapter 2 of Ines and leaves the real progress alone', () => {
    const { game, expectRealSaveUntouched } = previewGame();
    expect(goToPoint(game, { story: 'ines', chapter: 'ines-2', step: 'use-bench' })).toBe(true);
    expect(progressOf(game.state, 'ines')).toMatchObject({ done: ['ines-1'], step: 'use-bench' });
    expect(game.state.followed).toBe('ines');
    expectRealSaveUntouched();
  });

  it('goes back to an earlier point, playing again from the beginning', () => {
    const { game } = previewGame();
    goToPoint(game, { story: 'nilo', chapter: 'nilo-3' });
    expect(goToPoint(game, { story: 'nilo', chapter: 'nilo-1', step: 'talk-to-nilo' })).toBe(true);
    expect(progressOf(game.state, 'nilo').done).toEqual([]);
  });

  it('keeps the progress when the point cannot be reached', () => {
    const { game } = previewGame();
    goToPoint(game, { story: 'nilo', chapter: 'nilo-1' });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(goToPoint(game, { story: 'ines', chapter: 'ines-2', step: 'nowhere' })).toBe(false);
    expect(progressOf(game.state, 'nilo').done).toEqual(['nilo-1']);
  });
});

describe('the pieces of the city', () => {
  const withoutStories = () => ({ ...threeStoriesCatalog(), stories: {} });

  it('makes the wood ready to unroll, opens it and closes it again, without stories', () => {
    const { game, expectRealSaveUntouched } = previewGame(withoutStories());
    const status = () => rollStatus(game.state, game.catalog, 'wood');
    const listener = vi.fn();
    game.subscribe(listener);

    expect(status()).toBe('locked');
    setPieceChoice(game, 'wood', 'ready');
    expect(status()).toBe('ready');
    expect(unrollPiece(game.state, game.catalog, 'wood').unrolled).toEqual(['wood']);

    setPieceChoice(game, 'wood', 'open');
    expect(status()).toBe('open');
    expect(game.state.unrolled).toEqual(['wood']);

    setPieceChoice(game, 'wood', 'locked');
    expect(status()).toBe('locked');
    expect(listener).toHaveBeenCalledTimes(3);
    expectRealSaveUntouched();
  });

  it('takes the player back to town when their piece is closed', () => {
    const { game } = previewGame(withoutStories());
    setPieceChoice(game, 'wood', 'open');
    game.change((state) => ({ ...state, where: { area: 'wood', x: 20, z: 0 } }));
    setPieceChoice(game, 'wood', 'locked');
    expect(game.state.where).toEqual(newGame().where);
  });

  it('takes the player in front of a roll that is made ready', () => {
    const { game } = previewGame(withoutStories());
    setPieceChoice(game, 'wood', 'ready');
    const [roll] = visibleSigns(game.state, game.catalog);
    expect(game.state.where).toEqual(roll.spot);
    expect(roll).toMatchObject({ kind: 'roll', piece: 'wood' });
  });

  it('gives the sheets their own conditions back on restart', () => {
    const { game } = previewGame(withoutStories());
    setPieceChoice(game, 'wood', 'ready');
    restart(game);
    expect(game.catalog.pieces.wood.opens).toEqual({ stars: { nilo: 3 } });
    expect(game.state.unrolled).toEqual([]);
  });

  it('gives the sheets their own conditions back before a point of a story', () => {
    const { game } = previewGame();
    setPieceChoice(game, 'wood', 'locked');
    expect(goToPoint(game, { story: 'teo', chapter: 'teo-1', step: 'talk-to-teo' })).toBe(true);
    expect(game.state.unrolled).toContain('wood');
  });
});
