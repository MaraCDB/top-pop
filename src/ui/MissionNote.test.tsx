import { act, fireEvent, render, screen, within } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import type { Note, StoryNote } from '../core/hints';
import { MissionNote, NoteButton } from './MissionNote';

const SETTLED = 400;
const catalog = loadCatalog();
const { texts } = catalog;
const nilo: StoryNote = {
  kind: 'story',
  story: 'nilo',
  resident: 'nilo',
  title: 'Il gelato',
  goal: 'Trova il cucchiaio.',
  hint: 'Guarda al parco.',
  isFollowed: true,
  waitsFor: null,
  hasPuzzle: false,
};
const baker: StoryNote = { ...nilo, story: 'baker', resident: 'baker', title: 'Il pane', isFollowed: false, hasPuzzle: true };
const waiting: StoryNote = { ...baker, story: 'waiting', goal: '', hint: '', hasPuzzle: false, waitsFor: { resident: 'nilo' } };
const roll: Note = { kind: 'roll', piece: 'wood' };

describe('MissionNote', () => {
  const onTakeThere = vi.fn();
  const onFollow = vi.fn();
  const onOpenPuzzle = vi.fn();
  const onClose = vi.fn();
  const controls = createControls();
  const note = (notes: Note[]) => (
    <MissionNote catalog={catalog} controls={controls} notes={notes} onTakeThere={onTakeThere} onFollow={onFollow} onOpenPuzzle={onOpenPuzzle} onClose={onClose} />
  );
  const open = (notes: Note[]) => {
    const page = render(note(notes));
    act(() => void vi.advanceTimersByTime(SETTLED));
    return page;
  };
  const entry = (title: string) => within(screen.getByRole('heading', { name: title }).closest('li')!);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => void vi.useRealTimers());

  it('shows the goal and the hint, and takes the player there', () => {
    open([nilo]);
    expect(screen.getByRole('dialog', { name: texts.missions }).textContent).toContain('Trova il cucchiaio. Guarda al parco.');
    fireEvent.click(screen.getByRole('button', { name: 'Portami lì' }));
    expect(onTakeThere).toHaveBeenCalledExactlyOnceWith(nilo);
    expect(screen.queryByRole('button', { name: texts.followed })).toBeNull();
  });

  it('is described by the text of the first note, or by the sentence that says there is none', () => {
    const { unmount } = open([baker, roll]);
    expect(screen.getByRole('dialog', { description: 'Trova il cucchiaio. Guarda al parco.' })).toBeTruthy();
    unmount();
    open([]);
    expect(screen.getByRole('dialog', { description: texts['no-missions'] })).toBeTruthy();
  });

  it('is described by the first note that can go on now, or by the first one when all of them wait', () => {
    const descriptions: [Note[], string][] = [
      [[waiting, nilo], 'Trova il cucchiaio. Guarda al parco.'],
      [[waiting, roll], texts['roll-ready']],
      [[waiting, { ...waiting, story: 'other', waitsFor: { roll: 'wood' } }], 'Per andare avanti, aiuta prima Nilo.'],
    ];
    for (const [notes, description] of descriptions) {
      const { unmount } = open(notes);
      expect(screen.getByRole('dialog', { description })).toBeTruthy();
      unmount();
    }
  });

  it('chooses which of two stories to follow, says which one is followed, and opens the puzzle again', () => {
    open([nilo, baker]);
    expect(entry('Nilo: Il gelato').getByRole('button', { name: texts.followed }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(entry('Duilio: Il pane').getByRole('button', { name: texts.follow }));
    expect(onFollow).toHaveBeenCalledExactlyOnceWith('baker');
    fireEvent.click(entry('Duilio: Il pane').getByRole('button', { name: texts['open-puzzle'] }));
    expect(onOpenPuzzle).toHaveBeenCalledExactlyOnceWith('baker');
  });

  it('keeps the focus on the pressed button when its story moves to the top', () => {
    const { rerender } = open([nilo, baker]);
    const button = entry('Duilio: Il pane').getByRole('button', { name: texts.follow });
    button.focus();
    rerender(note([{ ...baker, isFollowed: true }, { ...nilo, isFollowed: false }]));

    expect(screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)).toEqual(['Duilio: Il pane', 'Nilo: Il gelato']);
    expect(document.activeElement).toBe(button);
    expect(button.textContent).toBe(texts.followed);
  });

  it('ignores the second tap of a double one when the followed story moves to the top', () => {
    const puzzle = { ...nilo, hasPuzzle: true };
    const { rerender } = open([puzzle, baker]);
    fireEvent.click(entry('Duilio: Il pane').getByRole('button', { name: texts.follow }));
    expect(onFollow).toHaveBeenCalledExactlyOnceWith('baker');
    rerender(note([{ ...baker, isFollowed: true }, { ...puzzle, isFollowed: false }]));
    const pressAll = () => [texts.follow, texts['take-me-there'], texts['open-puzzle']].forEach((name) => fireEvent.click(entry('Nilo: Il gelato').getByRole('button', { name })));

    act(() => void vi.advanceTimersByTime(SETTLED - 1));
    pressAll();
    expect(onFollow).toHaveBeenCalledOnce();
    expect(onTakeThere).not.toHaveBeenCalled();
    expect(onOpenPuzzle).not.toHaveBeenCalled();

    act(() => void vi.advanceTimersByTime(1));
    pressAll();
    expect(onFollow).toHaveBeenLastCalledWith('nilo');
    expect(onTakeThere).toHaveBeenCalledOnce();
    expect(onOpenPuzzle).toHaveBeenCalledExactlyOnceWith('nilo');
  });

  it('names whom to help for a story that waits, and leaves nothing to press on it', () => {
    open([nilo, waiting]);
    expect(entry('Duilio: Il pane').getByText('Per andare avanti, aiuta prima Nilo.')).toBeTruthy();
    expect(entry('Duilio: Il pane').queryByRole('button')).toBeNull();
    expect(screen.queryByRole('button', { name: texts.followed })).toBeNull();
  });

  it('takes the player to a roll that is ready, and says so when a story waits for it', () => {
    open([{ ...waiting, waitsFor: { roll: 'wood' } }, roll]);
    expect(screen.getByText(texts['unroll-first'])).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Portami lì' }));
    expect(onTakeThere).toHaveBeenCalledExactlyOnceWith(roll);
  });

  it('says it kindly when there is nothing to do', () => {
    open([]);
    expect(screen.getByText(texts['no-missions'])).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('NoteButton', () => {
  it('opens the note, also with a second finger, and leaves the focus where it is', () => {
    const onOpen = vi.fn();
    render(<NoteButton texts={texts} isHidden={false} onOpen={onOpen} />);
    const button = screen.getByRole('button', { name: texts.missions });
    expect(fireEvent.mouseDown(button)).toBe(false);
    fireEvent.click(button);
    fireEvent.touchEnd(button, { touches: [{ identifier: 1, target: document.body }] });
    expect(onOpen).toHaveBeenCalledTimes(2);
  });
});
