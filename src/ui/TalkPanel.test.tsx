import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createControls } from '../app/controls';
import { TalkPanel } from './TalkPanel';

const SETTLED = 400;
const { texts } = loadCatalog();

describe('TalkPanel', () => {
  const onFinish = vi.fn();
  const onClose = vi.fn();
  let stopKeyboard: () => void;
  const wait = () => act(() => void vi.advanceTimersByTime(SETTLED));
  const press = (key: string) => fireEvent.keyDown(document.activeElement ?? window, { key });
  const button = (name: string) => screen.getByRole('button', { name });

  function open(lines: string[]) {
    const controls = createControls();
    stopKeyboard = controls.listenToKeyboard();
    render(<TalkPanel texts={texts} controls={controls} title="Nilo" lines={lines} onFinish={onFinish} onClose={onClose} />);
    return controls;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    stopKeyboard();
    vi.useRealTimers();
  });

  it('is a dialog with the name of who speaks, one line at a time, and finishes after the last', () => {
    open(['Uno.', 'Due.']);
    wait();
    expect(screen.getByRole('dialog', { name: 'Nilo' }).textContent).toContain('Uno.');
    expect(document.activeElement).toBe(button('Avanti'));

    fireEvent.click(button('Avanti'));
    expect(screen.getByRole('dialog').textContent).toContain('Due.');
    expect(onFinish).not.toHaveBeenCalled();
    wait();
    fireEvent.click(button('Va bene'));
    expect(onFinish).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('gives a screen reader the first line with the title, and only the live line after "Avanti"', () => {
    open(['Uno.', 'Due.']);
    const live = screen.getByText('Uno.');
    expect(screen.getByRole('dialog', { name: 'Nilo', description: 'Uno.' })).toBeTruthy();
    wait();
    fireEvent.click(button('Avanti'));
    expect(screen.getByRole('dialog', { name: 'Nilo', description: '' })).toBeTruthy();
    expect(live.textContent).toBe('Due.');
    expect(live.getAttribute('aria-live')).toBe('polite');
    expect(document.querySelectorAll('[aria-live]')).toHaveLength(1);
  });

  it('ignores a tap that comes too early, so that a double tap skips no line', () => {
    open(['Uno.', 'Due.']);
    fireEvent.click(button('Avanti'));
    expect(screen.getByRole('dialog').textContent).toContain('Uno.');
    wait();
    fireEvent.click(button('Avanti'));
    fireEvent.click(button('Va bene'));
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('is left before the end with Escape, and finished by it on the last line', () => {
    open(['Uno.', 'Due.']);
    wait();
    press('Escape');
    expect(onClose).toHaveBeenCalledOnce();
    fireEvent.click(button('Avanti'));
    wait();
    press('Escape');
    expect(onFinish).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('has a button to leave only when there is more than one line', () => {
    open(['Uno.']);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('presses with A the button that has the focus, and keeps Tab and the arrows inside', () => {
    const controls = open(['Uno.', 'Due.']);
    wait();
    press('Tab');
    expect(document.activeElement).toBe(button('Chiudi'));
    press('Tab');
    expect(document.activeElement).toBe(button('Avanti'));
    press('ArrowRight');
    expect(document.activeElement).toBe(button('Chiudi'));
    fireEvent.keyUp(window, { key: 'ArrowRight' });
    press('ArrowLeft');
    expect(document.activeElement).toBe(button('Avanti'));

    act(() => controls.press('Enter'));
    expect(screen.getByRole('dialog').textContent).toContain('Due.');
  });

  it('brings Tab back inside when a tap on the panel has taken the focus away', () => {
    open(['Uno.', 'Due.']);
    act(() => (document.activeElement as HTMLElement).blur());
    expect(document.activeElement).toBe(document.body);
    expect(fireEvent.keyDown(document.body, { key: 'Tab', shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(button('Avanti'));
  });

  it('answers a second finger while the first is still on the joystick', () => {
    open(['Uno.']);
    wait();
    fireEvent.touchEnd(button('Va bene'), { touches: [{ identifier: 1, target: document.body }] });
    expect(onFinish).toHaveBeenCalledOnce();
  });
});
