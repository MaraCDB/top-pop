import type { ComponentProps } from 'preact';
import { waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { App } from './app/App';
import { newGame } from './core/state';
import { SAVE_KEY } from './save/storage';

describe('the start of the page', () => {
  const realSave = JSON.stringify({ ...newGame(), revision: 3 });
  let drawn: ComponentProps<typeof App>[];
  const measureRequested = vi.fn<() => void>();

  async function open(address: string) {
    window.history.replaceState(null, '', address);
    await import('./main');
    await waitFor(() => expect(drawn).toHaveLength(1));
    return drawn[0];
  }

  beforeEach(() => {
    vi.resetModules();
    drawn = [];
    measureRequested.mockClear();
    vi.doMock('./app/App', () => ({ App: (props: ComponentProps<typeof App>) => (drawn.push(props), null) }));
    vi.doMock('./measure', async () => {
      measureRequested();
      return vi.importActual('./measure');
    });
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
    document.body.innerHTML = '<div id="app"></div>';
    localStorage.setItem(SAVE_KEY, realSave);
  });

  afterEach(() => {
    vi.doUnmock('./app/App');
    vi.doUnmock('./measure');
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  it('does not ask for the measure without ?fps and keeps the progress of the device', async () => {
    const { game, storage, installer, onCity } = await open('/');

    expect(measureRequested).not.toHaveBeenCalled();
    expect(storage).toBe(localStorage);
    expect(game.state.revision).toBe(3);
    expect(installer).toBeTruthy();
    expect(onCity).toBeUndefined();
  });

  it('starts the game of the measure on a storage in memory with ?fps', async () => {
    const { game, storage, installer, onCity } = await open('/?fps');

    expect(measureRequested).toHaveBeenCalledOnce();
    expect(storage).not.toBe(localStorage);
    expect(game.state.unrolled).toEqual(['wood', 'beach']);
    expect(installer).toBeNull();
    expect(onCity).toBeTypeOf('function');

    game.change((state) => ({ ...state, riding: !state.riding }));

    expect(game.saveStatus).toBe('saved');
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(SAVE_KEY)).toBe(realSave);
  });
});
