import { act, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { TicketNote } from './TicketNote';

const { texts } = loadCatalog();

describe('TicketNote', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('says a ticket arrived and goes away after four seconds', () => {
    const onGone = vi.fn();
    const { rerender } = render(<TicketNote texts={texts} onGone={onGone} />);
    act(() => void vi.advanceTimersByTime(100));

    expect(screen.getByRole('status').textContent).toBe('È arrivato un biglietto!');
    act(() => void vi.advanceTimersByTime(3800));
    rerender(<TicketNote texts={texts} onGone={onGone} />);
    expect(onGone).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(200));
    expect(onGone).toHaveBeenCalledOnce();
  });
});
