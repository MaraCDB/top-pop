import { cleanup, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGame } from '../app/game';
import { dayKey } from '../core/calendar';
import { progressOf } from '../core/rules';
import { newGame } from '../core/state';
import { readState } from '../save/migrate';
import { SAVE_KEY } from '../save/storage';
import { FakeStorage } from '../test/fake-storage';
import { threeStoriesCatalog } from '../test/three-stories';
import { openPreview } from './index';
import { PreviewPanel } from './PreviewPanel';
import { chooseDay, PREVIEW_KEY, previewClock, previewStorage } from './session';

function showPanel(catalog = threeStoriesCatalog(), storage = new FakeStorage()) {
  const game = createGame(catalog, previewStorage(storage), previewClock);
  render(<PreviewPanel game={game} />);
  return { game, storage };
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const choose = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const isPressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed') === 'true';

afterEach(() => {
  cleanup();
  chooseDay(null);
});

describe('the panel of the author', () => {
  it('brings the game to chapter 2 of Ines without writing the real save', async () => {
    const { game, storage } = showPanel();
    choose('Storia', 'ines');
    await vi.waitFor(() => expect(screen.getByRole('option', { name: '2. Un capitolo' })).toHaveProperty('value', 'ines-2'));
    choose('Capitolo', 'ines-2');
    press('Vai a questo punto');
    expect(progressOf(game.state, 'ines')).toMatchObject({ done: ['ines-1'], step: 'use-bench' });
    await vi.waitFor(() => expect(screen.getByRole('status').textContent).toBe('Fatto.'));
    expect(storage.writes).not.toContain(SAVE_KEY);
  });

  it('changes the season, the time of day and the pieces', async () => {
    const { game } = showPanel();
    press('Inverno');
    expect(dayKey(previewClock()).slice(5)).toBe('01-15');
    press('Oggi');
    expect(dayKey(previewClock())).toBe(dayKey(new Date()));

    press('Notte');
    expect(game.state.time).toBe('night');
    await vi.waitFor(() => expect(isPressed('Notte')).toBe(true));

    const wood = within(screen.getAllByRole('group', { name: 'Bosco' })[0]);
    fireEvent.click(wood.getByRole('button', { name: 'Rotolo pronto' }));
    await vi.waitFor(() => expect(wood.getByRole('button', { name: 'Rotolo pronto' }).getAttribute('aria-pressed')).toBe('true'));
  });

  it('moves the clock to the written day, also backwards, and to today when the field is emptied', () => {
    showPanel();
    choose('Giorno', '2001-02-03');
    expect(dayKey(previewClock())).toBe('2001-02-03');
    choose('Giorno', '');
    expect(dayKey(previewClock())).toBe(dayKey(new Date()));
  });

  it('chooses a special day, and starting again goes back to the one of the date', async () => {
    const easter = { id: 'easter', name: 'Pasqua', date: '03-28', firstDate: '2027-03-28', layer: {}, story: 'ines', boardNote: '' };
    const { game } = showPanel({ ...threeStoriesCatalog(), days: { easter } });
    choose('Giornata', 'easter');
    expect(game.state.albumDay).toBe('easter');
    press('Ricomincia da capo');
    expect(game.state.albumDay).toBeNull();
    await vi.waitFor(() => expect(screen.getByLabelText('Giornata')).toHaveProperty('value', ''));
  });

  it.each([
    ['broken', 'broken'],
    ['of an older version', JSON.stringify({ ...newGame(), version: 0 })],
  ])('opens on a preview save that is %s and repairs it starting again', (_, save) => {
    const storage = new FakeStorage({ [PREVIEW_KEY]: save, [SAVE_KEY]: 'real' });
    showPanel(threeStoriesCatalog(), storage);
    press('Ricomincia da capo');
    expect(readState(JSON.parse(storage.getItem(PREVIEW_KEY)!))).not.toBeNull();
    expect(storage.getItem(SAVE_KEY)).toBe('real');
    expect(storage.writes).not.toContain(SAVE_KEY);
  });

  it('says when the sheets have no story and no special day', () => {
    showPanel({ ...threeStoriesCatalog(), stories: {}, days: {} });
    expect(screen.getByText('Nessuna storia nelle schede, per ora.')).toBeTruthy();
    expect(screen.getByText('Nessuna giornata nelle schede, per ora.')).toBeTruthy();
  });

  it('keeps its keys away from the game, closes with Escape and takes the focus with it', async () => {
    showPanel();
    const section = screen.getByRole('region', { name: 'Anteprima' });
    section.focus();
    expect(document.activeElement).toBe(section);
    const heard = vi.fn();
    window.addEventListener('keydown', heard);
    fireEvent.keyDown(screen.getByLabelText('Storia'), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Chiudi' }), { key: 'Escape' });
    expect(heard).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Anteprima' })));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(heard).toHaveBeenCalledOnce();
    press('Anteprima');
    await vi.waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Chiudi' })));
    window.removeEventListener('keydown', heard);
  });

  it('goes on the page on its own, outside the game', () => {
    openPreview(createGame(threeStoriesCatalog(), previewStorage(new FakeStorage()), previewClock));
    expect(document.body.firstElementChild?.className).toBe('preview');
    expect(document.querySelector('.preview .preview-panel')).not.toBeNull();
    document.querySelector('.preview')!.remove();
  });
});
