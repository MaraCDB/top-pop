import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasTouch, onPageLeft, prefersLessMotion } from './device';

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
