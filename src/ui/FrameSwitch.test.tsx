import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { FrameSwitch } from './FrameSwitch';

const { texts } = loadCatalog();

describe('FrameSwitch', () => {
  it.each([
    ['phone', 'Telefono', 'Console'],
    ['console', 'Console', 'Telefono'],
  ] as const)('tells that the %s is in use and offers the other frame', (frame, used, other) => {
    const onChoose = vi.fn();
    render(<FrameSwitch texts={texts} frame={frame} onChoose={onChoose} />);

    expect(screen.getByRole('group', { name: 'Cornice' })).toBeTruthy();
    expect(screen.getByRole('button', { name: used, pressed: true })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: other, pressed: false }));
    expect(onChoose).toHaveBeenCalledExactlyOnceWith(frame === 'phone' ? 'console' : 'phone');
  });

  it('does not take the focus with the mouse, but can be reached with Tab', () => {
    render(<FrameSwitch texts={texts} frame="console" onChoose={vi.fn()} />);
    for (const button of screen.getAllByRole('button')) {
      expect(fireEvent.mouseDown(button)).toBe(false);
      expect(button.tabIndex).toBe(0);
    }
  });
});
