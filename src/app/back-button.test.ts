import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dropLeftoverEntry, watchBack } from './back-button';

describe('the back button', () => {
  const onBack = vi.fn();
  const first = vi.fn();
  const second = vi.fn();
  const nextReturn = () => new Promise<void>((resolve) => addEventListener('popstate', () => resolve(), { once: true }));
  const isMarked = () => history.state?.isGuestOpen === true;

  beforeEach(() => {
    vi.clearAllMocks();
    history.pushState({ step: 'before' }, '');
    history.pushState({ step: 'city' }, '');
  });

  afterEach(async () => {
    watchBack(() => {})();
    await vi.waitFor(() => expect(isMarked()).toBe(false));
  });

  it('adds one entry and calls back once', async () => {
    const before = history.length;
    const address = location.href;
    watchBack(onBack);
    expect(history.length).toBe(before + 1);
    expect(history.state).toEqual({ step: 'city', isGuestOpen: true });
    expect(location.href).toBe(address);

    history.back();
    await vi.waitFor(() => expect(onBack).toHaveBeenCalledOnce());
    expect(history.state).toEqual({ step: 'city' });

    history.back();
    await nextReturn();
    expect(history.state).toEqual({ step: 'before' });
    expect(onBack).toHaveBeenCalledOnce();
  });

  it('removes its entry when the game closes in another way', async () => {
    watchBack(onBack)();
    await nextReturn();
    expect(history.state).toEqual({ step: 'city' });
    expect(onBack).not.toHaveBeenCalled();
  });

  it('goes back no further when it stops after the back button', async () => {
    const stop = watchBack(onBack);
    history.back();
    await nextReturn();
    const goBack = vi.spyOn(history, 'back');
    stop();
    expect(goBack).not.toHaveBeenCalled();
    goBack.mockRestore();
  });

  it('keeps a game reopened at once', async () => {
    watchBack(first)();
    const removed = nextReturn();
    watchBack(second);
    await removed;
    expect(isMarked()).toBe(true);
    expect(second).not.toHaveBeenCalled();

    history.back();
    await vi.waitFor(() => expect(second).toHaveBeenCalledOnce());
    expect(history.state).toEqual({ step: 'city' });
    expect(first).not.toHaveBeenCalled();
  });

  it('leaves nothing behind when a game reopened at once closes at once', async () => {
    const goBack = vi.spyOn(history, 'back');
    watchBack(first)();
    const removed = nextReturn();
    watchBack(second)();
    await removed;
    expect(history.state).toEqual({ step: 'city' });
    expect(goBack).toHaveBeenCalledOnce();
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    goBack.mockRestore();
  });

  it('uses the entry the player went forward to, without adding another', async () => {
    watchBack(first)();
    await nextReturn();
    history.forward();
    await nextReturn();
    expect(isMarked()).toBe(true);

    const before = history.length;
    const add = vi.spyOn(history, 'pushState');
    watchBack(onBack);
    expect(add).not.toHaveBeenCalled();
    expect(history.length).toBe(before);
    add.mockRestore();

    history.back();
    await vi.waitFor(() => expect(onBack).toHaveBeenCalledOnce());
    expect(history.state).toEqual({ step: 'city' });
  });

  it('drops the entry left by a reload', async () => {
    history.pushState({ step: 'city', isGuestOpen: true }, '');
    dropLeftoverEntry();
    await nextReturn();
    expect(history.state).toEqual({ step: 'city' });
  });

  it('stays where it is when a reload has left no entry', () => {
    const goBack = vi.spyOn(history, 'back');
    dropLeftoverEntry();
    expect(goBack).not.toHaveBeenCalled();
    goBack.mockRestore();
  });

  it('waits for the entry left by a reload before adding its own', async () => {
    history.pushState({ step: 'city', isGuestOpen: true }, '');
    dropLeftoverEntry();
    const removed = nextReturn();
    watchBack(onBack);
    await removed;
    expect(isMarked()).toBe(true);
    expect(onBack).not.toHaveBeenCalled();

    history.back();
    await vi.waitFor(() => expect(onBack).toHaveBeenCalledOnce());
    expect(history.state).toEqual({ step: 'city' });
  });
});
