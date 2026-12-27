import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { StaleNotice } from './StaleNotice';

const { texts } = loadCatalog();

describe('StaleNotice', () => {
  it('explains what happened, takes the focus and continues on request', () => {
    const onContinue = vi.fn();
    render(<StaleNotice texts={texts} onContinue={onContinue} />);
    const button = screen.getByRole('button', { name: 'Continua qui' });

    expect(screen.getByRole('alertdialog', { name: /^Il gioco è aperto in un’altra scheda/ })).toBeTruthy();
    expect(texts['stale-notice'].length).toBeLessThanOrEqual(140);
    expect(document.activeElement).toBe(button);

    fireEvent.click(button);
    expect(onContinue).toHaveBeenCalledOnce();
  });
});
