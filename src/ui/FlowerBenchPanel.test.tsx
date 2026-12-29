import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls, type Controls } from '../app/controls';
import { FlowerBenchPanel } from './FlowerBenchPanel';

const SETTLED = 400;
const { texts } = loadCatalog();

describe('FlowerBenchPanel', () => {
  const onPlay = vi.fn();
  const onRestart = vi.fn();
  const onClose = vi.fn();
  let controls: Controls;
  let stopKeyboard: () => void;
  let opener: HTMLButtonElement;

  const wait = (ms = SETTLED) => act(() => void vi.advanceTimersByTime(ms));
  const button = (key: string) => screen.getByRole('button', { name: texts[key] });
  const click = (key: string) => fireEvent.click(button(key));
  const answers = () => screen.getAllByRole('button').filter((shown) => shown !== opener);
  const dialog = () => screen.getByRole('dialog', { name: texts['flowers-title'] });

  function open() {
    const page = render(<FlowerBenchPanel texts={texts} controls={controls} onPlay={onPlay} onRestart={onRestart} onClose={onClose} />);
    wait();
    return page;
  }

  function askToRestart() {
    click('flowers-restart');
    wait();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    controls = createControls();
    stopKeyboard = controls.listenToKeyboard();
    opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
  });

  afterEach(() => {
    stopKeyboard();
    opener.remove();
    vi.useRealTimers();
  });

  it('asks first whether to play or to start again, with the focus on playing', () => {
    open();

    expect(dialog().textContent).toContain(texts['flowers-question']);
    expect(answers().map((answer) => answer.textContent || answer.getAttribute('aria-label'))).toEqual([texts['flowers-play'], texts['flowers-restart'], texts.close]);
    expect(document.activeElement).toBe(button('flowers-play'));
  });

  it('plays with the flowers there are', () => {
    open();
    click('flowers-play');

    expect(onPlay).toHaveBeenCalledOnce();
    expect(onRestart).not.toHaveBeenCalled();
  });

  it('asks a confirmation before starting again, with the focus on keeping the flowers', () => {
    open();
    askToRestart();

    expect(dialog().textContent).toContain(texts['flowers-restart-question']);
    expect(answers().map((answer) => answer.textContent || answer.getAttribute('aria-label'))).toEqual([texts['flowers-keep'], texts['flowers-restart-confirm'], texts.close]);
    expect(document.activeElement).toBe(button('flowers-keep'));
    expect(onRestart).not.toHaveBeenCalled();

    click('flowers-keep');
    expect(dialog().textContent).toContain(texts['flowers-question']);
    expect(document.activeElement).toBe(button('flowers-play'));

    wait();
    askToRestart();
    click('flowers-restart-confirm');
    expect(onRestart).toHaveBeenCalledOnce();
    expect(onPlay).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('is not confirmed by the second tap of a double tap', () => {
    open();
    click('flowers-restart');
    const confirm = button('flowers-restart-confirm');
    fireEvent.click(confirm);
    fireEvent.touchEnd(confirm, { touches: [{}] });
    wait(SETTLED - 1);
    fireEvent.click(confirm);
    expect(onRestart).not.toHaveBeenCalled();

    wait(1);
    fireEvent.click(confirm);
    expect(onRestart).toHaveBeenCalledOnce();
  });

  const ways: [string, () => void][] = [
    ['the button to close', () => click('close')],
    ['Esc', () => void fireEvent.keyDown(window, { key: 'Escape' })],
    ['B', () => controls.press('Escape')],
  ];

  describe.each(ways)('closed with %s', (_, close) => {
    it.each<[string, () => void]>([
      ['the first question', () => {}],
      ['the confirmation', askToRestart],
    ])('changes nothing from %s', (_, reach) => {
      open();
      reach();
      act(close);

      expect(onClose).toHaveBeenCalledOnce();
      expect(onPlay).not.toHaveBeenCalled();
      expect(onRestart).not.toHaveBeenCalled();
    });
  });

  it('gives the focus back to what had it, when it goes away from either step', () => {
    for (const reach of [() => {}, askToRestart]) {
      const { unmount } = open();
      reach();
      unmount();
      expect(document.activeElement).toBe(opener);
    }
  });

  it.each<[string, () => void]>([
    ['playing', () => click('flowers-play')],
    ['starting again', () => {
      askToRestart();
      click('flowers-restart-confirm');
    }],
  ])('leaves the focus to the game after %s', (_, choose) => {
    const { unmount } = open();
    choose();
    unmount();

    expect(document.activeElement).not.toBe(opener);
  });
});
