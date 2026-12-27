import { render, screen } from '@testing-library/preact';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { LoadingScreen } from './LoadingScreen';

const { texts } = loadCatalog();

describe('LoadingScreen', () => {
  it('shows the name of the game and a bar that follows the progress', () => {
    const { rerender } = render(<LoadingScreen texts={texts} progress={{ done: 0, total: 8 }} />);
    const bar = screen.getByRole('progressbar', { name: texts.loading });
    const filling = bar.firstElementChild as HTMLElement;

    expect(screen.getByRole('heading', { name: 'Top Pop Ville' })).toBeTruthy();
    expect([bar.getAttribute('aria-valuemin'), bar.getAttribute('aria-valuenow'), bar.getAttribute('aria-valuemax')]).toEqual(['0', '0', '100']);

    rerender(<LoadingScreen texts={texts} progress={{ done: 6, total: 8 }} />);
    expect(bar.getAttribute('aria-valuenow')).toBe('75');
    expect(filling.style.width).toBe('75%');
  });
});
