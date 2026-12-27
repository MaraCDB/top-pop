import { fireEvent, render, screen } from '@testing-library/preact';
import { beforeEach, describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { BackToLab } from './BackToLab';

describe('BackToLab', () => {
  let link: HTMLAnchorElement;

  beforeEach(() => {
    render(<BackToLab texts={loadCatalog().texts} />);
    link = screen.getByRole('link', { name: 'Torna al Lab' });
  });

  it('opens the Lab in the same tab', () => {
    expect(link.href).toBe('https://lab.maramelchiori.it/');
    expect(link.target).toBe('');
  });

  it('does not take the focus with the mouse, but can be reached with Tab', () => {
    expect(fireEvent.mouseDown(link)).toBe(false);
    expect(link.tabIndex).toBe(0);
  });
});
