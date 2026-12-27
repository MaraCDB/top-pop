import { fireEvent, render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { DevelopmentRibbon } from './DevelopmentRibbon';

const SENTENCE = 'Gioco in sviluppo! Se vuoi saperne di più o commissionarmene uno, vai su www.maramelchiori.it';

describe('DevelopmentRibbon', () => {
  let ribbon: Element;

  beforeEach(() => {
    ribbon = render(<DevelopmentRibbon texts={loadCatalog().texts} />).container;
  });

  it('says once that the game is in development, with a link that keeps the game open', () => {
    const link = screen.getByRole<HTMLAnchorElement>('link', { name: 'www.maramelchiori.it' });

    expect(link.closest('p')!.textContent).toBe(SENTENCE);
    expect(link.href).toBe('https://www.maramelchiori.it/');
    expect(link.target).toBe('_blank');
    expect(link.relList.contains('noopener')).toBe(true);
    expect(link.tabIndex).toBe(0);
  });

  it('repeats the sentence only for the eyes', () => {
    const copies = [...ribbon.querySelectorAll('p[aria-hidden=true]')];

    expect(copies.length).toBeGreaterThan(1);
    expect(copies.every(({ textContent }) => textContent === SENTENCE)).toBe(true);
    expect(copies.every((copy) => copy.querySelector('a')!.tabIndex === -1)).toBe(true);
    expect(ribbon.querySelectorAll('p')).toHaveLength(copies.length + 1);
  });

  it('starts with a copy, so that the link to reach with Tab never slides out on the left', () => {
    expect(ribbon.querySelector('p')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('brings the whole link into the page when it takes the focus', () => {
    const link = screen.getByRole('link');
    link.scrollIntoView = vi.fn();
    link.focus();
    expect(link.scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ inline: 'center' }));
  });

  it('does not take the focus with the mouse', () => {
    expect(fireEvent.mouseDown(screen.getByRole('link'))).toBe(false);
  });
});
