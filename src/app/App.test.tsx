import { act, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Spot } from '../core/sheets';
import { createWorld, type World, type WorldEvent } from '../scene/world';
import { FakeStorage } from '../test/fake-storage';
import { App } from './App';
import { loadCatalog } from './catalog';
import { hasRoomForFrames, hasTouch, onRoomForFramesChange, reloadPage } from './device';
import { createGame, type Game } from './game';

vi.mock('../scene/world', () => ({ createWorld: vi.fn() }));
vi.mock('./device', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./device')>()),
  hasTouch: vi.fn(),
  hasRoomForFrames: vi.fn(),
  onRoomForFramesChange: vi.fn(),
  reloadPage: vi.fn(),
}));

const FRAME = 16;
const SETTLED = 400;
const WHERE: Spot = { area: 'town', x: 6, z: 14 };
const catalog = loadCatalog();
const { texts } = catalog;

describe('App', () => {
  let storage: FakeStorage;
  let game: Game;
  let changeSize: () => void;
  let changeRoom: (hasRoom: boolean) => void;
  let sendWorldEvent: (event: WorldEvent) => void;
  let report: (done: number, total: number) => void;
  let finish: () => Promise<void>;
  let fail: () => Promise<void>;
  const stopWatchingSize = vi.fn();
  const world = {
    status: { where: WHERE, view: 'city', quality: { pixelRatio: 2, shadows: 'static', trees: 95, outlines: 'all' }, isReady: true, calls: 1, triangles: 1 },
    goTo: vi.fn(),
    steer: vi.fn(),
    setView: vi.fn(),
    project: vi.fn(),
    frame: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
    on: vi.fn((listener) => {
      sendWorldEvent = listener;
      return () => {};
    }),
  } satisfies World;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    vi.mocked(hasTouch).mockReturnValue(false);
    vi.mocked(hasRoomForFrames).mockReturnValue(false);
    vi.mocked(onRoomForFramesChange).mockImplementation((listener) => {
      changeRoom = (hasRoom) => act(() => listener(hasRoom));
      return () => {};
    });
    vi.mocked(createWorld).mockImplementation((_canvas, _game, _quality, onProgress) => {
      report = (done, total) => act(() => onProgress(done, total));
      return new Promise((resolve, reject) => {
        finish = async () => {
          report(8, 8);
          await act(async () => resolve(world));
        };
        fail = () => act(async () => reject(new Error('no WebGL')));
      });
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(listener: () => void) {
          changeSize = listener;
        }
        observe() {}
        disconnect = stopWatchingSize;
      },
    );
    storage = new FakeStorage();
    game = createGame(catalog, storage, () => new Date());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  async function play() {
    const page = render(<App game={game} />);
    await finish();
    act(() => {
      vi.advanceTimersByTime(SETTLED);
    });
    vi.clearAllMocks();
    return page;
  }

  function saveInAnotherTab() {
    createGame(catalog, storage, () => new Date()).change((state) => ({ ...state, items: ['lamp'] }));
    act(() => game.change((state) => ({ ...state, items: ['poster'] })));
  }

  const loadingBar = () => screen.queryByRole('progressbar');
  const pressKey = (key: string) => fireEvent.keyDown(window, { key });

  it('shows the game name as the heading, while loading and while playing', async () => {
    render(<App game={game} />);
    expect(screen.getByRole('heading', { name: 'Top Pop Ville' })).toBeTruthy();
    await finish();
    expect(screen.getByRole('heading', { name: 'Top Pop Ville' })).toBeTruthy();
  });

  it.each([
    ['says that the game is in development', 'development-site'],
    ['offers the way back to the Lab', 'back-to-lab'],
  ])('%s while loading, playing and blocked', async (_, text) => {
    const link = () => screen.queryByRole('link', { name: texts[text] });
    render(<App game={game} />);
    expect(loadingBar()).toBeTruthy();
    expect(link()).toBeTruthy();

    await finish();
    expect(loadingBar()).toBeNull();
    expect(link()).toBeTruthy();

    saveInAnotherTab();
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(link()).toBeTruthy();
  });

  it.each(['development-site', 'back-to-lab'])('opens the link %s with Enter without sending the player anywhere', async (text) => {
    await play();
    expect(fireEvent.keyDown(screen.getByRole('link', { name: texts[text] }), { key: 'Enter' })).toBe(true);
    expect(world.goTo).not.toHaveBeenCalled();
  });

  it('builds the city on the canvas, once', async () => {
    render(<App game={game} />);
    expect(createWorld).toHaveBeenCalledOnce();
    expect(createWorld).toHaveBeenCalledWith(screen.getByRole('img'), game, expect.objectContaining({ trees: 95 }), expect.any(Function), true);
    await finish();
    expect(createWorld).toHaveBeenCalledOnce();
  });

  it('keeps the loading screen until the first complete drawing, and shows it again while the city is rebuilt', async () => {
    render(<App game={game} />);
    expect(loadingBar()!.getAttribute('aria-valuenow')).toBe('0');
    report(7, 8);
    expect(loadingBar()!.getAttribute('aria-valuenow')).toBe('88');
    expect(screen.queryByRole('button', { name: 'A piedi' })).toBeNull();

    await finish();
    expect(loadingBar()).toBeNull();
    expect(screen.getByRole('button', { name: 'A piedi' })).toBeTruthy();

    report(0, 1);
    expect(loadingBar()).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'A piedi' })).toBeNull();
    report(8, 8);
    expect(loadingBar()).toBeNull();
  });

  it('gives the city the time of each frame and the new size of the canvas, until it goes away', async () => {
    const { unmount } = await play();
    vi.advanceTimersByTime(FRAME * 3);
    expect(world.frame).toHaveBeenCalledWith(FRAME);

    world.frame.mockClear();
    changeSize();
    expect(world.resize).toHaveBeenCalledOnce();
    expect(world.frame).toHaveBeenCalledWith(0);

    unmount();
    world.frame.mockClear();
    vi.advanceTimersByTime(FRAME * 3);
    expect(world.frame).not.toHaveBeenCalled();
    expect(world.dispose).toHaveBeenCalledOnce();
    expect(stopWatchingSize).toHaveBeenCalledOnce();
  });

  it('disposes of a city that is ready only after the page has gone', async () => {
    const { unmount } = render(<App game={game} />);
    unmount();
    await finish();
    expect(world.dispose).toHaveBeenCalledOnce();
  });

  it('steers with the arrows, goes to the nearest door with A and stops the trip with B', async () => {
    await play();

    pressKey('ArrowRight');
    expect(world.steer).toHaveBeenLastCalledWith({ x: 1, z: 0 });
    pressKey('Enter');
    expect(world.goTo).toHaveBeenLastCalledWith({ area: 'town', ...catalog.places['video-shop'].door });
    pressKey('Escape');
    expect(world.goTo).toHaveBeenLastCalledWith(WHERE);
  });

  it('starts with an arrow already held while loading', async () => {
    render(<App game={game} />);
    pressKey('ArrowRight');
    await finish();
    expect(world.steer).toHaveBeenLastCalledWith({ x: 1, z: 0 });
  });

  it('gets off the scooter with the button, but not right after the loading screen', async () => {
    render(<App game={game} />);
    await finish();
    fireEvent.click(screen.getByRole('button', { name: 'A piedi' }));
    expect(game.state.riding).toBe(true);

    vi.advanceTimersByTime(SETTLED);
    fireEvent.click(screen.getByRole('button', { name: 'A piedi' }));
    expect(game.state.riding).toBe(false);
    expect(screen.getByRole('button', { name: 'Monopattino' })).toBeTruthy();
  });

  it('has the joystick only on a touch screen, where a tap on the road does not move the player', async () => {
    const { unmount } = await play();
    expect(screen.queryByRole('group', { name: texts.joystick })).toBeNull();
    unmount();

    vi.mocked(hasTouch).mockReturnValue(true);
    render(<App game={game} />);
    expect(vi.mocked(createWorld).mock.lastCall![4]).toBe(false);
    await finish();
    const joystick = screen.getByRole('group', { name: texts.joystick });
    Object.assign(joystick, { setPointerCapture() {}, getBoundingClientRect: () => new DOMRect(0, 0, 112, 112) });
    fireEvent.pointerDown(joystick, { pointerId: 1, clientX: 56, clientY: 100 });
    expect(world.steer).toHaveBeenLastCalledWith({ x: 0, z: 1 });

    report(0, 1);
    expect(screen.queryByRole('group', { name: texts.joystick })).toBeNull();
    expect(world.steer).toHaveBeenLastCalledWith(null);
  });

  it('changes to the phone and back while playing, without building the city again', async () => {
    vi.mocked(hasRoomForFrames).mockReturnValue(true);
    await play();
    const canvas = screen.getByRole('img');
    const joystick = () => screen.queryByRole('group', { name: texts.joystick });
    const frame = () => screen.getByRole('main').className;
    expect(frame()).toBe('device');
    expect(joystick()).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Telefono' }));
    expect(frame()).toBe('device phone');
    expect(joystick()).toBeTruthy();
    expect(localStorage.getItem('top-pop:frame')).toBe('phone');
    pressKey('ArrowRight');
    expect(world.steer).toHaveBeenLastCalledWith({ x: 1, z: 0 });

    fireEvent.click(screen.getByRole('button', { name: 'Console' }));
    expect(frame()).toBe('device');
    expect(joystick()).toBeNull();
    expect(screen.getByRole('img')).toBe(canvas);
    expect(createWorld).not.toHaveBeenCalled();
    expect(world.dispose).not.toHaveBeenCalled();
  });

  it('uses the chosen frame only while the page has room for it', async () => {
    localStorage.setItem('top-pop:frame', 'phone');
    await play();
    expect(screen.getByRole('main').className).toBe('device');
    expect(screen.queryByRole('group', { name: 'Cornice' })).toBeNull();

    changeRoom(true);
    expect(screen.getByRole('main').className).toBe('device phone');
    expect(screen.getByRole('button', { name: 'Telefono', pressed: true })).toBeTruthy();
    changeRoom(false);
    expect(screen.getByRole('main').className).toBe('device');
  });

  it('blocks the game while another tab has newer progress, and continues from it', async () => {
    await play();
    pressKey('ArrowRight');
    saveInAnotherTab();

    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'A piedi' })).toBeNull();
    expect(world.steer).toHaveBeenLastCalledWith(null);
    vi.clearAllMocks();
    pressKey('ArrowUp');
    pressKey('Escape');
    vi.advanceTimersByTime(FRAME * 3);
    expect(world.steer).not.toHaveBeenCalled();
    expect(world.goTo).not.toHaveBeenCalled();
    expect(world.frame).not.toHaveBeenCalled();

    pressKey('Enter');
    expect(game.saveStatus).toBe('stale');
    vi.advanceTimersByTime(SETTLED);
    act(() => {
      pressKey('Enter');
    });
    expect(game.saveStatus).toBe('saved');
    expect(game.state.items).toEqual(['lamp']);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(reloadPage).not.toHaveBeenCalled();
    vi.advanceTimersByTime(FRAME * 3);
    expect(world.frame).toHaveBeenCalledWith(FRAME);
  });

  it('loads the page again when the progress belongs to a newer version of the game', async () => {
    await play();
    saveInAnotherTab();
    vi.spyOn(game, 'continueHere').mockImplementation(() => {});
    vi.advanceTimersByTime(SETTLED);
    fireEvent.click(screen.getByRole('button', { name: 'Continua qui' }));
    expect(reloadPage).toHaveBeenCalledOnce();
  });

  it('explains that the city cannot be drawn, without a loading bar', async () => {
    render(<App game={game} />);
    await fail();

    expect(screen.getByRole('alert').textContent).toBe(texts['missing-webgl']);
    expect(screen.getByRole('link', { name: texts['development-site'] })).toBeTruthy();
    expect(screen.getByRole('link', { name: texts['back-to-lab'] })).toBeTruthy();
    expect(loadingBar()).toBeNull();
    expect(screen.queryByRole('button', { name: 'A piedi' })).toBeNull();
    pressKey('Enter');
    expect(world.goTo).not.toHaveBeenCalled();
  });

  it('offers to reload when the city cannot be rebuilt', async () => {
    await play();
    report(0, 1);
    act(() => sendWorldEvent({ type: 'failed' }));

    expect(screen.getByRole('alertdialog', { name: texts['broken-notice'] })).toBeTruthy();
    expect(screen.queryByText(texts['missing-webgl'])).toBeNull();
    expect(loadingBar()).toBeNull();
    expect(world.dispose).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(FRAME * 3);
    expect(world.frame).not.toHaveBeenCalled();
  });

  it('offers to reload after an error in a frame, with the button or with A, but not by a tap meant for the game', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    await play();
    pressKey('ArrowRight');
    world.frame.mockImplementationOnce(() => {
      throw new Error('broken frame');
    });
    act(() => {
      vi.advanceTimersByTime(FRAME * 2);
    });

    const button = screen.getByRole('button', { name: 'Ricarica' });
    expect(screen.getByRole('alertdialog', { name: texts['broken-notice'] })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'A piedi' })).toBeNull();
    expect(report).toHaveBeenCalledOnce();
    expect(world.steer).toHaveBeenLastCalledWith(null);
    world.frame.mockClear();
    vi.advanceTimersByTime(FRAME * 3);
    expect(world.frame).not.toHaveBeenCalled();

    fireEvent.click(button);
    expect(reloadPage).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SETTLED);
    fireEvent.click(button);
    expect(reloadPage).toHaveBeenCalledOnce();
    pressKey('Enter');
    expect(reloadPage).toHaveBeenCalledTimes(2);
    report.mockRestore();
  });
});
