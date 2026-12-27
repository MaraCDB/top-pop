import { fireEvent, render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { describeVisit } from '../core/lines';
import { listVisitables } from '../core/spots';
import { newGame } from '../core/state';
import { Visits } from './Visits';

const catalog = loadCatalog();
const school = describeVisit(listVisitables(catalog, newGame()).find(({ id }) => id === 'school')!, newGame(), catalog, new Date(2026, 5, 1));
const secondFinger = { touches: [{ identifier: 1, target: document.body }] };

describe('Visits', () => {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  const visits = (near: typeof school | null, opened: typeof school | null) => (
    <Visits texts={catalog.texts} near={near} opened={opened} onOpen={onOpen} onClose={onClose} />
  );

  beforeEach(() => vi.clearAllMocks());

  it('shows nothing when nothing is near', () => {
    render(visits(null, null));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('has a button with the name, that leaves the focus where it is and answers a second finger', () => {
    render(visits(school, null));
    const button = screen.getByRole('button', { name: 'Guarda: Scuola' });

    expect(document.activeElement).toBe(document.body);
    expect(fireEvent.mouseDown(button)).toBe(false);
    fireEvent.click(button);
    expect(onOpen).toHaveBeenCalledOnce();
    fireEvent.touchEnd(button, secondFinger);
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it('shows the sentence in a panel that is read with its title, with the focus on its button', () => {
    render(visits(school, school));
    const panel = screen.getByRole('dialog', { name: 'Scuola' });
    const button = screen.getByRole('button', { name: 'Va bene' });

    expect(document.getElementById(panel.getAttribute('aria-describedby')!)!.textContent).toBe(catalog.places.school.lockedLine);
    expect(screen.queryByRole('button', { name: 'Guarda: Scuola' })).toBeNull();
    expect(document.activeElement).toBe(button);
    fireEvent.click(button);
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.touchEnd(button, secondFinger);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('gives the focus back to the button after the panel, but does not take it on approach', () => {
    const { rerender } = render(visits(school, null));
    expect(document.activeElement).toBe(document.body);
    rerender(visits(school, school));
    rerender(visits(school, null));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Guarda: Scuola' }));

    rerender(visits(null, null));
    rerender(visits(school, null));
    expect(document.activeElement).toBe(document.body);
  });
});
