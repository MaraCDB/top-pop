import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createGame } from '../app/game';
import { solvingAction } from '../core/playthrough';
import { availableChapter, isStoryOver, rollStatus } from '../core/rules';
import { visibleSigns } from '../core/signs';
import { currentStep } from '../core/story';
import { saveFrame } from '../save/frame-choice';
import { readState } from '../save/migrate';
import { BROKEN_KEY_PREFIX, FLOWER_SHOP_KEY, SAVE_KEY } from '../save/storage';
import { DEFAULT_LOOK } from '../scene/avatar';
import { measureState, measureStorage } from './session';

const catalog = loadCatalog();
const everyEntry = (storage: Storage) => Object.fromEntries(Array.from({ length: storage.length }, (_, index) => [storage.key(index)!, storage.getItem(storage.key(index)!)]));

afterEach(() => localStorage.clear());

describe('measureState', () => {
  const state = measureState(catalog);

  it('has the wood and the beach open', () => {
    expect(rollStatus(state, catalog, 'wood')).toBe('open');
    expect(rollStatus(state, catalog, 'beach')).toBe('open');
  });

  it('has the character already made, so that the measure does not stop at the creator', () => {
    expect(state.player).toEqual({ name: 'Pop', look: expect.objectContaining(DEFAULT_LOOK) });
  });

  it('has the finale ready to start and not started', () => {
    expect(availableChapter(state, catalog, 'finale')?.id).toBe('finale-1');
    expect(currentStep(state, catalog, 'finale')).toBeNull();
    expect(visibleSigns(state, catalog)).toContainEqual(expect.objectContaining({ kind: 'story', story: 'finale', needs: null }));
  });

  it('is a save the game accepts', () => {
    expect(readState(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
});

describe('measureStorage', () => {
  it('starts the same measure every time', () => {
    const first = measureStorage(catalog);
    first.setItem(SAVE_KEY, 'changed');

    expect(createGame(catalog, measureStorage(catalog), () => new Date()).state).toEqual(measureState(catalog));
  });

  it('behaves as a storage', () => {
    const storage = measureStorage(catalog);
    storage.setItem('top-pop:frame', 'phone');

    expect(storage.length).toBe(2);
    expect([storage.key(0), storage.key(1), storage.key(2)]).toEqual([SAVE_KEY, 'top-pop:frame', null]);
    storage.removeItem('top-pop:frame');
    expect(storage.getItem('top-pop:frame')).toBeNull();
    storage.clear();
    expect(storage.length).toBe(0);
  });

  it('leaves the real progress as it was after a whole measure with changes', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...measureState(catalog), revision: 7, unrolled: [] }));
    localStorage.setItem(FLOWER_SHOP_KEY, '{"state":null,"seeds":["mine"]}');
    localStorage.setItem(`${BROKEN_KEY_PREFIX}1`, 'old');
    localStorage.setItem('top-pop:frame', 'phone');
    localStorage.setItem('fiori.v1', '{"version":4}');
    const before = everyEntry(localStorage);
    const reads = vi.spyOn(Storage.prototype, 'getItem');
    const writes = vi.spyOn(Storage.prototype, 'setItem');
    const storage = measureStorage(catalog);
    const game = createGame(catalog, storage, () => new Date());

    game.story({ type: 'start', story: 'finale' });
    for (let step = currentStep(game.state, catalog, 'finale'); step; step = currentStep(game.state, catalog, 'finale')) {
      game.story(solvingAction('finale', step));
    }
    game.change((state) => ({ ...state, time: 'day', flowerShop: { state: null, seeds: ['seed'] } }));
    game.restartFlowerShop();
    saveFrame(storage, 'console');
    game.continueHere();

    expect(isStoryOver(game.state, catalog, 'finale')).toBe(true);
    expect(game.saveStatus).toBe('saved');
    expect(reads).not.toHaveBeenCalled();
    expect(writes).not.toHaveBeenCalled();
    reads.mockRestore();
    writes.mockRestore();
    expect(everyEntry(localStorage)).toEqual(before);
  });
});
