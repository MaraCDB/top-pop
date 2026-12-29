import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newGame, type GameState } from '../core/state';
import type { GameEvent } from '../core/story';
import { FLOWER_SHOP_KEY, loadGame, SAVE_KEY } from '../save/storage';
import { FakeStorage } from '../test/fake-storage';
import { tinyCatalog } from '../test/tiny-catalog';
import { createGame } from './game';

const today = new Date('2027-03-14T10:00:00');

function startGame(storage: Storage | null, asksForLessMotion?: boolean) {
  return createGame(tinyCatalog(), storage, () => today, asksForLessMotion);
}

const addItem = (item: string) => (state: GameState) => ({ ...state, items: [...state.items, item] });
const moveTo = (x: number) => (state: GameState) => ({ ...state, where: { ...state.where, x } });

function showPage(visibility: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
  document.dispatchEvent(new Event('visibilitychange'));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('createGame', () => {
  it('starts a new game without writing anything', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);

    expect(game.state).toEqual(newGame());
    expect(game.saveStatus).toBe('saved');
    expect(game.now()).toBe(today);
    expect(game.catalog).toEqual(tinyCatalog());
    expect(storage.writes).toEqual([]);
  });

  it('saves a change at once and tells the listeners', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    const listener = vi.fn();
    const unsubscribe = game.subscribe(listener);

    game.change(addItem('lamp'));
    game.change(addItem('poster'));

    expect(game.state).toEqual({ ...newGame(), items: ['lamp', 'poster'], revision: 2 });
    expect(loadGame(storage).state).toEqual(game.state);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    game.change(addItem('rug'));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('follows the device in a saved game until the player chooses to be calm or not', () => {
    const storage = new FakeStorage();
    const game = startGame(storage, false);
    game.change(addItem('lamp'));
    expect(game.isCalm).toBe(false);
    expect(startGame(storage, true).isCalm).toBe(true);

    for (const calm of [true, false]) {
      startGame(storage).change((state) => ({ ...state, settings: { ...state.settings, calm } }));
      expect(startGame(storage, !calm).isCalm).toBe(calm);
    }
  });

  it('does nothing when the update returns the same state', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    const listener = vi.fn();
    game.subscribe(listener);

    game.change((state) => state);

    expect(listener).not.toHaveBeenCalled();
    expect(storage.writes).toEqual([]);
  });

  it('plays the stories, saves them and tells their events after the save', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    const savedSteps: (string | null)[] = [];
    const listener = vi.fn(() => void savedSteps.push(loadGame(storage).state.stories.nilo.step));
    const unsubscribe = game.onEvent(listener);

    game.story({ type: 'start', story: 'nilo' });
    game.story({ type: 'talk', story: 'nilo', resident: 'nilo' });

    expect(listener.mock.calls).toEqual([
      [{ type: 'chapterStarted', story: 'nilo', id: 'nilo-1' }],
      [{ type: 'stepDone', story: 'nilo', id: 'ask' }],
    ]);
    expect(savedSteps).toEqual(['ask', 'search']);

    unsubscribe();
    game.story({ type: 'take', object: 'lost-flower' });
    expect(game.state.stories.nilo.done).toEqual(['nilo-1']);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('tells every listener the events in order, even when one plays on while they are sent', () => {
    const game = startGame(new FakeStorage());
    const playOn = vi.fn((event: GameEvent) => {
      if (event.type === 'chapterStarted') game.story({ type: 'talk', story: 'nilo', resident: 'nilo' });
      if (event.type === 'stepDone' && event.id === 'ask') game.story({ type: 'take', object: 'lost-flower' });
    });
    const heard: string[] = [];
    game.onEvent(playOn);
    game.onEvent(({ type }) => void heard.push(type));

    game.story({ type: 'start', story: 'nilo' });

    expect(heard).toEqual(['chapterStarted', 'stepDone', 'stepDone', 'chapterDone', 'storyDone']);
    expect(playOn.mock.calls.map(([{ type }]) => type)).toEqual(heard);
  });

  it('keeps the order of the events when a listener of the state plays on', () => {
    const game = startGame(new FakeStorage());
    const heard: string[] = [];
    game.onEvent(({ type }) => void heard.push(type));
    game.subscribe(() => game.story({ type: 'talk', story: 'nilo', resident: 'nilo' }));

    game.story({ type: 'start', story: 'nilo' });

    expect(heard).toEqual(['chapterStarted', 'stepDone']);
  });

  it('copes with listeners that leave, come back or fail while an event is sent', () => {
    const game = startGame(new FakeStorage());
    const removed = vi.fn();
    const returning = vi.fn(() => {
      leave();
      leave = game.onEvent(returning);
      removeOther();
    });
    let leave = game.onEvent(returning);
    const removeOther = game.onEvent(removed);

    game.story({ type: 'start', story: 'nilo' });
    expect(returning).toHaveBeenCalledTimes(1);
    expect(removed).not.toHaveBeenCalled();

    const failing = game.onEvent(() => {
      throw new Error('broken listener');
    });
    expect(() => game.story({ type: 'talk', story: 'nilo', resident: 'nilo' })).toThrow('broken listener');
    failing();
    returning.mockClear();
    game.story({ type: 'take', object: 'lost-flower' });
    expect(returning.mock.calls.map(([event]: unknown[]) => (event as GameEvent).type)).toEqual(['stepDone', 'chapterDone', 'storyDone']);
  });

  it('writes nothing for an action that no story needs', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    const listener = vi.fn();
    game.subscribe(listener);
    game.onEvent(listener);

    game.story({ type: 'use', node: 'bench-1' });

    expect(listener).not.toHaveBeenCalled();
    expect(storage.writes).toEqual([]);
  });

  it('keeps its own revision when an update replaces the whole state', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    game.change(addItem('lamp'));

    game.change(() => ({ ...newGame(), revision: 900 }));

    expect(game.state.revision).toBe(2);
    expect(game.saveStatus).toBe('saved');
  });

  it('writes ten position changes within 5 seconds once', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);

    for (let step = 1; step <= 10; step += 1) {
      game.change(moveTo(step));
      vi.advanceTimersByTime(400);
    }
    expect(game.state.where.x).toBe(10);
    expect(storage.writes).toEqual([]);

    vi.advanceTimersByTime(20000);
    expect(storage.writes).toEqual([SAVE_KEY]);
    expect(loadGame(storage).state.where.x).toBe(10);
  });

  it('writes the position again when the player moves after a save', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);

    game.change(moveTo(1));
    vi.advanceTimersByTime(5000);
    game.change(moveTo(2));
    vi.advanceTimersByTime(4999);
    expect(storage.writes).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(storage.writes).toHaveLength(2);
    expect(loadGame(storage).state.where.x).toBe(2);
  });

  it('saves the position with any other change and does not write it again', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);

    game.change(moveTo(4));
    game.change(addItem('lamp'));
    vi.advanceTimersByTime(20000);

    expect(storage.writes).toEqual([SAVE_KEY]);
    expect(loadGame(storage).state).toMatchObject({ where: { x: 4 }, items: ['lamp'] });
  });

  it('saves the position when the page is hidden, only if it is not saved yet', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    game.change(moveTo(4));

    showPage('visible');
    expect(storage.writes).toEqual([]);

    showPage('hidden');
    expect(loadGame(storage).state.where.x).toBe(4);

    showPage('hidden');
    vi.advanceTimersByTime(20000);
    expect(storage.writes).toEqual([SAVE_KEY]);
  });

  it('never overwrites the progress of a newer tab, and continues from it on request', () => {
    const storage = new FakeStorage();
    const oldTab = startGame(storage);
    const newTab = startGame(storage);
    const listener = vi.fn();
    oldTab.subscribe(listener);
    newTab.change(addItem('from-new-tab'));

    oldTab.change(addItem('from-old-tab'));
    oldTab.change(moveTo(9));
    vi.advanceTimersByTime(20000);
    showPage('hidden');

    expect(oldTab.saveStatus).toBe('stale');
    expect(loadGame(storage).state).toEqual(newTab.state);

    listener.mockClear();
    oldTab.continueHere();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(oldTab.saveStatus).toBe('saved');
    expect(oldTab.state).toEqual(newTab.state);

    oldTab.change(addItem('lamp'));
    expect(oldTab.saveStatus).toBe('saved');
    expect(loadGame(storage).state.items).toEqual(['from-new-tab', 'lamp']);
    newTab.change(addItem('late'));
    expect(newTab.saveStatus).toBe('stale');
  });

  it('tells the listeners when a delayed save finds a newer tab', () => {
    const storage = new FakeStorage();
    const oldTab = startGame(storage);
    const newTab = startGame(storage);
    oldTab.change(moveTo(9));
    newTab.change(addItem('lamp'));
    const listener = vi.fn();
    oldTab.subscribe(listener);

    vi.advanceTimersByTime(5000);

    expect(oldTab.saveStatus).toBe('stale');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps the progress in memory when the device has none left to continue from', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    game.change(addItem('lamp'));
    storage.clear();

    game.continueHere();

    expect(game.state.items).toEqual(['lamp']);
    expect(loadGame(storage).state.items).toEqual(['lamp']);
  });

  it('does not replace the progress of a newer version of the game', () => {
    const newerSave = JSON.stringify({ ...newGame(), version: 2, revision: 40 });
    const storage = new FakeStorage();
    const game = startGame(storage);
    storage.setItem(SAVE_KEY, newerSave);

    game.change(addItem('lamp'));
    game.continueHere();

    expect(game.saveStatus).toBe('stale');
    expect(storage.getItem(SAVE_KEY)).toBe(newerSave);
  });

  it('works without a storage', () => {
    const game = startGame(null);
    expect(game.saveStatus).toBe('failed');

    game.change(addItem('lamp'));
    game.continueHere();

    expect(game.state.items).toEqual(['lamp']);
    expect(game.saveStatus).toBe('failed');
  });

  it('writes nothing over an unreadable save that could not be copied aside', () => {
    const storage = new FakeStorage({ [SAVE_KEY]: '{oops' });
    storage.isFull = true;
    const game = startGame(storage);
    expect(game.saveStatus).toBe('failed');

    game.change(addItem('lamp'));

    expect(game.state.items).toEqual(['lamp']);
    expect(game.saveStatus).toBe('failed');
    expect(storage.getItem(SAVE_KEY)).toBe('{oops');
  });

  it('saves again as soon as the storage has room', () => {
    const storage = new FakeStorage();
    const game = startGame(storage);
    storage.isFull = true;
    game.change(addItem('lamp'));
    expect(game.saveStatus).toBe('failed');

    storage.isFull = false;
    showPage('hidden');

    expect(game.saveStatus).toBe('saved');
    expect(loadGame(storage).state.items).toEqual(['lamp']);
  });
});

describe('restartFlowerShop', () => {
  const GARDEN = { garden: ['rosa'], potStyles: [null], foundSeeds: ['rosa'] };
  const EMPTIED = { state: null, seeds: ['rosa'] };
  const LAB_KEY = 'fiori.v1';
  const LAB_TEXT = 'the flowers of the Lab';

  function startWithFlowers() {
    const storage = new FakeStorage({ [LAB_KEY]: LAB_TEXT });
    const game = startGame(storage);
    game.change((state) => ({ ...state, items: ['lamp'], flowerShop: { state: GARDEN, seeds: ['rosa'] } }));
    const copy = () => JSON.parse(storage.getItem(FLOWER_SHOP_KEY)!);
    return { storage, game, copy };
  }

  it('empties the flowers, keeps the seeds and everything else, and replaces the second copy', () => {
    const { storage, game, copy } = startWithFlowers();
    const before = game.state;
    const read = vi.spyOn(storage, 'getItem');
    storage.writes = [];
    game.restartFlowerShop();

    expect(game.state).toEqual({ ...before, flowerShop: EMPTIED, revision: before.revision + 1 });
    expect(game.saveStatus).toBe('saved');
    expect(loadGame(storage).state).toEqual(game.state);
    expect(copy()).toEqual(EMPTIED);
    expect(read).not.toHaveBeenCalledWith(LAB_KEY);
    expect(storage.writes).not.toContain(LAB_KEY);
    expect(storage.getItem(LAB_KEY)).toBe(LAB_TEXT);
  });

  it('empties the flowers in memory and leaves the second copy when the save fails', () => {
    const { storage, game, copy } = startWithFlowers();
    const write = storage.setItem.bind(storage);
    vi.spyOn(storage, 'setItem').mockImplementation((key, value) => {
      if (key === SAVE_KEY) throw new DOMException('Storage is full', 'QuotaExceededError');
      write(key, value);
    });
    game.restartFlowerShop();

    expect(game.saveStatus).toBe('failed');
    expect(game.state.flowerShop).toEqual(EMPTIED);
    expect(copy()).toEqual({ state: GARDEN, seeds: ['rosa'] });
    expect(storage.getItem(LAB_KEY)).toBe(LAB_TEXT);
  });

  it('writes nothing when another tab has newer progress', () => {
    const { storage, game, copy } = startWithFlowers();
    startGame(storage).change(addItem('poster'));
    storage.writes = [];
    game.restartFlowerShop();

    expect(game.saveStatus).toBe('stale');
    expect(storage.writes).toEqual([]);
    expect(copy()).toEqual({ state: GARDEN, seeds: ['rosa'] });
  });

  it('starts the flowers again without any storage', () => {
    const game = startGame(null);
    game.change((state) => ({ ...state, flowerShop: { state: GARDEN, seeds: ['rosa'] } }));
    game.restartFlowerShop();

    expect(game.saveStatus).toBe('failed');
    expect(game.state.flowerShop).toEqual(EMPTIED);
  });
});
