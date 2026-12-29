import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dropEarlyTap, useTapSettle } from './use-tap-settle';

const onTap = vi.fn();

function View({ view, settleMs }: { view: string; settleMs?: number }) {
  const settle = useTapSettle(view, settleMs);
  return <button onClick={settle(onTap)}>{view}</button>;
}

function City({ view }: { view: string }) {
  return <canvas role="img" onPointerDownCapture={dropEarlyTap(useTapSettle(view))} />;
}

const tap = () => fireEvent.click(screen.getByRole('button'));

describe('useTapSettle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    onTap.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('does nothing 399 ms after a change of view and acts after 400 ms', () => {
    const { rerender } = render(<View view="city" />);
    vi.advanceTimersByTime(1000);
    rerender(<View view="notice" />);

    vi.advanceTimersByTime(399);
    tap();
    expect(onTap).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    tap();
    expect(onTap).toHaveBeenCalledOnce();
  });

  it('waits as long as it is told', () => {
    const { rerender } = render(<View view="city" settleMs={1000} />);
    vi.advanceTimersByTime(1000);
    rerender(<View view="notice" settleMs={1000} />);

    vi.advanceTimersByTime(999);
    tap();
    expect(onTap).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    tap();
    expect(onTap).toHaveBeenCalledOnce();
  });

  it('does not wait again when the same view is drawn once more', () => {
    const { rerender } = render(<View view="city" />);
    vi.advanceTimersByTime(400);
    rerender(<View view="city" />);
    tap();
    expect(onTap).toHaveBeenCalledOnce();
  });

  it('hides an early tap from the other listeners of the element, and only that one', () => {
    const { rerender } = render(<City view="panel" />);
    const city = screen.getByRole('img');
    city.addEventListener('pointerdown', onTap);
    vi.advanceTimersByTime(1000);
    rerender(<City view="city" />);

    vi.advanceTimersByTime(399);
    fireEvent.pointerDown(city);
    expect(onTap).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    fireEvent.pointerDown(city);
    expect(onTap).toHaveBeenCalledOnce();
  });
});
