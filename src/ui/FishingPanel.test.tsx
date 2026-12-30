import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import { createGame, type Game } from '../app/game';
import { listCatches } from '../core/fishing';
import { newGame } from '../core/state';
import { FakeStorage } from '../test/fake-storage';
import { FishingPanel } from './FishingPanel';

const SETTLED = 400;
const FRAME = 100;
const catalog = loadCatalog();
const { texts } = catalog;
const secondFinger = { touches: [{ identifier: 1, target: document.body }] };

describe('FishingPanel', () => {
  const onClose = vi.fn();
  const random = vi.fn(() => 0);
  const controls = createControls();
  const passTime: { current: ((milliseconds: number) => void) | null } = { current: null };
  let storage: FakeStorage;
  let game: Game;
  let stopKeyboard: () => void;

  const bigButton = () => document.querySelector<HTMLButtonElement>('.fishing-button')!;
  const words = () => screen.getByRole('status').textContent;
  const savedCatches = () => createGame(catalog, storage, () => new Date()).state.album.catches;
  const wait = () => act(() => void vi.advanceTimersByTime(SETTLED));
  const tap = () => fireEvent.click(bigButton());
  const pass = (seconds: number) =>
    act(() => {
      for (let frames = Math.round((seconds * 1000) / FRAME); frames > 0; frames -= 1) passTime.current!(FRAME);
    });

  function open(isCalm = false) {
    game = createGame(catalog, storage, () => new Date(), isCalm);
    const page = render(<FishingPanel game={game} controls={controls} passTime={passTime} onClose={onClose} random={random} />);
    wait();
    return page;
  }

  const goTo = {
    idle: () => {},
    waiting: () => void tap(),
    bite: () => {
      tap();
      pass(2.1);
    },
    missed: () => {
      goTo.bite();
      pass(1.3);
    },
    caught: () => {
      goTo.bite();
      tap();
      wait();
    },
  };
  type Phase = keyof typeof goTo;
  const phases = Object.keys(goTo) as Phase[];

  const waysToPress: [string, () => unknown][] = [
    ['a tap', tap],
    ['Space', () => fireEvent.keyDown(bigButton(), { key: ' ' })],
    ['the drawn A button', () => act(() => controls.press('Enter'))],
    ['a second finger', () => fireEvent.touchEnd(bigButton(), secondFinger)],
  ];

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    storage = new FakeStorage();
    stopKeyboard = controls.listenToKeyboard();
  });

  afterEach(() => {
    stopKeyboard();
    vi.useRealTimers();
  });

  it.each<[Phase, string, string]>([
    ['idle', 'cast-line', 'fishing-start'],
    ['waiting', 'wait', 'fishing-wait'],
    ['bite', 'pull', 'pull'],
    ['missed', 'cast-line', 'fishing-missed'],
    ['caught', 'cast-line', 'back-in-the-sea'],
  ])('in the phase %s has the button "%s" with the focus, and its words', (phase, button, text) => {
    open();
    goTo[phase]();

    expect(bigButton().textContent).toBe(texts[button]);
    expect(bigButton().getAttribute('aria-disabled')).toBe(String(phase === 'waiting'));
    expect(words()).toContain(texts[text]);
    expect(document.activeElement).toBe(bigButton());
  });

  it('is described by what to do when it opens', () => {
    open();
    expect(screen.getByRole('dialog', { name: texts.fish, description: texts['fishing-start'] })).toBeTruthy();
  });

  it('writes and announces "Tira!" in the same place where the other words are', () => {
    open();
    const status = screen.getByRole('status');
    goTo.bite();

    expect(screen.getByRole('status')).toBe(status);
    expect(status.textContent).toBe('Tira!');
  });

  it('does nothing with a tap during the wait', () => {
    open();
    goTo.waiting();
    tap();
    pass(1.5);
    expect(bigButton().textContent).toBe(texts.wait);
    pass(0.6);
    expect(words()).toBe('Tira!');
  });

  it('counts the first tap of the bite, at once', () => {
    open();
    goTo.bite();
    tap();
    expect(savedCatches()).toHaveLength(1);
  });

  it('does not throw again with the second tap of a double one on a catch', () => {
    open();
    goTo.bite();
    tap();
    tap();
    expect(bigButton().textContent).toBe(texts['cast-line']);
    wait();
    tap();
    expect(bigButton().textContent).toBe(texts.wait);
  });

  it.each(waysToPress)('does nothing with %s just after an escape, with the same look, and then throws again', (_, press) => {
    open();
    goTo.missed();
    const look = bigButton().outerHTML;
    press();
    controls.release('Enter');
    pass(0.1);
    press();
    controls.release('Enter');
    expect(words()).toBe(texts['fishing-missed']);
    expect(bigButton().outerHTML).toBe(look);

    pass(0.4);
    expect(bigButton().outerHTML).toBe(look);
    press();
    expect(bigButton().textContent).toBe(texts.wait);
  });

  const pointers: [string, () => unknown][] = [
    [
      'the mouse',
      () => {
        fireEvent.mouseDown(bigButton());
        tap();
      },
    ],
    ['a second finger', () => fireEvent.touchEnd(bigButton(), secondFinger)],
  ];

  it.each(phases.flatMap((phase) => pointers.map(([name, press]) => [name, phase, press] as const)))('takes the focus back when it is pressed with %s in the phase %s, so that Enter does not close the panel', (_, phase, press) => {
    open();
    goTo[phase]();
    screen.getByRole('button', { name: texts['stop-fishing'] }).focus();
    press();
    expect(document.activeElement).toBe(bigButton());
    act(() => controls.press('Enter'));
    controls.release('Enter');
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(['Enter', ' '])('does not pull with the key "%s" held down since the throw', (key) => {
    open();
    fireEvent.keyDown(bigButton(), { key });
    if (key === 'Enter') tap();
    expect(bigButton().textContent).toBe(texts.wait);
    pass(2.1);

    expect(fireEvent.keyDown(bigButton(), { key, repeat: true })).toBe(false);
    expect(words()).toBe('Tira!');
    expect(savedCatches()).toEqual([]);
    pass(1.3);
    expect(fireEvent.keyDown(bigButton(), { key, repeat: true })).toBe(false);
    expect(bigButton().textContent).toBe(texts['cast-line']);
  });

  it.each(waysToPress)('is played with %s', (_, press) => {
    open();
    press();
    controls.release('Enter');
    pass(2.1);
    press();
    expect(savedCatches()).toHaveLength(1);
  });

  it('leaves twice the time to pull to who wants calm, and does not move the float', () => {
    open(true);
    goTo.bite();
    pass(2.2);
    expect(words()).toBe('Tira!');
    expect(document.querySelector('.float-drawing')!.classList).not.toContain('moving');
    pass(0.3);
    expect(words()).toBe(texts['fishing-missed']);
  });

  it('does not lose the bite in one long pause of the page', () => {
    open();
    goTo.bite();
    act(() => passTime.current!(60000));
    expect(words()).toBe('Tira!');
  });

  it('shows a new catch, and the same one the next time as already caught', () => {
    const [first] = Object.values(catalog.catches);
    open();
    goTo.caught();
    expect(words()).toContain(`${first.name} ${texts['new-catch']}`);
    expect(words()).toContain(first.text);
    expect(words()).toContain(`1 di ${listCatches(newGame(), catalog).length}`);

    random.mockReturnValueOnce(0).mockReturnValueOnce(0.99);
    goTo.caught();
    expect(words()).toContain(`${first.name} ${texts['known-catch']}`);
    expect(words()).not.toContain(texts['new-catch']);
    expect(savedCatches()).toEqual([first.id]);
  });

  const waysOut: [string, () => unknown][] = [
    ['Escape', () => fireEvent.keyDown(document.activeElement!, { key: 'Escape' })],
    ['the drawn B button', () => act(() => controls.press('Escape'))],
    ['"Basta così"', () => fireEvent.click(screen.getByRole('button', { name: texts['stop-fishing'] }))],
  ];

  it.each(phases.flatMap((phase) => waysOut.map(([name, leave]) => [name, phase, leave] as const)))('is left with %s in the phase %s, with the catch already saved', (_, phase, leave) => {
    open();
    goTo[phase]();
    const saved = savedCatches();
    leave();

    expect(onClose).toHaveBeenCalledOnce();
    expect(saved).toHaveLength(phase === 'caught' ? 1 : 0);
  });

  it('stops listening to the time when it goes away', () => {
    open().unmount();
    expect(passTime.current).toBeNull();
  });
});
