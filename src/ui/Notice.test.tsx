import { fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { Notice } from './Notice';

const { texts } = loadCatalog();

describe('Notice', () => {
  it.each([
    ['stale-notice', 'continue-here', /^Il gioco è aperto in un’altra scheda/, 'Continua qui'],
    ['broken-notice', 'reload', /^Qualcosa si è inceppato\. I tuoi progressi sono salvati\.$/, 'Ricarica'],
  ])('explains with %s what happened, takes the focus and acts on request', (text, action, sentence, name) => {
    const onAction = vi.fn();
    render(<Notice text={texts[text]} action={texts[action]} onAction={onAction} />);
    const button = screen.getByRole('button', { name });

    expect(screen.getByRole('alertdialog', { name: sentence })).toBeTruthy();
    expect(texts[text].length).toBeLessThanOrEqual(140);
    expect(document.activeElement).toBe(button);

    fireEvent.click(button);
    expect(onAction).toHaveBeenCalledOnce();
  });
});
