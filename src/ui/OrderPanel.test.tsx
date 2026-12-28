import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import { OrderPanel } from './OrderPanel';

const SETTLED = 400;
const { texts } = loadCatalog();
const pieces = [
  { id: 'park', text: 'Parco' },
  { id: 'milk', text: 'Latte' },
  { id: 'cartoon', text: 'Cartone' },
];

describe('OrderPanel', () => {
  const onOrder = vi.fn();
  const onClose = vi.fn();
  const controls = createControls();
  let stopKeyboard: () => void;
  const wait = () => act(() => void vi.advanceTimersByTime(SETTLED));
  const piece = (text: string) => screen.getByRole('button', { name: new RegExp(text) });
  const press = (key: string) => {
    fireEvent.keyDown(document.activeElement ?? window, { key });
    fireEvent.keyUp(document.activeElement ?? window, { key });
  };
  const panel = (wrongAnswers = 0) => (
    <OrderPanel texts={texts} controls={controls} title="La mattina" prompt="In ordine!" pieces={pieces} wrongAnswers={wrongAnswers} onOrder={onOrder} onClose={onClose} />
  );

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    stopKeyboard = controls.listenToKeyboard();
  });

  afterEach(() => {
    stopKeyboard();
    vi.useRealTimers();
  });

  it('is described by the question', () => {
    render(panel());
    expect(screen.getByRole('dialog', { name: 'La mattina', description: 'In ordine!' })).toBeTruthy();
  });

  it('is solved with taps only, and shows the number of each piece', () => {
    render(panel());
    wait();
    fireEvent.click(piece('Latte'));
    fireEvent.click(piece('Cartone'));
    expect(piece('Latte').textContent).toBe('1Latte');
    expect(piece('Cartone').getAttribute('aria-pressed')).toBe('true');
    expect(onOrder).not.toHaveBeenCalled();
    fireEvent.click(piece('Parco'));
    expect(onOrder).toHaveBeenCalledExactlyOnceWith(['milk', 'cartoon', 'park']);
  });

  it('takes back a piece with a second tap, and the next ones move up', () => {
    render(panel());
    wait();
    fireEvent.click(piece('Parco'));
    fireEvent.click(piece('Latte'));
    fireEvent.click(piece('Parco'));
    expect(piece('Parco').textContent).toBe('Parco');
    expect(piece('Latte').textContent).toBe('1Latte');
  });

  it('is solved with the keyboard only', () => {
    render(panel());
    wait();
    expect(document.activeElement).toBe(piece('Parco'));
    press('ArrowDown');
    act(() => controls.press('Enter'));
    press('ArrowRight');
    act(() => controls.press('Enter'));
    press('ArrowUp');
    press('ArrowUp');
    act(() => controls.press('Enter'));
    expect(onOrder).toHaveBeenCalledExactlyOnceWith(['milk', 'cartoon', 'park']);
  });

  it('puts the pieces back after a wrong answer, says it kindly, and lets the player try again', () => {
    const { rerender } = render(panel());
    wait();
    for (const text of ['Parco', 'Latte', 'Cartone']) fireEvent.click(piece(text));
    rerender(panel(1));

    expect(screen.getByRole('status').textContent).toBe(texts['wrong-order']);
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(3);
    wait();
    fireEvent.click(piece('Latte'));
    expect(screen.getByRole('status').textContent).toBe('');
    expect(piece('Latte').textContent).toBe('1Latte');
  });

  it('closes with Escape and with its button, without an answer', () => {
    render(panel());
    wait();
    press('Escape');
    fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onOrder).not.toHaveBeenCalled();
  });
});
