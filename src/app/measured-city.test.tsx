import { act, cleanup, render, screen, waitFor } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_LOOK } from '../scene/avatar';
import { createWorld, type World } from '../scene/world';
import { FakeStorage } from '../test/fake-storage';
import { App } from './App';
import { loadCatalog } from './catalog';
import { createGame } from './game';

vi.mock('../scene/world', () => ({ createWorld: vi.fn() }));

const catalog = loadCatalog();

describe('App with a city to measure', () => {
  const stop = vi.fn();
  const onCity = vi.fn(() => stop);
  const world = {
    status: { where: { area: 'town', x: -22, z: 0.6 }, view: 'city', quality: { pixelRatio: 1, shadows: 'static', trees: 95, outlines: 'all' }, isReady: true, isTravelling: false, calls: 1, triangles: 1 },
    visitables: [],
    on: () => () => {},
    goTo() {},
    steer() {},
    holdCast() {},
    project: () => ({ left: 0, top: 0, visible: false }),
    frame() {},
    resize() {},
    dispose() {},
  } as Partial<World> as World;
  let finish: () => Promise<void>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createWorld).mockImplementation(
      (_canvas, _game, _quality, onProgress) =>
        new Promise((resolve) => {
          finish = () =>
            act(async () => {
              onProgress(1, 1);
              resolve(world);
            });
        }),
    );
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('gives the city and its canvas once, when the loading screen is gone, and stops with the page', async () => {
    const storage = new FakeStorage();
    const game = createGame(catalog, storage, () => new Date());
    game.change((state) => ({ ...state, player: { name: 'Pia', look: DEFAULT_LOOK } }));
    const { unmount } = render(<App game={game} storage={storage} onCity={onCity} />);
    await act(async () => {});
    expect(onCity).not.toHaveBeenCalled();

    await finish();

    expect(onCity).toHaveBeenCalledOnce();
    expect(onCity).toHaveBeenCalledWith(world, screen.getByRole('img'));
    expect(screen.queryByRole('progressbar')).toBeNull();

    unmount();
    await waitFor(() => expect(stop).toHaveBeenCalledOnce());
  });
});
