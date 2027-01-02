import { act, fireEvent, render, screen, within } from '@testing-library/preact';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import { cleanName } from '../core/state';
import { Creator } from './Creator';

const { texts } = loadCatalog();

const WHOLE_CAT = ['cat-head', 'cat-body', 'cat-back'];

function open({ pieces = [], ...options }: { onCancel?: () => void; pieces?: string[] } = {}) {
  const controls = createControls();
  const onPreview = vi.fn();
  const onDone = vi.fn();
  const onTurn = vi.fn();
  render(<Creator texts={texts} controls={controls} pieces={pieces} initial={null} onPreview={onPreview} onTurn={onTurn} onDone={onDone} {...options} />);
  return { controls, onPreview, onDone, onTurn };
}

const choose = (text: string) => fireEvent.click(screen.getByRole('button', { name: text }));
const tabNames = () => [...document.querySelectorAll('.creator-tab')].map((tab) => tab.textContent);
const heading = (text: string) => screen.queryByRole('heading', { name: text });
const optionsUnder = (text: string) => within(heading(text)!.parentElement!).getAllByRole('button').map((button) => button.textContent);
const stage = () => document.querySelector('.creator-stage')!;
const press = (controls: ReturnType<typeof createControls>, key: 'Escape' | 'ArrowRight') =>
  act(() => {
    controls.press(key);
    controls.release(key);
  });

describe('Creator', () => {
  it('switches between the three tabs Corpo, Vestiti and Accessori', () => {
    open();

    expect(screen.getByRole('button', { name: texts['hair-long'] })).toBeTruthy();
    expect(screen.getByRole('button', { name: texts['skin-f6d3b8'] })).toBeTruthy();
    expect(screen.queryByRole('button', { name: texts['accessory-cap'] })).toBeNull();
    expect(screen.queryByRole('button', { name: texts['bottom-skirt'] })).toBeNull();

    choose(texts['creator-tab-clothes']);
    expect(screen.queryByRole('button', { name: texts['skin-f6d3b8'] })).toBeNull();
    expect(screen.queryByRole('button', { name: texts['accessory-cap'] })).toBeNull();
    expect(screen.getByRole('button', { name: texts['bottom-skirt'] })).toBeTruthy();

    choose(texts['creator-tab-accessories']);
    expect(screen.queryByRole('button', { name: texts['bottom-skirt'] })).toBeNull();
    expect(screen.getByRole('button', { name: texts['accessory-cap'] })).toBeTruthy();

    choose(texts['creator-tab-body']);
    expect(screen.getByRole('button', { name: texts['hair-long'] })).toBeTruthy();
  });

  it('draws a decorative icon on each tab and leaves the text as its name', () => {
    open();

    const tabs = document.querySelectorAll('.creator-tab');
    expect(tabs).toHaveLength(3);
    tabs.forEach((tab) => expect(tab.querySelector('svg[aria-hidden="true"]')).toBeTruthy());
    expect(screen.getByRole('button', { name: texts['creator-tab-body'] }).getAttribute('aria-pressed')).toBe('true');
  });

  it('names every colour for who cannot see it and shows the chosen one', () => {
    open();

    expect(screen.getAllByRole('button', { name: /./ }).filter((button) => button.querySelector('.creator-dot'))).toHaveLength(10);
    expect(screen.getByText(texts['skin-c98a5e'])).toBeTruthy();
    choose(texts['skin-6b3f2a']);
    expect(screen.getByText(texts['skin-6b3f2a']).tagName).toBe('P');
  });

  it('previews a skirt and a blue colour for the bottom', () => {
    const { onPreview } = open();

    choose(texts['creator-tab-clothes']);
    choose(texts['bottom-skirt']);
    expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({ bottomShape: 'skirt' }));
    const bottom = screen.getByRole('heading', { name: texts['creator-bottom'] }).parentElement!;
    fireEvent.click(within(bottom).getByRole('button', { name: texts['clothes-color-2f6fd0'] }));
    expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({ bottomShape: 'skirt', bottom: '#2f6fd0' }));
    expect(onPreview).toHaveBeenCalledTimes(2);
  });

  it('keeps the name as text and hands it clean to onDone', () => {
    const { onDone } = open();
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: texts['creator-name'] });

    expect(field.value).toBe('');
    expect(field.maxLength).toBe(12);
    fireEvent.input(field, { target: { value: '<b>Ciao</b>' } });
    expect(field.value).toBe('<b>Ciao</b>');
    expect(document.querySelector('b')).toBeNull();
    choose(texts['creator-done']);
    expect(onDone).toHaveBeenCalledWith({ name: cleanName('<b>Ciao</b>'), look: expect.objectContaining({ topShape: 'tshirt', bottomShape: 'trousers', headPiece: 'none', bodyPiece: 'none', backPiece: 'none' }) });
  });

  it('has the three tabs of phase 1 and no costumes tab without pieces', () => {
    open({ pieces: ['cat-head', 'cat-back'] });

    expect(tabNames()).toEqual([texts['creator-tab-body'], texts['creator-tab-clothes'], texts['creator-tab-accessories']]);
  });

  it('adds the costumes tab once a whole animal is owned', () => {
    open({ pieces: WHOLE_CAT });

    expect(tabNames()).toEqual([texts['creator-tab-body'], texts['creator-tab-clothes'], texts['creator-tab-accessories'], texts['creator-tab-costumes']]);
    expect(screen.getByRole('button', { name: texts['creator-tab-costumes'] }).querySelector('svg[aria-hidden="true"]')!.childElementCount).toBeGreaterThan(0);
  });

  it('puts the whole cat on with one tap on its card', () => {
    const { onPreview } = open({ pieces: WHOLE_CAT });

    choose(texts['creator-tab-costumes']);
    const card = screen.getByRole('button', { name: texts['animal-cat'] });
    expect(card.getAttribute('aria-pressed')).toBe('false');
    choose(texts['animal-cat']);
    expect(onPreview).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ headPiece: 'cat', bodyPiece: 'cat', backPiece: 'cat' }));
    expect(card.getAttribute('aria-pressed')).toBe('true');
  });

  it('lists only the pieces owned in the head, body and back rows', () => {
    open({ pieces: WHOLE_CAT });

    choose(texts['creator-tab-clothes']);
    expect(optionsUnder(texts['creator-body-piece'])).toEqual([texts['body-piece-none'], texts['body-piece-cat']]);
    choose(texts['creator-tab-accessories']);
    expect(optionsUnder(texts['creator-head-piece'])).toEqual([texts['head-piece-none'], texts['head-piece-cat']]);
    expect(optionsUnder(texts['creator-back-piece'])).toEqual([texts['back-piece-none'], texts['back-piece-cat']]);
  });

  it('hides a row when no piece of that place is owned', () => {
    open({ pieces: ['cat-head'] });

    choose(texts['creator-tab-clothes']);
    expect(heading(texts['creator-top'])).toBeTruthy();
    expect(heading(texts['creator-body-piece'])).toBeNull();
    expect(screen.queryByRole('button', { name: texts['body-piece-cat'] })).toBeNull();
    choose(texts['creator-tab-accessories']);
    expect(heading(texts['creator-head-piece'])).toBeTruthy();
    expect(heading(texts['creator-back-piece'])).toBeNull();
  });

  it('mixes a piece of one animal with others', () => {
    const { onPreview } = open({ pieces: ['cat-head'] });

    choose(texts['creator-tab-accessories']);
    choose(texts['head-piece-cat']);
    expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({ headPiece: 'cat', bodyPiece: 'none', backPiece: 'none' }));
  });

  it('saves the pieces with Fatto', () => {
    const { onDone } = open({ pieces: WHOLE_CAT });

    choose(texts['creator-tab-costumes']);
    choose(texts['animal-cat']);
    choose(texts['creator-done']);
    expect(onDone).toHaveBeenCalledWith({ name: 'Pop', look: expect.objectContaining({ headPiece: 'cat', bodyPiece: 'cat', backPiece: 'cat' }) });
  });

  it('turns an empty name into Pop', () => {
    const { onDone } = open();

    choose(texts['creator-done']);
    expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ name: 'Pop' }));
  });

  it('starts from the player already made and gives the same look back', () => {
    const look = { skin: '#6b3f2a', hairStyle: 'long', hairColor: '#c39bff', top: '#ef4f3c', bottom: '#ffffff', accessory: 'none', topShape: 'shirt', bottomShape: 'dungarees', headPiece: 'cat' } as const;
    const onDone = vi.fn();
    render(<Creator texts={texts} controls={createControls()} pieces={[]} initial={{ name: 'Anna', look }} onPreview={vi.fn()} onTurn={vi.fn()} onDone={onDone} />);

    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('Anna');
    expect(screen.getByRole('button', { name: texts['hair-long'] }).getAttribute('aria-pressed')).toBe('true');
    choose(texts['creator-done']);
    expect(onDone).toHaveBeenCalledWith({ name: 'Anna', look: { ...look, bodyPiece: 'none', backPiece: 'none' } });
  });

  it('keeps the button Fatto outside of what scrolls', () => {
    open();

    const done = screen.getByRole('button', { name: texts['creator-done'] });
    expect(done.closest('.creator-content')).toBeNull();
  });

  it('does nothing with Escape when there is nothing to go back to', () => {
    const { controls, onDone, onPreview } = open();

    press(controls, 'Escape');
    expect(onDone).not.toHaveBeenCalled();
    expect(onPreview).not.toHaveBeenCalled();
  });

  it('calls onCancel once with Escape', () => {
    const onCancel = vi.fn();
    const { controls } = open({ onCancel });

    press(controls, 'Escape');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('moves the focus with the arrows and presses with Enter', () => {
    const { controls } = open();
    const first = screen.getByRole('button', { name: texts['creator-tab-body'] });
    expect(document.activeElement).toBe(first);

    press(controls, 'ArrowRight');
    const second = screen.getByRole('button', { name: texts['creator-tab-clothes'] });
    expect(document.activeElement).toBe(second);
    act(() => controls.press('Enter'));
    expect(second.getAttribute('aria-pressed')).toBe('true');
  });

  it('turns the character by an eighth of a turn with the two round buttons, one way and the other', () => {
    const { onTurn } = open();

    choose(texts['creator-turn-right']);
    choose(texts['creator-turn-right']);
    choose(texts['creator-turn-left']);
    expect(onTurn.mock.calls).toEqual([[Math.PI / 4], [Math.PI / 2], [Math.PI / 4]]);
  });

  it('turns the character while a finger drags over the free part of the screen, and stops when it lets go', () => {
    const { onTurn } = open();

    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 150 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 120 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 120 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 300 });
    expect(onTurn).toHaveBeenCalledTimes(2);
    expect(onTurn.mock.calls[0][0]).toBeCloseTo(0.5);
    expect(onTurn.mock.calls[1][0]).toBeCloseTo(0.2);
  });

  it('goes on from the angle of the buttons when a drag begins, and a press on a button is not a drag', () => {
    const { onTurn } = open();

    fireEvent.pointerDown(screen.getByRole('button', { name: texts['creator-turn-right'] }), { pointerId: 1, clientX: 10 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 90 });
    expect(onTurn).not.toHaveBeenCalled();

    choose(texts['creator-turn-right']);
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 0 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 100 });
    expect(onTurn).toHaveBeenLastCalledWith(Math.PI / 4 + 1);
  });

  it('keeps the drag area outside of the panel, so the panel never starts a turn', () => {
    open();

    expect(stage().closest('.creator-panel')).toBeNull();
    expect(document.querySelector('.creator-panel')!.contains(stage())).toBe(false);
  });
});
