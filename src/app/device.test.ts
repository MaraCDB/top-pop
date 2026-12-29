import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canGoFullScreen, goFullScreen, hasBrowserBars, hasRoomForFrames, hasTouch, isInstalledGame, keepSaves, onBrowserBarsChange, onFullScreenChange, onPageLeft, onRoomForFramesChange, prefersLessMotion } from './device';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function answerOnlyTo(query: string) {
  vi.stubGlobal('matchMedia', (asked: string) => ({ matches: asked === query }));
}

function showPage(visibility: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(visibility);
  document.dispatchEvent(new Event('visibilitychange'));
}

const WITHOUT_BROWSER_BARS = '(display-mode: fullscreen), (display-mode: standalone)';
const MOUSE = '(hover: hover) and (pointer: fine)';
const TOUCH = '(pointer: coarse)';

describe('full screen', () => {
  let matching: string[];
  const queries = new Map<string, EventTarget>();
  const matchMedia = vi.fn((asked: string) => {
    const query = queries.get(asked) ?? new EventTarget();
    queries.set(asked, query);
    return Object.assign(query, { matches: matching.includes(asked) });
  });

  function setPage(isEnabled: boolean | undefined, element: Element | null = null) {
    Object.defineProperties(document, { fullscreenEnabled: { configurable: true, value: isEnabled }, fullscreenElement: { configurable: true, value: element } });
  }

  beforeEach(() => {
    matching = [];
    queries.clear();
    matchMedia.mockClear();
    vi.stubGlobal('matchMedia', matchMedia);
    setPage(true);
  });

  afterEach(() => {
    for (const name of ['fullscreenEnabled', 'fullscreenElement']) Reflect.deleteProperty(document, name);
    Reflect.deleteProperty(document.documentElement, 'requestFullscreen');
  });

  it('is offered on a touch device, not in full screen, in the installed game or with a mouse', () => {
    expect(canGoFullScreen()).toBe(true);
    for (const query of [WITHOUT_BROWSER_BARS, MOUSE]) {
      matching = [query];
      expect(canGoFullScreen()).toBe(false);
    }
    matching = [];
    setPage(true, document.documentElement);
    expect(canGoFullScreen()).toBe(false);
  });

  it.each([false, undefined])('is never offered where a page cannot have it, as on an iPhone (%s), and nothing else is asked', (isEnabled) => {
    setPage(isEnabled);
    expect(canGoFullScreen()).toBe(false);
    onFullScreenChange(vi.fn())();
    expect(matchMedia).not.toHaveBeenCalled();
  });

  it('tells when it comes, goes or the pointer changes, until it is stopped', () => {
    const listener = vi.fn();
    const stop = onFullScreenChange(listener);
    setPage(true, document.documentElement);
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(listener).toHaveBeenLastCalledWith(false);
    setPage(true);
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(listener).toHaveBeenLastCalledWith(true);
    for (const query of [WITHOUT_BROWSER_BARS, MOUSE]) {
      matching = [query];
      queries.get(query)!.dispatchEvent(new Event('change'));
      expect(listener).toHaveBeenLastCalledWith(false);
    }
    expect(listener).toHaveBeenCalledTimes(4);

    stop();
    document.dispatchEvent(new Event('fullscreenchange'));
    for (const query of queries.values()) query.dispatchEvent(new Event('change'));
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it.each([true, false, undefined])('is the end of the bars of the browser, as the installed game is, also where a page cannot ask for it (%s)', (isEnabled) => {
    setPage(isEnabled);
    expect(hasBrowserBars()).toBe(true);
    matching = [MOUSE];
    expect(hasBrowserBars()).toBe(true);
    matching = [WITHOUT_BROWSER_BARS];
    expect(hasBrowserBars()).toBe(false);
    matching = [];
    setPage(isEnabled, document.documentElement);
    expect(hasBrowserBars()).toBe(false);
  });

  it.each([
    ['the page of a browser', false, [TOUCH], false],
    ['an app in its own window', true, ['(display-mode: standalone)'], false],
    ['an app on the whole screen of a phone', true, ['(display-mode: fullscreen)', TOUCH], false],
    ['the full screen that the page asked for on a phone', false, ['(display-mode: fullscreen)', TOUCH], true],
    ['the full screen of F11 on a computer with a mouse', false, ['(display-mode: fullscreen)', MOUSE], false],
  ])('knows the installed game: %s (%s)', (_, isInstalled, answers, hasElement) => {
    matching = answers;
    setPage(true, hasElement ? document.documentElement : null);
    expect(isInstalledGame()).toBe(isInstalled);
  });

  it.each([true, false, undefined])('tells when the bars of the browser go and come back, until it is stopped (%s)', (isEnabled) => {
    setPage(isEnabled);
    const listener = vi.fn();
    const stop = onBrowserBarsChange(listener);
    setPage(isEnabled, document.documentElement);
    document.dispatchEvent(new Event('fullscreenchange'));
    setPage(isEnabled);
    document.dispatchEvent(new Event('fullscreenchange'));
    const query = queries.get(WITHOUT_BROWSER_BARS)!;
    matching = [WITHOUT_BROWSER_BARS];
    query.dispatchEvent(new Event('change'));
    matching = [];
    query.dispatchEvent(new Event('change'));
    expect(listener.mock.calls).toEqual([[false], [true], [false], [true]]);

    stop();
    document.dispatchEvent(new Event('fullscreenchange'));
    query.dispatchEvent(new Event('change'));
    expect(listener).toHaveBeenCalledTimes(4);
  });

  it('is asked for the whole page without the bars, and a refusal changes nothing', async () => {
    const requestFullscreen = vi.fn(() => Promise.reject(new TypeError('no')));
    Object.assign(document.documentElement, { requestFullscreen });
    goFullScreen();
    await Promise.resolve();
    expect(requestFullscreen).toHaveBeenCalledExactlyOnceWith({ navigationUI: 'hide' });
  });
});

describe('device', () => {
  it('asks the browser to keep the saves, and accepts a no or no answer', async () => {
    expect(keepSaves).not.toThrow();
    const persist = vi.fn(() => Promise.reject(new Error('no')));
    Object.defineProperty(navigator, 'storage', { configurable: true, value: { persist } });
    keepSaves();
    await Promise.resolve();
    expect(persist).toHaveBeenCalledOnce();
    Reflect.deleteProperty(navigator, 'storage');
  });

  it('knows a touch screen from its coarse pointer', () => {
    answerOnlyTo('(pointer: coarse)');
    expect(hasTouch()).toBe(true);
    expect(prefersLessMotion()).toBe(false);
  });

  it('knows when less motion is asked for', () => {
    answerOnlyTo('(prefers-reduced-motion: reduce)');
    expect(hasTouch()).toBe(false);
    expect(prefersLessMotion()).toBe(true);
  });

  it('offers the frames only to a large page used with a mouse, and tells when this changes', () => {
    const query = Object.assign(new EventTarget(), { matches: true });
    const matchMedia = vi.fn(() => query);
    vi.stubGlobal('matchMedia', matchMedia);
    const listener = vi.fn();

    expect(hasRoomForFrames()).toBe(true);
    const stop = onRoomForFramesChange(listener);
    expect(matchMedia.mock.calls).toEqual(Array(2).fill(['(min-width: 1120px) and (min-height: 560px) and (hover: hover) and (pointer: fine)']));

    query.matches = false;
    query.dispatchEvent(new Event('change'));
    expect(listener).toHaveBeenLastCalledWith(false);
    stop();
    query.dispatchEvent(new Event('change'));
    expect(listener).toHaveBeenCalledOnce();
  });

  it('tells when the page is hidden or loses the focus, until it is stopped', () => {
    const listener = vi.fn();
    const stop = onPageLeft(listener);

    showPage('visible');
    expect(listener).not.toHaveBeenCalled();
    showPage('hidden');
    expect(listener).toHaveBeenCalledTimes(1);
    window.dispatchEvent(new Event('blur'));
    expect(listener).toHaveBeenCalledTimes(2);

    stop();
    showPage('hidden');
    window.dispatchEvent(new Event('blur'));
    expect(listener).toHaveBeenCalledTimes(2);
  });
});
