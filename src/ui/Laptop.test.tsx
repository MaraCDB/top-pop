import { act, fireEvent, render, screen, within } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import { ANIMALS, AVATAR_OPTIONS, PIECE_PLACES } from '../core/names';
import { NEW_WARDROBE, PIECE_COST, pieceId, type Wardrobe } from '../core/tickets';
import { DEFAULT_LOOK } from '../scene/avatar';
import { Laptop } from './Laptop';

const { texts } = loadCatalog();

function open(wardrobe: Partial<Wardrobe> = {}) {
  const controls = createControls();
  const onPreview = vi.fn();
  const onBuy = vi.fn();
  const onClose = vi.fn();
  const panel = (changed: Partial<Wardrobe>) => (
    <Laptop texts={texts} controls={controls} wardrobe={{ ...NEW_WARDROBE, ...changed }} look={DEFAULT_LOOK} onPreview={onPreview} onBuy={onBuy} onClose={onClose} />
  );
  const { rerender } = render(panel(wardrobe));
  return { controls, onPreview, onBuy, onClose, update: (changed: Partial<Wardrobe>) => rerender(panel(changed)) };
}

const rowOf = (piece: string) => screen.getByRole('button', { name: piece }).closest('li')!;
const takeButton = (piece: string, name = texts['laptop-take']) => within(rowOf(piece)).getByRole<HTMLButtonElement>('button', { name });
const press = (controls: ReturnType<typeof createControls>, key: 'ArrowRight') =>
  act(() => {
    controls.press(key);
    controls.release(key);
  });

const EARS = 'Orecchie da gattino';
const SUIT = 'Tuta da gattino';
const TAIL = 'Coda da gattino';

describe('Laptop', () => {
  it('shows every piece, also the ones not taken', () => {
    open();

    expect(screen.getByRole('dialog', { name: 'Portatile' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Gattino' })).toBeTruthy();
    for (const piece of [EARS, SUIT, TAIL]) expect(rowOf(piece).textContent).toContain('2 biglietti');
    expect(texts['laptop-cost']).toContain(String(PIECE_COST));
  });

  it('tries a piece on without spending', () => {
    const { onPreview, onBuy } = open({ tickets: 5 });

    fireEvent.click(screen.getByRole('button', { name: EARS }));
    expect(onPreview).toHaveBeenLastCalledWith({ ...DEFAULT_LOOK, headPiece: 'cat' });
    fireEvent.click(screen.getByRole('button', { name: TAIL }));
    expect(onPreview).toHaveBeenLastCalledWith({ ...DEFAULT_LOOK, backPiece: 'cat' });
    expect(onBuy).not.toHaveBeenCalled();
  });

  it('takes a piece with one tap and no confirmation', () => {
    const { onBuy, onPreview, update } = open({ tickets: 2 });

    fireEvent.click(takeButton(SUIT));
    expect(onBuy).toHaveBeenCalledExactlyOnceWith('cat-body');
    expect(onPreview).not.toHaveBeenCalled();

    update({ tickets: 0, pieces: ['cat-body'] });
    const taken = takeButton(SUIT, texts['laptop-owned']);
    expect(taken.disabled).toBe(true);
    expect(rowOf(SUIT).textContent).not.toContain('2 biglietti');
    taken.click();
    expect(onBuy).toHaveBeenCalledTimes(1);
  });

  it('does not take a piece with fewer than two tickets', () => {
    const { onBuy } = open({ tickets: 1 });

    const take = takeButton(EARS);
    expect(take.disabled).toBe(true);
    take.click();
    fireEvent.touchEnd(take, { touches: [{}] });
    expect(onBuy).not.toHaveBeenCalled();
  });

  it('does not take a piece twice', () => {
    const { onBuy } = open({ tickets: 9, pieces: ['cat-head'] });

    const taken = takeButton(EARS, texts['laptop-owned']);
    expect(taken.disabled).toBe(true);
    taken.click();
    fireEvent.touchEnd(taken, { touches: [{}] });
    expect(onBuy).not.toHaveBeenCalled();
    expect(takeButton(TAIL).disabled).toBe(false);
  });

  it('shows the tickets it has', () => {
    const { update } = open({ tickets: 7 });

    expect(screen.getByText('Biglietti: 7')).toBeTruthy();
    update({ tickets: 5 });
    expect(screen.getByText('Biglietti: 5')).toBeTruthy();
  });

  it('moves the focus past the buttons that cannot be pressed', () => {
    const { controls } = open();

    for (const piece of [EARS, SUIT, TAIL]) {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: piece }));
      press(controls, 'ArrowRight');
    }
    expect(document.activeElement).toBe(screen.getByRole('button', { name: texts.close }));
  });

  it('has a text for every animal, piece and option name', () => {
    const keys = [
      ...ANIMALS.map((animal) => `animal-${animal}`),
      ...ANIMALS.flatMap((animal) => PIECE_PLACES.map((place) => `piece-${pieceId(animal, place)}`)),
      ...PIECE_PLACES.flatMap((place) => AVATAR_OPTIONS[`${place}Piece`].map((option) => `${place}-piece-${option}`)),
    ];

    expect(keys.filter((key) => !texts[key]?.trim())).toEqual([]);
  });
});
