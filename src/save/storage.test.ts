import { afterEach, describe, expect, it, vi } from 'vitest';
import { newGame, type GameState } from '../core/state';
import { FakeStorage } from '../test/fake-storage';
import v1 from './fixtures/v1.json';
import { readState } from './migrate';
import { BROKEN_KEY_PREFIX, loadGame, openStorage, SAVE_KEY, saveGame } from './storage';

function storageWith(save: unknown): FakeStorage {
  return new FakeStorage({ [SAVE_KEY]: typeof save === 'string' ? save : JSON.stringify(save) });
}

function brokenCopies(storage: Storage): (string | null)[] {
  return Array.from({ length: storage.length }, (_, index) => storage.key(index)!)
    .filter((key) => key.startsWith(BROKEN_KEY_PREFIX))
    .map((key) => storage.getItem(key));
}

function blockedStorage(): FakeStorage {
  const storage = storageWith(v1);
  storage.isBlocked = true;
  return storage;
}

function withItem(state: GameState, item: string): GameState {
  return { ...state, items: [...state.items, item] };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('openStorage', () => {
  it('gives the storage of the browser', () => {
    expect(openStorage()).toBe(window.localStorage);
  });

  it('gives null when the browser denies access', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    expect(openStorage()).toBeNull();
  });
});

describe('loadGame', () => {
  it('starts a new game when nothing is saved', () => {
    expect(loadGame(new FakeStorage())).toEqual({ status: 'empty', state: newGame(), canOverwrite: true });
    expect(loadGame(null, true)).toEqual({ status: 'empty', state: newGame(true), canOverwrite: true });
  });

  it('reads the saved game', () => {
    expect(loadGame(storageWith(v1))).toEqual({ status: 'ok', state: v1, canOverwrite: true });
  });

  it('copies an unreadable save aside once and starts again', () => {
    const storage = storageWith('{oops');

    expect(loadGame(storage)).toEqual({ status: 'unreadable', state: newGame(), canOverwrite: true });
    loadGame(storage);

    expect(brokenCopies(storage)).toEqual(['{oops']);
  });

  it('keeps both copies when two saves break in the same millisecond', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1000);
    const storage = storageWith('{first');
    loadGame(storage);
    storage.setItem(SAVE_KEY, '{second');
    loadGame(storage);

    expect(brokenCopies(storage)).toEqual(['{first', '{second']);
  });

  it('leaves an unreadable save intact when it cannot be copied aside', () => {
    const storage = storageWith('{oops');
    storage.isFull = true;

    expect(loadGame(storage)).toMatchObject({ status: 'unreadable', canOverwrite: false });
    expect(saveGame(storage, newGame())).toBe('failed');
    expect(storage.getItem(SAVE_KEY)).toBe('{oops');
  });

  it('never throws when the storage is blocked', () => {
    expect(loadGame(blockedStorage())).toEqual({ status: 'unreadable', state: newGame(), canOverwrite: false });
  });

  it('can save again after a save of a newer game, which stays aside', () => {
    const newerSave = JSON.stringify({ ...v1, version: 2 });
    const storage = storageWith(newerSave);
    const { status, state } = loadGame(storage);

    expect(status).toBe('unreadable');
    expect(saveGame(storage, withItem(state, 'lamp'))).toBe('saved');
    expect(loadGame(storage).state.items).toEqual(['lamp']);
    expect(brokenCopies(storage)).toEqual([newerSave]);
  });
});

describe('saveGame', () => {
  it('writes the next revision, which can be read back', () => {
    const storage = new FakeStorage();
    const state = readState(v1)!;

    expect(saveGame(storage, state)).toBe('saved');
    expect(loadGame(storage).state).toEqual({ ...state, revision: state.revision + 1 });
  });

  it('never lets an old tab overwrite a newer one', () => {
    const storage = storageWith(v1);
    const firstTabState = withItem(loadGame(storage).state, 'from-first-tab');
    const secondTabState = withItem(loadGame(storage).state, 'from-second-tab');

    expect(saveGame(storage, secondTabState)).toBe('saved');
    expect(saveGame(storage, firstTabState)).toBe('stale');
    expect(loadGame(storage).state.items).toEqual(secondTabState.items);
  });

  it('fails without throwing when the storage is full, blocked or missing', () => {
    const fullStorage = storageWith(v1);
    fullStorage.isFull = true;
    const state = readState(v1)!;

    expect(saveGame(fullStorage, state)).toBe('failed');
    expect(loadGame(fullStorage).state).toEqual(v1);
    expect(saveGame(blockedStorage(), state)).toBe('failed');
    expect(saveGame(null, state)).toBe('failed');
  });

  it('copies aside a save that broke while the game was open', () => {
    const storage = storageWith('{oops');

    expect(saveGame(storage, newGame())).toBe('saved');
    expect(brokenCopies(storage)).toEqual(['{oops']);
  });

  it('refuses a state that could not be read back', () => {
    const storage = storageWith(v1);
    const state = readState(v1)!;

    expect(saveGame(storage, { ...state, where: { area: 'town', x: NaN, z: 0 } })).toBe('failed');
    expect(loadGame(storage).state).toEqual(v1);
  });

  it('touches only its own keys', () => {
    const storage = new FakeStorage({ 'other-game:data': '{oops', [SAVE_KEY]: '{oops' });
    const { state } = loadGame(storage);
    saveGame(storage, state);

    expect(storage.writes.every((key) => key.startsWith('top-pop:'))).toBe(true);
    expect(storage.getItem('other-game:data')).toBe('{oops');
  });
});
