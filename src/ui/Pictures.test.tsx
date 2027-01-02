import { act, fireEvent, render, screen } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import { Pictures } from './Pictures';

const { texts } = loadCatalog();

function open() {
  const controls = createControls();
  const onPick = vi.fn();
  const onClose = vi.fn();
  render(<Pictures texts={texts} controls={controls} current="beach" onPick={onPick} onClose={onClose} />);
  return { controls, onPick, onClose };
}

const button = (name: string) => screen.getByRole('button', { name });

describe('Pictures', () => {
  it('lists the three pictures and marks the current one', () => {
    open();

    expect(screen.getByRole('dialog', { name: 'Quadri' })).toBeTruthy();
    expect(['Bosco', 'Spiaggia', 'Città'].map((name) => button(name).getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
  });

  it('tells which picture was picked', () => {
    const { onPick, onClose } = open();

    fireEvent.click(button('Città'));

    expect(onPick).toHaveBeenCalledExactlyOnceWith('city');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes with the close button and with Escape', () => {
    const { controls, onPick, onClose } = open();

    fireEvent.click(button(texts.close));
    expect(onClose).toHaveBeenCalledTimes(1);

    act(() => {
      controls.press('Escape');
      controls.release('Escape');
    });
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onPick).not.toHaveBeenCalled();
  });
});
