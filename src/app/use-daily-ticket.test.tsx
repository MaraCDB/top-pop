import { act, renderHook } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NEW_WARDROBE } from '../core/tickets';
import { FakeStorage } from '../test/fake-storage';
import { loadCatalog } from './catalog';
import { createGame } from './game';
import { useDailyTicket } from './use-daily-ticket';

const catalog = loadCatalog();

describe('useDailyTicket', () => {
  let storage: FakeStorage;
  let clock: Date;

  beforeEach(() => {
    vi.useFakeTimers();
    storage = new FakeStorage();
    clock = new Date('2027-01-02T12:00:00Z');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const openGame = () => createGame(catalog, storage, () => clock);

  function load(game = openGame()) {
    const hook = renderHook(() => useDailyTicket(game));
    act(() => void vi.advanceTimersByTime(100));
    return { game, ...hook };
  }

  const comeBack = () => act(() => void document.dispatchEvent(new Event('visibilitychange')));

  it('gives a ticket when the game loads on a new day', () => {
    const { game, result } = load();

    expect(result.current.hasTicket).toBe(true);
    expect(game.state.wardrobe).toMatchObject({ tickets: 1, lastTicketDay: '2027-01-02' });
    act(() => result.current.dismiss());
    expect(result.current.hasTicket).toBe(false);
  });

  it('gives one ticket when the page becomes visible on a later day', () => {
    const { game, result } = load();
    act(() => result.current.dismiss());
    clock = new Date('2027-01-05T12:00:00Z');

    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    comeBack();
    expect(game.state.wardrobe.tickets).toBe(1);
    expect(result.current.hasTicket).toBe(false);

    visibility.mockReturnValue('visible');
    comeBack();
    comeBack();
    expect(game.state.wardrobe.tickets).toBe(2);
    expect(result.current.hasTicket).toBe(true);
  });

  it('gives one ticket when the day changes while the game is open', () => {
    clock = new Date('2027-01-02T22:59:30Z');
    const { game, result } = load();
    act(() => result.current.dismiss());

    clock = new Date('2027-01-02T23:00:30Z');
    act(() => void vi.advanceTimersByTime(60_000));
    expect(game.state.wardrobe).toMatchObject({ tickets: 2, lastTicketDay: '2027-01-03' });
    expect(result.current.hasTicket).toBe(true);

    act(() => result.current.dismiss());
    act(() => void vi.advanceTimersByTime(180_000));
    expect(game.state.wardrobe.tickets).toBe(2);
    expect(result.current.hasTicket).toBe(false);
  });

  it('waits for the page to be visible when the day changes while it is hidden', () => {
    clock = new Date('2027-01-02T22:59:30Z');
    const { game, result } = load();
    act(() => result.current.dismiss());
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');

    clock = new Date('2027-01-02T23:00:30Z');
    act(() => void vi.advanceTimersByTime(60_000));
    expect(game.state.wardrobe).toMatchObject({ tickets: 1, lastTicketDay: '2027-01-02' });
    expect(result.current.hasTicket).toBe(false);

    visibility.mockReturnValue('visible');
    comeBack();
    expect(game.state.wardrobe).toMatchObject({ tickets: 2, lastTicketDay: '2027-01-03' });
    expect(result.current.hasTicket).toBe(true);
  });

  it('gives nothing on a second opening the same day', () => {
    load().unmount();

    const { game, result } = load();

    expect(game.state.wardrobe.tickets).toBe(1);
    expect(result.current.hasTicket).toBe(false);
  });

  it('does not flag news when the stored day was reset without a ticket', () => {
    const game = openGame();
    game.change((state) => ({ ...state, wardrobe: { ...NEW_WARDROBE, tickets: 3, lastTicketDay: '2027-06-01' } }));

    const { result } = load(game);

    expect(game.state.wardrobe).toMatchObject({ tickets: 3, lastTicketDay: '2027-01-02' });
    expect(result.current.hasTicket).toBe(false);
  });

  it('stops checking the day after it is gone', () => {
    const { game, unmount } = load();
    act(() => unmount());
    act(() => void vi.advanceTimersByTime(100));

    clock = new Date('2027-01-05T12:00:00Z');
    comeBack();
    act(() => void vi.advanceTimersByTime(60_000));

    expect(game.state.wardrobe.tickets).toBe(1);
  });
});
