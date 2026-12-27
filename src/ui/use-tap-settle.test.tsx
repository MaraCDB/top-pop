import { fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTapSettle } from './use-tap-settle';

const onTap = vi.fn();

function View({ view }: { view: string }) {
  const settle = useTapSettle(view);
  return <button onClick={settle(onTap)}>{view}</button>;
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

  it('does not wait again when the same view is drawn once more', () => {
    const { rerender } = render(<View view="city" />);
    vi.advanceTimersByTime(400);
    rerender(<View view="city" />);
    tap();
    expect(onTap).toHaveBeenCalledOnce();
  });
});
