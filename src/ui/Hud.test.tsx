import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { Hud } from './Hud';

const { texts } = loadCatalog();

describe('Hud', () => {
  it('names the game and offers to get off the scooter, or on it again', () => {
    const onToggleRiding = vi.fn();
    const { rerender } = render(<Hud texts={texts} isRiding onToggleRiding={onToggleRiding} />);

    expect(screen.getByRole('heading', { name: 'Top Pop Ville' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'A piedi' }));
    expect(onToggleRiding).toHaveBeenCalledOnce();

    rerender(<Hud texts={texts} isRiding={false} onToggleRiding={onToggleRiding} />);
    expect(screen.getByRole('button', { name: 'Monopattino' })).toBeTruthy();
  });

  it('answers a second finger while the first one is on the joystick, and leaves a single finger to the click', () => {
    const onToggleRiding = vi.fn();
    render(<Hud texts={texts} isRiding onToggleRiding={onToggleRiding} />);
    const button = screen.getByRole('button');

    expect(fireEvent.touchEnd(button, { touches: [] })).toBe(true);
    expect(onToggleRiding).not.toHaveBeenCalled();

    const fingerOnJoystick = { identifier: 1, target: document.body };
    expect(fireEvent.touchEnd(button, { touches: [fingerOnJoystick] })).toBe(false);
    expect(onToggleRiding).toHaveBeenCalledOnce();
  });

  it('does not take the focus with the mouse, but can be reached with Tab', () => {
    render(<Hud texts={texts} isRiding onToggleRiding={vi.fn()} />);
    const button = screen.getByRole('button');

    expect(fireEvent.mouseDown(button)).toBe(false);
    expect(button.tabIndex).toBe(0);
    expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true);
    expect(fireEvent.keyDown(button, { key: ' ' })).toBe(true);
  });

  it('has no button while the game is blocked', () => {
    render(<Hud texts={texts} isRiding onToggleRiding={null} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
