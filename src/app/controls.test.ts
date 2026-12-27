import { fireEvent } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createControls, type Controls } from './controls';

const RIGHT = { x: 1, z: 0 };
const UP = { x: 0, z: -1 };

describe('createControls', () => {
  let controls: Controls;
  let stopListening: () => void;
  const commands = { steer: vi.fn(), confirm: vi.fn(), cancel: vi.fn() };

  beforeEach(() => {
    vi.clearAllMocks();
    controls = createControls();
    stopListening = controls.listenToKeyboard();
    controls.connect(commands);
  });

  afterEach(() => {
    stopListening();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  const keyDown = (key: string, more: KeyboardEventInit = {}, target: Element | Window = window) => fireEvent.keyDown(target, { key, ...more });

  it.each([
    ['ArrowUp', UP],
    ['ArrowDown', { x: 0, z: 1 }],
    ['ArrowLeft', { x: -1, z: 0 }],
    ['ArrowRight', RIGHT],
  ])('steers with %s until it is released', (key, direction) => {
    keyDown(key);
    expect(commands.steer).toHaveBeenLastCalledWith(direction);
    fireEvent.keyUp(window, { key });
    expect(commands.steer).toHaveBeenLastCalledWith(null);
  });

  it('gives a diagonal of length 1, and nothing with two opposite arrows', () => {
    keyDown('ArrowUp');
    keyDown('ArrowRight');
    const diagonal = commands.steer.mock.lastCall![0];
    expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1);
    expect(diagonal.x).toBeCloseTo(-diagonal.z);

    fireEvent.keyUp(window, { key: 'ArrowUp' });
    keyDown('ArrowLeft');
    expect(commands.steer).toHaveBeenLastCalledWith(null);
  });

  it('confirms with Enter and cancels with Escape, once per press', () => {
    keyDown('Enter');
    keyDown('Enter', { repeat: true });
    keyDown('Escape');
    keyDown('Escape', { repeat: true });

    expect(commands.confirm).toHaveBeenCalledOnce();
    expect(commands.cancel).toHaveBeenCalledOnce();
  });

  it('takes from the browser only its own keys', () => {
    const isTaken = (key: string, more?: KeyboardEventInit) => !keyDown(key, more);

    expect(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape'].every((key) => isTaken(key))).toBe(true);
    expect(isTaken('ArrowDown', { repeat: true })).toBe(true);
    expect(['Tab', ' ', 'a', 'F5'].some((key) => isTaken(key))).toBe(false);
    expect(isTaken('ArrowLeft', { altKey: true })).toBe(false);
  });

  it('leaves Enter to the button that has the focus, but not the arrows', () => {
    const button = document.body.appendChild(document.createElement('button'));

    expect(keyDown('Enter', {}, button)).toBe(true);
    expect(commands.confirm).not.toHaveBeenCalled();
    keyDown('ArrowRight', {}, button);
    expect(commands.steer).toHaveBeenLastCalledWith(RIGHT);
  });

  it('leaves Enter to the link that has the focus, once per press', () => {
    const link = document.body.appendChild(document.createElement('a'));
    link.href = 'https://www.maramelchiori.it/';

    expect(keyDown('Enter', {}, link)).toBe(true);
    expect(keyDown('Enter', { repeat: true }, link)).toBe(false);
    expect(commands.confirm).not.toHaveBeenCalled();
  });

  it('lets a held Enter press the button with the focus only once', () => {
    const button = document.body.appendChild(document.createElement('button'));

    expect(keyDown('Enter', {}, button)).toBe(true);
    expect(keyDown('Enter', { repeat: true }, button)).toBe(false);
    expect(commands.confirm).not.toHaveBeenCalled();
  });

  it('releases everything when the player leaves the page', () => {
    keyDown('ArrowRight');
    window.dispatchEvent(new Event('blur'));
    expect(commands.steer).toHaveBeenLastCalledWith(null);

    keyDown('ArrowUp');
    expect(commands.steer).toHaveBeenLastCalledWith(UP);
    controls.point(RIGHT);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(commands.steer).toHaveBeenLastCalledWith(null);
  });

  it('forgets with releaseAll what is held down, until it is pressed again', () => {
    keyDown('ArrowRight');
    controls.point(UP);
    controls.releaseAll();
    expect(commands.steer).toHaveBeenLastCalledWith(null);

    commands.steer.mockClear();
    keyDown('ArrowRight', { repeat: true });
    fireEvent.keyUp(window, { key: 'ArrowRight' });
    expect(commands.steer).not.toHaveBeenCalled();
    keyDown('ArrowRight');
    expect(commands.steer).toHaveBeenLastCalledWith(RIGHT);
  });

  it('prefers the joystick to the arrows, and goes back to them', () => {
    keyDown('ArrowUp');
    controls.point(RIGHT);
    expect(commands.steer).toHaveBeenLastCalledWith(RIGHT);
    controls.point(null);
    expect(commands.steer).toHaveBeenLastCalledWith(UP);
  });

  it('stops whoever is disconnected and passes what is held to the next one', () => {
    const next = { steer: vi.fn(), confirm: vi.fn(), cancel: vi.fn() };
    const disconnect = controls.connect(commands);
    keyDown('ArrowRight');

    disconnect();
    expect(commands.steer).toHaveBeenLastCalledWith(null);
    keyDown('Enter');
    expect(commands.confirm).not.toHaveBeenCalled();

    controls.connect(next);
    expect(next.steer).toHaveBeenLastCalledWith(RIGHT);
  });

  it('listens no longer after it is stopped', () => {
    keyDown('ArrowRight');
    stopListening();
    expect(commands.steer).toHaveBeenLastCalledWith(null);
    commands.steer.mockClear();
    keyDown('ArrowUp');
    expect(commands.steer).not.toHaveBeenCalled();
  });
});
