import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { ClockButton } from './ClockButton';

const { texts } = loadCatalog();

describe('ClockButton', () => {
  it('tells the time of day and what the tap will do', () => {
    const onSwitch = vi.fn();
    const { rerender } = render(<ClockButton texts={texts} time="day" onSwitch={onSwitch} />);

    const byDay = screen.getByRole('button', { name: 'È giorno. Passa alla notte' });
    expect(byDay.textContent).toBe('10:00');
    fireEvent.click(byDay);
    expect(onSwitch).toHaveBeenCalledOnce();

    rerender(<ClockButton texts={texts} time="night" onSwitch={onSwitch} />);
    expect(screen.getByRole('button', { name: 'È notte. Passa al giorno' }).textContent).toBe('22:00');
  });

  it('answers a second finger while the first one is on the joystick, and leaves a single finger to the click', () => {
    const onSwitch = vi.fn();
    render(<ClockButton texts={texts} time="day" onSwitch={onSwitch} />);
    const button = screen.getByRole('button');

    expect(fireEvent.touchEnd(button, { touches: [] })).toBe(true);
    expect(onSwitch).not.toHaveBeenCalled();
    expect(fireEvent.touchEnd(button, { touches: [{ identifier: 1, target: document.body }] })).toBe(false);
    expect(onSwitch).toHaveBeenCalledOnce();
  });

  it('does not take the focus with the mouse, but can be reached with Tab', () => {
    render(<ClockButton texts={texts} time="day" onSwitch={vi.fn()} />);
    const button = screen.getByRole('button');

    expect(fireEvent.mouseDown(button)).toBe(false);
    expect(button.tabIndex).toBe(0);
  });
});
