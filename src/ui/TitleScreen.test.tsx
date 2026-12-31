import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import { TitleScreen, UNROLL_MS } from './TitleScreen';

const { texts } = loadCatalog();

function open(hasPlayed: boolean) {
  const controls = createControls();
  const onStart = vi.fn();
  const page = render(<TitleScreen texts={texts} controls={controls} hasPlayed={hasPlayed} onStart={onStart} />);
  return { controls, onStart, ...page };
}

const press = (controls: ReturnType<typeof createControls>, key: 'Enter' | 'Escape' | 'ArrowRight') =>
  act(() => {
    controls.press(key);
    controls.release(key);
  });
const title = () => screen.getByRole('button', { name: new RegExp(texts['game-name']) });

describe('TitleScreen', () => {
  let prefersLessMotion = false;

  beforeEach(() => {
    vi.useFakeTimers();
    prefersLessMotion = false;
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: prefersLessMotion }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows the logo with the name of the game and the button for a new player or for who has played', () => {
    const { unmount } = open(false);
    const logo = screen.getByRole('img', { name: texts['game-name'] });

    expect(logo.getAttribute('src')).toContain('logo');
    expect(title().textContent).toBe(texts['title-start']);
    expect(document.activeElement).toBe(title());
    unmount();

    open(true);
    expect(title().textContent).toBe(texts['title-continue']);
  });

  it('unrolls the rug with a tap and starts only when the rug is gone, whatever the number of taps', () => {
    const { onStart } = open(true);

    fireEvent.click(title());
    fireEvent.click(title());
    expect(title().className).toContain('unrolling');
    expect(onStart).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(UNROLL_MS - 1));
    expect(onStart).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(onStart).toHaveBeenCalledOnce();
  });

  it('starts with Enter or A and leaves the arrows and Escape alone', () => {
    const { controls, onStart } = open(false);

    press(controls, 'ArrowRight');
    press(controls, 'Escape');
    act(() => void vi.advanceTimersByTime(UNROLL_MS));
    expect(title().className).not.toContain('unrolling');
    expect(onStart).not.toHaveBeenCalled();

    press(controls, 'Enter');
    act(() => void vi.advanceTimersByTime(UNROLL_MS));
    expect(onStart).toHaveBeenCalledOnce();
  });

  it('starts at once, without the animation, for who prefers less motion', () => {
    prefersLessMotion = true;
    const { onStart } = open(false);

    fireEvent.click(title());
    expect(onStart).toHaveBeenCalledOnce();
    expect(title().className).not.toContain('unrolling');
  });

  it('does not start after it has been closed in the middle of the animation', () => {
    const { onStart, unmount } = open(false);

    fireEvent.click(title());
    unmount();
    act(() => void vi.advanceTimersByTime(UNROLL_MS));
    expect(onStart).not.toHaveBeenCalled();
  });
});
