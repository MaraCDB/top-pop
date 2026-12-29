import { act, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { createControls } from '../app/controls';
import { PanelFrame } from './PanelFrame';

function openPanel(isScrolled: boolean) {
  const controls = createControls();
  render(
    <PanelFrame controls={controls} title="Prova" closeLabel="Chiudi" isScrolled={isScrolled} onClose={vi.fn()}>
      <button type="button">Uno</button>
      <button type="button">Due</button>
    </PanelFrame>,
  );
  const press = (key: 'ArrowUp' | 'ArrowDown' | 'ArrowRight') =>
    act(() => {
      controls.press(key);
      controls.release(key);
    });
  return { press, content: document.querySelector('.panel-content') };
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

  it('moves the focus also up and down when nothing scrolls', () => {
    const { press, content } = openPanel(false);

    expect(content).toBeNull();
    press('ArrowDown');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Due' }));
  });
});
