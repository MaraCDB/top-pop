import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasRoomForFrames, hasTouch, onPageLeft, onRoomForFramesChange, prefersLessMotion } from './device';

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

describe('device', () => {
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
