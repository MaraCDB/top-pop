import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newGame, type GameState } from '../../core/state';
import { SAVE_KEY } from '../../save/storage';
import { FakeStorage } from '../../test/fake-storage';
import { loadCatalog } from '../catalog';
import type { ControlKey } from '../controls';
import { createGame, type Game } from '../game';
import { openFlowerShopGuest } from './flower-shop';

const LAB_KEY = 'fiori.v1';
const GARDEN = { garden: ['rosa'], potStyles: [null], foundSeeds: ['rosa'], coins: 3 };
const OLD_GARDEN = { garden: ['iris'], potStyles: [null], foundSeeds: [] };
const catalog = loadCatalog();

describe('openFlowerShopGuest', () => {
  let storage: FakeStorage;
  let game: Game;
  let container: HTMLElement;
  const onClose = vi.fn();
  const onError = vi.fn();

  const change = (changes: Partial<GameState>) => game.change((state) => ({ ...state, ...changes }));

  function openShop() {
    const handle = openFlowerShopGuest({ container, game, onClose, onError });
    const iframe = container.querySelector<HTMLIFrameElement>('iframe:last-child')!;
    const source = iframe.contentWindow!;
    const sent = vi.spyOn(source, 'postMessage').mockImplementation(() => {});
    const receive = (type: string, content: object = {}) =>
      window.dispatchEvent(new MessageEvent('message', { data: { type: `flower-shop:${type}`, ...content }, origin: location.origin, source }));
    return { handle, iframe, receive, messages: () => sent.mock.calls.map(([message]) => message) };
  }

  function startingMessage() {
    const { receive, messages } = openShop();
    receive('ready');
    return messages()[0];
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    storage = new FakeStorage();
    game = createGame(catalog, storage, () => new Date());
    container = document.createElement('div');
    document.body.append(container);
  });

  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    container.remove();
    localStorage.clear();
  });

  it('opens the copy of the game with the flowers, the seeds and the settings of the save', () => {
    change({ flowerShop: { state: GARDEN, seeds: ['rosa', 'iris'] }, settings: { ...newGame().settings, muted: true, calm: true } });
    const { iframe, receive, messages } = openShop();
    receive('ready');

    expect(iframe.getAttribute('src')).toBe('/flower-shop/index.html#incorporato');
    expect(messages()).toEqual([expect.objectContaining({ type: 'flower-shop:open', state: GARDEN, seeds: ['rosa', 'iris'], sound: false, reducedMotion: true })]);
  });

  it('starts from nothing, with the sound, in a new game', () => {
    expect(startingMessage()).toMatchObject({ state: null, seeds: [], sound: true, reducedMotion: false });
  });

  it('saves at once every state it receives, and leaves the seeds as they are', () => {
    change({ flowerShop: { state: null, seeds: ['iris'] } });
    openShop().receive('state', { state: GARDEN });

    expect(game.state.flowerShop).toEqual({ state: GARDEN, seeds: ['iris'] });
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).flowerShop).toEqual({ state: GARDEN, seeds: ['iris'] });
  });

  it('refuses a state that is broken or that the save could not write, and the city goes on saving', () => {
    change({ flowerShop: { state: OLD_GARDEN, seeds: [] } });
    const cycle: Record<string, unknown> = { ...GARDEN };
    cycle.itself = cycle;
    const { receive } = openShop();
    for (const state of [null, { garden: [] }, cycle, { ...GARDEN, coins: 3n }]) receive('state', { state });
    expect(game.state.flowerShop.state).toEqual(OLD_GARDEN);

    change({ items: ['lamp'] });
    expect(game.saveStatus).toBe('saved');
  });

  it('refuses a state longer than 100,000 characters', () => {
    const emptyNote = JSON.stringify({ ...GARDEN, note: '' }).length;
    const gardenOf = (length: number) => ({ ...GARDEN, note: 'x'.repeat(length - emptyNote) });
    const { receive } = openShop();
    receive('state', { state: gardenOf(100_001) });
    expect(game.state.flowerShop.state).toBeNull();

    receive('state', { state: gardenOf(100_000) });
    expect(game.state.flowerShop.state).toEqual(gardenOf(100_000));
    expect(game.saveStatus).toBe('saved');
  });

  it('gives the game its own names for the keys', () => {
    const { handle, messages } = openShop();
    const keys: ControlKey[] = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape'];
    keys.forEach((key) => handle.key(key, true));
    handle.key('Enter', false);

    expect(messages().map(({ key, down }) => [key, down])).toEqual([
      ['ArrowUp', true],
      ['ArrowDown', true],
      ['ArrowLeft', true],
      ['ArrowRight', true],
      ['a', true],
      ['b', true],
      ['a', false],
    ]);
  });

  it('passes the pause on', () => {
    const { handle, messages } = openShop();
    handle.pause(true);
    handle.pause(false);
    expect(messages().map(({ type, on }) => [type, on])).toEqual([
      ['flower-shop:pause', true],
      ['flower-shop:pause', false],
    ]);
  });

  it('starts from nothing when only the Lab has flowers, which it neither reads nor writes', () => {
    const labText = JSON.stringify(OLD_GARDEN);
    localStorage.setItem(LAB_KEY, labText);
    const read = vi.spyOn(Storage.prototype, 'getItem');
    const write = vi.spyOn(Storage.prototype, 'setItem');
    const { receive, messages } = openShop();
    receive('ready');
    receive('state', { state: GARDEN });

    expect(messages()[0].state).toBeNull();
    expect(read).not.toHaveBeenCalledWith(LAB_KEY);
    expect(write).not.toHaveBeenCalledWith(LAB_KEY, expect.anything());
    expect(localStorage.getItem(LAB_KEY)).toBe(labText);
  });

  it('saves the last state and tells when the game closes by itself', () => {
    openShop().receive('close', { state: GARDEN });
    expect(game.state.flowerShop.state).toEqual(GARDEN);
    expect(onClose).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  });

  it('saves what the game sends after it was asked to leave, and tells when it closes', () => {
    const { handle, receive, messages } = openShop();
    handle.leave();
    expect(messages()).toEqual([expect.objectContaining({ type: 'flower-shop:close' })]);
    receive('state', { state: OLD_GARDEN });
    expect(game.state.flowerShop.state).toEqual(OLD_GARDEN);
    expect(onClose).not.toHaveBeenCalled();

    receive('close', { state: GARDEN });
    expect(game.state.flowerShop.state).toEqual(GARDEN);
    vi.advanceTimersByTime(1000);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('tells within one second that it is closed when the game does not answer', () => {
    openShop().handle.leave();
    vi.advanceTimersByTime(1000);
    expect(onClose).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  });

  it('changes nothing with an answer that comes after the city has closed it', () => {
    const { handle, receive } = openShop();
    handle.close();
    receive('state', { state: GARDEN });
    receive('close', { state: GARDEN });
    expect(game.state.flowerShop.state).toBeNull();
  });

  it('tells an error before the closing', () => {
    openShop().receive('error', { code: 'version' });
    expect(onError).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
    expect(onError.mock.invocationCallOrder[0]).toBeLessThan(onClose.mock.invocationCallOrder[0]);
  });
});
