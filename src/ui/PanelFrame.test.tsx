import { act, fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { createControls } from '../app/controls';
import { PanelFrame } from './PanelFrame';

const VISIBLE_HEIGHT = 300;

function openPanel(isScrolled: boolean, scrollEnd = 1000) {
  const controls = createControls();
  render(
    <PanelFrame controls={controls} title="Prova" closeLabel="Chiudi" isScrolled={isScrolled} onClose={vi.fn()}>
      <button type="button">Uno</button>
      <button type="button">Due</button>
    </PanelFrame>,
  );
  const press = (key: 'ArrowUp' | 'ArrowDown' | 'ArrowRight' | 'Enter') =>
    act(() => {
      controls.press(key);
      controls.release(key);
    });
  const content = document.querySelector('.panel-content');
  if (content) Object.defineProperties(content, { clientHeight: { value: VISIBLE_HEIGHT }, scrollHeight: { value: VISIBLE_HEIGHT + scrollEnd } });
  return { press, content };
}

function openSlowPanel(scrollEnd: number) {
  const { press, content } = openPanel(true, scrollEnd);
  const goals: number[] = [];
  let position = 0;
  Object.defineProperty(content, 'scrollTop', { get: () => position, set: (goal: number) => void goals.push(goal) });
  const scrollTo = (next: number) => {
    position = next;
  };
  return { press, content: content!, goals, scrollTo };
}

describe('PanelFrame', () => {
  it('scrolls a long content up and down and keeps the focus, which moves to the sides', () => {
    const { press, content } = openPanel(true);
    const first = screen.getByRole('button', { name: 'Uno' });

    press('ArrowDown');
    press('ArrowDown');
    const lowest = content!.scrollTop;
    expect(lowest).toBeGreaterThan(0);
    press('ArrowUp');
    expect(content!.scrollTop).toBe(lowest / 2);
    expect(document.activeElement).toBe(first);
    press('ArrowRight');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Due' }));
  });

  it('asks for a whole step at every quick press, also while the content is still on its way', () => {
    const { press, goals } = openSlowPanel(1000);

    press('ArrowDown');
    press('ArrowDown');
    press('ArrowDown');
    expect(goals).toEqual([120, 240, 360]);
  });

  it('does not pile up the presses past the end and past the beginning', () => {
    const { press, goals } = openSlowPanel(200);

    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowDown'] as const) press(key);
    expect(goals).toEqual([120, 200, 200, 80, 0, 0, 120]);
  });

  it.each([
    ['the wheel', fireEvent.wheel],
    ['a finger or the scroll bar', fireEvent.pointerDown],
  ])('starts from where the content is after %s', (_, scrollByHand) => {
    const { press, content, goals, scrollTo } = openSlowPanel(1000);

    press('ArrowDown');
    press('ArrowDown');
    scrollByHand(content);
    scrollTo(500);
    press('ArrowDown');
    expect(goals.at(-1)).toBe(620);
  });

  it('moves the focus also up and down when nothing scrolls', () => {
    const { press, content } = openPanel(false);

    expect(content).toBeNull();
    press('ArrowDown');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Due' }));
  });

  it('gives the first focus to a button that can be pressed', () => {
    render(
      <PanelFrame controls={createControls()} title="Prova" onClose={vi.fn()}>
        <button type="button" disabled>
          Uno
        </button>
        <button type="button">Due</button>
      </PanelFrame>,
    );

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Due' }));
  });

  it('moves the focus on with Enter when the button that has it cannot be pressed any more', () => {
    const { press } = openPanel(false);
    const first = screen.getByRole<HTMLButtonElement>('button', { name: 'Uno' });

    first.disabled = true;
    expect(document.activeElement).toBe(first);
    press('Enter');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Due' }));
  });
});
