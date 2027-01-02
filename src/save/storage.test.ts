import { afterEach, describe, expect, it, vi } from 'vitest';
import { NEW_FLOWER_SHOP, type FlowerShopSave } from '../core/flower-shop';
import { newGame, type GameState } from '../core/state';
import { NEW_WARDROBE } from '../core/tickets';
import { FakeStorage } from '../test/fake-storage';
import v1BeforeFlowers from './fixtures/v1.json';
import { readState } from './migrate';
import { BROKEN_KEY_PREFIX, FLOWER_SHOP_KEY, loadGame, openStorage, replaceFlowerShopCopy, SAVE_KEY, saveGame } from './storage';

const NO_PIECES = { headPiece: 'none', bodyPiece: 'none', backPiece: 'none' };
const v1 = {
  ...v1BeforeFlowers,
  player: { ...v1BeforeFlowers.player, look: { ...v1BeforeFlowers.player.look, topShape: 'tshirt', bottomShape: 'trousers', ...NO_PIECES } },
  flowerShop: NEW_FLOWER_SHOP,
  picture: 'wood',
  wardrobe: NEW_WARDROBE,
};
const FLOWERS: FlowerShopSave = {
  state: { garden: ['sunflower', null], potStyles: ['forest', null], foundSeeds: ['pumpkin'], herbarium: ['sunflower'] },
  seeds: ['pumpkin'],
};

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
    expect(loadGame(null)).toEqual({ status: 'empty', state: newGame(), canOverwrite: true });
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

describe('the second copy of the flower shop', () => {
  const savedWithFlowers = (flowerShop = FLOWERS) => {
    const storage = new FakeStorage();
    expect(saveGame(storage, { ...readState(v1)!, flowerShop })).toBe('saved');
    return storage;
  };

  it('gives the flowers back after an older city has saved without them', () => {
    const storage = savedWithFlowers();
    storage.setItem(SAVE_KEY, JSON.stringify(v1BeforeFlowers));

    expect(loadGame(storage)).toEqual({ status: 'ok', state: { ...v1, flowerShop: FLOWERS }, canOverwrite: true });
  });

  it('does not count when the save has its own flower shop, even an empty one', () => {
    const storage = savedWithFlowers();
    storage.setItem(SAVE_KEY, JSON.stringify(v1));

    expect(loadGame(storage).state.flowerShop).toEqual(NEW_FLOWER_SHOP);
  });

  it.each(['{oops', 'null', '[]', '7'])('counts as missing when it is %s', (copy) => {
    const storage = storageWith(v1BeforeFlowers);
    storage.setItem(FLOWER_SHOP_KEY, copy);

    expect(loadGame(storage)).toEqual({ status: 'ok', state: v1, canOverwrite: true });
  });

  it.each([
    ['missing', 'empty', null],
    ['broken', 'unreadable', '{oops'],
    ['of a newer game', 'unreadable', JSON.stringify({ ...v1, version: 2 })],
  ])('gives the flowers back when the save is %s, and the next save keeps them', (_, status, text) => {
    const storage = savedWithFlowers();
    if (text === null) storage.removeItem(SAVE_KEY);
    else storage.setItem(SAVE_KEY, text);

    const loaded = loadGame(storage);
    expect(loaded.status).toBe(status);
    expect(loaded.state).toEqual({ ...newGame(), revision: loaded.state.revision, flowerShop: FLOWERS });

    expect(saveGame(storage, withItem(loaded.state, 'lamp'))).toBe('saved');
    expect(loadGame(storage)).toMatchObject({ status: 'ok', state: { items: ['lamp'], flowerShop: FLOWERS } });
    expect(JSON.parse(storage.getItem(FLOWER_SHOP_KEY)!)).toEqual(FLOWERS);
  });

  it('is written after the save, and only when there is something to keep', () => {
    const emptyStorage = savedWithFlowers(NEW_FLOWER_SHOP);
    expect(emptyStorage.writes).toEqual([SAVE_KEY]);
    expect(savedWithFlowers().writes).toEqual([SAVE_KEY, FLOWER_SHOP_KEY]);
    expect(savedWithFlowers({ state: null, seeds: ['pumpkin'] }).writes).toEqual([SAVE_KEY, FLOWER_SHOP_KEY]);
    expect(savedWithFlowers({ ...FLOWERS, seeds: [] }).writes).toEqual([SAVE_KEY, FLOWER_SHOP_KEY]);
  });

  it('is not touched by an empty flower shop or by a save that does not succeed', () => {
    const storage = savedWithFlowers();
    const { state } = loadGame(storage);
    const otherFlowers = { ...FLOWERS, seeds: ['rose'] };

    expect(saveGame(storage, { ...state, revision: 0, flowerShop: otherFlowers })).toBe('stale');
    expect(saveGame(storage, { ...state, flowerShop: NEW_FLOWER_SHOP })).toBe('saved');
    expect(JSON.parse(storage.getItem(FLOWER_SHOP_KEY)!)).toEqual(FLOWERS);
  });

  it.each<[string, FlowerShopSave]>([
    ['empty', NEW_FLOWER_SHOP],
    ['with its seeds only', { state: null, seeds: ['pumpkin'] }],
  ])('can be replaced by a flower shop %s, which is what a lost save then gets', (_, flowerShop) => {
    const storage = savedWithFlowers();
    replaceFlowerShopCopy(storage, flowerShop);
    expect(JSON.parse(storage.getItem(FLOWER_SHOP_KEY)!)).toEqual(flowerShop);

    storage.removeItem(SAVE_KEY);
    expect(loadGame(storage).state.flowerShop).toEqual(flowerShop);
  });

  it('stays as it is, without an error, when it cannot be replaced', () => {
    const storage = savedWithFlowers();
    storage.isFull = true;

    expect(() => replaceFlowerShopCopy(storage, NEW_FLOWER_SHOP)).not.toThrow();
    expect(JSON.parse(storage.getItem(FLOWER_SHOP_KEY)!)).toEqual(FLOWERS);
  });

  it('does not change the result of the save when it cannot be written', () => {
    const storage = new FakeStorage();
    const write = storage.setItem.bind(storage);
    vi.spyOn(storage, 'setItem').mockImplementation((key, value) => {
      if (key === FLOWER_SHOP_KEY) throw new DOMException('Storage is full', 'QuotaExceededError');
      write(key, value);
    });
    const state = { ...readState(v1)!, flowerShop: FLOWERS };

    expect(saveGame(storage, state)).toBe('saved');
    expect(storage.writes).toEqual([SAVE_KEY]);
    expect(loadGame(storage).state).toEqual({ ...state, revision: state.revision + 1 });
  });
});
