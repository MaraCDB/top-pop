import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createControls } from '../app/controls';
import { ConsoleFrame } from './ConsoleFrame';

const KEYS = ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Escape', 'Enter'];

describe('ConsoleFrame', () => {
  let calls: unknown[][];
  let page: Element;
  let stopListening: () => void;

  beforeEach(() => {
    const controls = createControls();
    calls = [];
    controls.connect({
      steer: (direction) => calls.push(['steer', direction]),
      confirm: () => calls.push(['confirm']),
      cancel: () => calls.push(['cancel']),
    });
    calls = [];
    stopListening = controls.listenToKeyboard();
    page = render(
      <ConsoleFrame controls={controls} frame={null}>
        <p>city</p>
      </ConsoleFrame>,
    ).container;
  });

  afterEach(() => {
    stopListening();
    vi.restoreAllMocks();
  });

  const drawn = (key: string) => page.querySelector<HTMLButtonElement>(`[data-key=${key}]`)!;

  function record(action: () => void) {
    calls = [];
    action();
    return calls;
  }

  it('draws the pad, A, B and the grill around the screen', () => {
    expect([...page.querySelectorAll('.side.left .pad button')].map((button) => button.className)).toEqual(['up', 'lf', 'rt', 'dn']);
    expect([...page.querySelectorAll('.side.right .ab button')].map((button) => button.textContent)).toEqual(['B', 'A']);
    expect(page.querySelectorAll('.side.right .grill i')).toHaveLength(4);
    expect(screen.getByText('city').parentElement!.className).toBe('screen');
  });

  it('keeps the drawn buttons out of the way of the keyboard and of screen readers', () => {
    expect(KEYS.every((key) => drawn(key).tabIndex === -1 && drawn(key).closest('[aria-hidden=true]'))).toBe(true);
    expect(fireEvent.mouseDown(drawn('Enter'))).toBe(false);
  });

  it.each(KEYS)('does with the drawn %s what the keyboard does', (key) => {
    const withKeyboard = record(() => {
      fireEvent.keyDown(window, { key });
      fireEvent.keyUp(window, { key });
    });
    const withPointer = record(() => {
      fireEvent.pointerDown(drawn(key));
      fireEvent.pointerUp(drawn(key));
    });

    expect(withKeyboard.length).toBeGreaterThan(0);
    expect(withPointer).toEqual(withKeyboard);
  });

  it.each<[string, () => void]>([
    ['is lifted', () => fireEvent.pointerUp(drawn('ArrowUp'))],
    ['leaves the button', () => fireEvent.pointerLeave(drawn('ArrowUp'))],
    ['is cancelled', () => fireEvent.pointerCancel(drawn('ArrowUp'))],
    ['is still there when the window loses the focus', () => window.dispatchEvent(new Event('blur'))],
    [
      'is still there when the page goes to the background',
      () => {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
        document.dispatchEvent(new Event('visibilitychange'));
      },
    ],
  ])('stops the player when the pointer %s', (_, leave) => {
    fireEvent.pointerDown(drawn('ArrowUp'));
    expect(calls).toEqual([['steer', { x: 0, z: -1 }]]);
    leave();
    expect(calls.at(-1)).toEqual(['steer', null]);
  });

  it('ignores the other buttons of the mouse', () => {
    expect(record(() => fireEvent.pointerDown(drawn('Enter'), { button: 2 }))).toEqual([]);
  });
});
