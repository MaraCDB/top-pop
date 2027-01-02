import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Catalog, Spot, Step } from '../core/sheets';
import { listVisitables, visitPlace } from '../core/spots';
import { newGame } from '../core/state';
import { romeDayKey } from '../core/tickets';
import { previewStorage } from '../preview/session';
import { DEFAULT_LOOK } from '../scene/avatar';
import { createWorld, type World, type WorldEvent } from '../scene/world';
import v1 from '../save/fixtures/v1.json';
import { SAVE_KEY } from '../save/storage';
import { FakeStorage } from '../test/fake-storage';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { UNROLL_MS } from '../ui/TitleScreen';
import { App } from './App';
import { loadCatalog } from './catalog';
import { canGoFullScreen, goFullScreen, hasRoomForFrames, hasTouch, onRoomForFramesChange, reloadPage } from './device';
import { createGame, type Game } from './game';
import { GUESTS } from './guests';
import { createInstaller, type Installer } from './install';

vi.mock('../scene/world', () => ({ createWorld: vi.fn() }));
vi.mock('./guests', () => ({ GUESTS: { 'flower-shop': vi.fn() } }));
vi.mock('./device', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./device')>()),
  canGoFullScreen: vi.fn(),
  goFullScreen: vi.fn(),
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
const NOWHERE: Spot = { area: 'town', x: -22, z: 0.6 };
const SCHOOL = { kind: 'place', id: 'school' } as const;
const VIDEO_SHOP = { kind: 'place', id: 'video-shop' } as const;
const visitables = listVisitables(catalog, newGame());
const PLAYER = { name: 'Pia', look: DEFAULT_LOOK };
const PARK_ENTRY: Spot = { area: 'park', ...catalog.places.park.interior!.entry };
const frontOfId = (wanted: string) => visitables.find(({ id }) => id === wanted)!.front;

describe('App', () => {
  let storage: FakeStorage;
  let game: Game;
  let changeSize: () => void;
  let changeRoom: (hasRoom: boolean) => void;
  const worldListeners = new Set<(event: WorldEvent) => void>();
  const sendWorldEvent = (event: WorldEvent) => act(() => worldListeners.forEach((listener) => listener(event)));
  let report: (done: number, total: number) => void;
  let finish: () => Promise<void>;
  let fail: () => Promise<void>;
  const stopWatchingSize = vi.fn();
  const world = {
    status: { where: WHERE, view: 'city', quality: { pixelRatio: 2, shadows: 'static', trees: 95, outlines: 'all' }, isReady: true, isTravelling: false as boolean, calls: 1, triangles: 1 },
    visitables,
    goTo: vi.fn(),
    travelTo: vi.fn(),
    enter: vi.fn(),
    leave: vi.fn(),
    steer: vi.fn(),
    setView: vi.fn(),
    applyLook: vi.fn(),
    previewPlayer: vi.fn(),
    turnPreview: vi.fn(),
    holdCast: vi.fn(),
    unroll: vi.fn(),
    skipShow: vi.fn(),
    project: vi.fn<World['project']>(() => ({ left: 0, top: 0, visible: true })),
    frame: vi.fn(),
    resize: vi.fn(),
    dispose: vi.fn(),
    on: vi.fn((listener) => {
      worldListeners.add(listener);
      return () => worldListeners.delete(listener);
    }),
  } satisfies World;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    worldListeners.clear();
    world.status.where = WHERE;
    world.status.isTravelling = false;
    world.visitables = visitables;
    vi.mocked(canGoFullScreen).mockReturnValue(false);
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
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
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
    game.change((state) => ({ ...state, player: PLAYER }));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  async function play(frameStorage?: Storage | null) {
    const page = render(<App game={game} storage={frameStorage} />);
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
  const wait = () => act(() => void vi.advanceTimersByTime(SETTLED));
  const visitButton = (name = 'Guarda: Videoteca') => screen.queryByRole('button', { name });
  const panel = () => screen.queryByRole('dialog');
  const moveTo = (where: Spot) => {
    world.status.where = where;
    act(() => game.change((state) => ({ ...state, where })));
  };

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

  it('steers with the arrows, stops the trip with B and does nothing with A when nothing is near', async () => {
    world.status.where = NOWHERE;
    await play();

    pressKey('ArrowRight');
    expect(world.steer).toHaveBeenLastCalledWith({ x: 1, z: 0 });
    pressKey('Enter');
    expect(world.goTo).not.toHaveBeenCalled();
    expect(panel()).toBeNull();
    pressKey('Escape');
    expect(world.goTo).toHaveBeenLastCalledWith(NOWHERE);
  });

  it('shows the button of what is near, and takes it away when the player leaves', async () => {
    await play();
    expect(visitButton()).toBeTruthy();
    moveTo(NOWHERE);
    expect(visitButton()).toBeNull();
    moveTo(frontOfId('house-1'));
    expect(visitButton('Guarda: Casetta')).toBeTruthy();
    moveTo(frontOfId('wood'));
    expect(visitButton('Guarda il rotolo')).toBeTruthy();
  });

  it.each([
    ['the button', () => fireEvent.click(visitButton()!)],
    ['Enter', () => pressKey('Enter')],
    ['A', () => fireEvent.pointerDown(document.querySelector('[data-key=Enter]')!, { button: 0 })],
  ])('opens the panel with %s', async (_, open) => {
    await play();
    open();
    await act(async () => {});
    expect(screen.getByRole('dialog', { name: 'Videoteca' }).textContent).toContain(catalog.places['video-shop'].lockedLine);
    expect(visitButton()).toBeNull();
  });

  it.each([
    ['the button', () => fireEvent.click(screen.getByRole('button', { name: 'Va bene' }))],
    ['Enter', () => pressKey('Enter')],
    ['A', () => fireEvent.pointerDown(document.querySelector('[data-key=Enter]')!, { button: 0 })],
    ['Escape', () => pressKey('Escape')],
    ['B', () => fireEvent.pointerDown(document.querySelector('[data-key=Escape]')!, { button: 0 })],
  ])('closes the panel with %s, but not right after opening it, and offers the same button again', async (_, close) => {
    await play();
    fireEvent.click(visitButton()!);
    close();
    await act(async () => {});
    expect(panel()).toBeTruthy();

    wait();
    close();
    await act(async () => {});
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(visitButton());
    fireEvent.click(visitButton()!);
    expect(panel()).toBeNull();
    wait();
    fireEvent.click(visitButton()!);
    expect(panel()).toBeTruthy();
  });

  it('keeps from the city the second tap of a double tap that closes the panel', async () => {
    await play();
    const tapOnCity = vi.fn();
    const canvas = screen.getByRole('img');
    canvas.addEventListener('pointerdown', tapOnCity);
    fireEvent.click(visitButton()!);
    wait();
    fireEvent.click(screen.getByRole('button', { name: 'Va bene' }));
    fireEvent.pointerDown(canvas);
    expect(tapOnCity).not.toHaveBeenCalled();

    wait();
    fireEvent.pointerDown(canvas);
    expect(tapOnCity).toHaveBeenCalledOnce();
  });

  it('keeps the player still while the panel is open, also with an arrow held from before, while the city goes on', async () => {
    await play();
    pressKey('ArrowRight');
    fireEvent.click(visitButton()!);
    expect(world.steer).toHaveBeenLastCalledWith(null);
    expect(world.goTo).toHaveBeenLastCalledWith(WHERE);
    vi.clearAllMocks();

    pressKey('ArrowUp');
    fireEvent.keyUp(window, { key: 'ArrowUp' });
    fireEvent.keyDown(window, { key: 'ArrowRight', repeat: true });
    wait();
    expect(world.steer).not.toHaveBeenCalled();
    expect(world.frame).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: 'A piedi' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Va bene' }));
    expect(world.steer.mock.calls.filter(([direction]) => direction !== null)).toEqual([]);
    pressKey('ArrowRight');
    expect(world.steer).toHaveBeenLastCalledWith({ x: 1, z: 0 });
  });

  it('puts the joystick away while the panel is open, and lets it go', async () => {
    vi.mocked(hasTouch).mockReturnValue(true);
    await play();
    const joystick = screen.getByRole('group', { name: texts.joystick });
    Object.assign(joystick, { setPointerCapture() {}, getBoundingClientRect: () => new DOMRect(0, 0, 112, 112) });
    fireEvent.pointerDown(joystick, { pointerId: 1, clientX: 56, clientY: 100 });
    fireEvent.touchEnd(visitButton()!, { touches: [{ identifier: 1, target: joystick }] });

    expect(panel()).toBeTruthy();
    expect(screen.queryByRole('group', { name: texts.joystick })).toBeNull();
    expect(world.steer).toHaveBeenLastCalledWith(null);
    wait();
    fireEvent.click(screen.getByRole('button', { name: 'Va bene' }));
    expect(screen.getByRole('group', { name: texts.joystick })).toBeTruthy();
    expect(world.steer).toHaveBeenLastCalledWith(null);
  });

  it('opens on arrival the panel of the building that was tapped from far away', async () => {
    await play();
    sendWorldEvent({ type: 'tapped', target: SCHOOL });
    expect(panel()).toBeNull();
    expect(world.goTo).not.toHaveBeenCalled();

    moveTo(frontOfId('school'));
    sendWorldEvent({ type: 'arrived', target: SCHOOL });
    expect(screen.getByRole('dialog', { name: 'Scuola' })).toBeTruthy();
  });

  it('opens at once the panel of a near building that was tapped, and ends the trip', async () => {
    await play();
    sendWorldEvent({ type: 'tapped', target: VIDEO_SHOP });
    expect(screen.getByRole('dialog', { name: 'Videoteca' })).toBeTruthy();
    expect(world.goTo).toHaveBeenLastCalledWith(WHERE);

    wait();
    fireEvent.click(screen.getByRole('button', { name: 'Va bene' }));
    world.goTo.mockClear();
    sendWorldEvent({ type: 'tapped', target: VIDEO_SHOP });
    expect(panel()).toBeNull();
    expect(world.goTo).toHaveBeenLastCalledWith(WHERE);
  });

  it('opens nothing on an arrival that no tap asked for, or after B or another tap', async () => {
    await play();
    sendWorldEvent({ type: 'arrived', target: SCHOOL });
    expect(panel()).toBeNull();

    sendWorldEvent({ type: 'tapped', target: SCHOOL });
    pressKey('Escape');
    sendWorldEvent({ type: 'arrived', target: SCHOOL });
    expect(panel()).toBeNull();

    sendWorldEvent({ type: 'tapped', target: SCHOOL });
    sendWorldEvent({ type: 'tapped', target: { kind: 'place', id: 'pizzeria' } });
    sendWorldEvent({ type: 'arrived', target: SCHOOL });
    expect(panel()).toBeNull();
  });

  it('closes the panel when another tab has newer progress', async () => {
    await play();
    fireEvent.click(visitButton()!);
    saveInAnotherTab();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Continua qui' }));

    wait();
    fireEvent.click(screen.getByRole('button', { name: 'Continua qui' }));
    expect(panel()).toBeNull();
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

  it('passes to the night and back with the clock, which goes away while a panel is open or the city is built', async () => {
    const clock = () => screen.queryByRole('button', { name: /^È (giorno|notte)/ });
    render(<App game={game} />);
    expect(clock()).toBeNull();
    await finish();
    wait();

    fireEvent.click(clock()!);
    expect(game.state.time).toBe('night');
    expect(clock()!.getAttribute('aria-label')).toBe('È notte. Passa al giorno');
    wait();
    fireEvent.click(clock()!);
    expect(game.state.time).toBe('day');

    wait();
    fireEvent.click(visitButton()!);
    expect(clock()).toBeNull();
  });

  it('takes a fast double tap on the clock as one', async () => {
    const clock = () => screen.getByRole('button', { name: /^È (giorno|notte)/ });
    await play();
    wait();
    fireEvent.click(clock());
    fireEvent.click(clock());
    expect(game.state.time).toBe('night');
    wait();
    fireEvent.click(clock());
    expect(game.state.time).toBe('day');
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

  it('keeps the frame chosen in the preview away from the real one', async () => {
    vi.mocked(hasRoomForFrames).mockReturnValue(true);
    localStorage.setItem('top-pop:frame', 'phone');
    await play(previewStorage(localStorage));
    expect(screen.getByRole('main').className).toBe('device');

    fireEvent.click(screen.getByRole('button', { name: 'Telefono' }));
    fireEvent.click(screen.getByRole('button', { name: 'Console' }));
    expect(localStorage.getItem('top-pop:preview:top-pop:frame')).toBe('console');
    expect(localStorage.getItem('top-pop:frame')).toBe('phone');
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

  it('blocks the game while another tab has newer progress, then takes it and loads the page again', async () => {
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
    expect(reloadPage).toHaveBeenCalledOnce();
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
    sendWorldEvent({ type: 'failed' });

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

  describe('the park', () => {
    const waysToOpen: [string, () => unknown][] = [
      ['the button', () => fireEvent.click(visitButton('Entra: Parco')!)],
      ['Enter', () => pressKey('Enter')],
      ['A', () => fireEvent.pointerDown(document.querySelector('[data-key=Enter]')!, { button: 0 })],
    ];
    const leaveButton = () => screen.queryByRole('button', { name: 'Torna in città' });

    it.each(waysToOpen)('is entered with %s, without a panel', async (_, enter) => {
      await play();
      moveTo(visitPlace(catalog.places.park).front);
      enter();
      await act(async () => {});

      expect(world.enter).toHaveBeenCalledOnce();
      expect(world.enter).toHaveBeenCalledWith('park');
      expect(panel()).toBeNull();
    });

    it('is entered on arrival when it was tapped from far away', async () => {
      await play();
      sendWorldEvent({ type: 'tapped', target: { kind: 'place', id: 'park' } });
      expect(world.enter).not.toHaveBeenCalled();
      moveTo(visitPlace(catalog.places.park).front);
      sendWorldEvent({ type: 'arrived', target: { kind: 'place', id: 'park' } });

      expect(world.enter).toHaveBeenCalledWith('park');
    });

    it.each<[string, () => unknown]>([
      ['the button', () => fireEvent.click(leaveButton()!)],
      ['Esc', () => pressKey('Escape')],
      ['B', () => fireEvent.pointerDown(document.querySelector('[data-key=Escape]')!, { button: 0 })],
    ])('is left with %s', async (_, leave) => {
      await play();
      expect(leaveButton()).toBeNull();
      moveTo(PARK_ENTRY);
      wait();
      leave();

      expect(world.leave).toHaveBeenCalledOnce();
      expect(world.goTo).not.toHaveBeenCalled();
    });

    it('gives its name to the picture while the player is inside', async () => {
      await play();
      moveTo(PARK_ENTRY);
      expect(screen.getByRole('img', { name: 'Parco' })).toBeTruthy();
      moveTo(WHERE);
      expect(screen.queryByRole('img', { name: 'Parco' })).toBeNull();
    });

    it('has a resident to talk to, whose panel closes with Esc without leaving', async () => {
      await play();
      moveTo(frontOfId('nilo'));
      wait();
      fireEvent.click(visitButton('Parla con Nilo')!);
      expect(screen.getByRole('dialog', { name: 'Nilo' })).toBeTruthy();
      wait();
      pressKey('Escape');

      expect(panel()).toBeNull();
      expect(world.leave).not.toHaveBeenCalled();
    });
  });

  describe('a roll', () => {
    const wood = { ...catalog.pieces.wood, opens: { cityLevel: 0 } };
    const readyCatalog: Catalog = { ...catalog, pieces: { ...catalog.pieces, wood } };
    const isUnrolled = () => game.state.unrolled.includes('wood');
    const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

    async function openRoll(source: Catalog) {
      game = createGame(source, storage, () => new Date());
      await play();
      moveTo(frontOfId('wood'));
      click(texts['look-at-roll']);
      await act(async () => {});
      wait();
    }

    it('says why it is closed, and offers nothing else', async () => {
      await openRoll(catalog);
      expect(panel()!.textContent).toContain(catalog.pieces.wood.lockedLine);
      expect(screen.queryByRole('button', { name: texts.unroll })).toBeNull();
    });

    it('of the piece still to be made only says so, and changes nothing', async () => {
      game = createGame(catalog, storage, () => new Date());
      game.change((state) => ({ ...state, unrolled: ['wood', 'beach'] }));
      await play();
      world.visitables = listVisitables(catalog, game.state);
      const nextRoll = world.visitables.find(({ kind }) => kind === 'next-roll')!;
      moveTo(nextRoll.front);
      const { unrolled, stories } = game.state;
      click(texts['look-at-roll']);
      await act(async () => {});
      wait();
      expect(panel()!.textContent).toContain(texts['rolled-zone']);
      expect(panel()!.textContent).toContain('Il prossimo pezzo è ancora in lavorazione.');
      expect(screen.queryByRole('button', { name: texts.unroll })).toBeNull();
      expect(world.unroll).not.toHaveBeenCalled();
      expect(game.state).toMatchObject({ unrolled, stories });
    });

    it('that is ready is saved open before the show, and nothing covers the show', async () => {
      await openRoll(readyCatalog);
      expect(panel()!.textContent).toContain(wood.readyLine);
      let wasSaved = false;
      world.unroll.mockImplementationOnce(() => void (wasSaved = createGame(readyCatalog, storage, () => new Date()).state.unrolled.includes('wood')));
      click(texts.unroll);
      expect(world.unroll).toHaveBeenCalledExactlyOnceWith('wood');
      expect(wasSaved).toBe(true);

      sendWorldEvent({ type: 'unrolling', piece: 'wood' });
      expect(panel()).toBeNull();
      expect(screen.queryByRole('button', { name: texts.missions })).toBeNull();
      sendWorldEvent({ type: 'unrolled', piece: 'wood' });
      expect(screen.getByText(texts['new-piece']).closest('p')!.textContent).toBe('Un pezzo di città nuovo, da adesso per sempre');
      act(() => void vi.advanceTimersByTime(6000));
      expect(screen.queryByText(texts['new-piece'])).toBeNull();
    });

    it('lets Enter ask for the end of the show, and gives the arrows back after it', async () => {
      await openRoll(readyCatalog);
      click(texts.unroll);
      sendWorldEvent({ type: 'unrolling', piece: 'wood' });
      pressKey('Enter');
      expect(world.skipShow).toHaveBeenCalledOnce();

      world.steer.mockClear();
      pressKey('ArrowRight');
      expect(world.steer).not.toHaveBeenCalled();
      sendWorldEvent({ type: 'unrolled', piece: 'wood' });
      expect(world.steer).toHaveBeenLastCalledWith({ x: 1, z: 0 });
      wait();
      pressKey('Enter');
      expect(world.skipShow).toHaveBeenCalledOnce();
    });

    it('has its show also when the device cannot save', async () => {
      await openRoll(readyCatalog);
      storage.isFull = true;
      click(texts.unroll);
      expect(game.saveStatus).toBe('failed');
      expect(isUnrolled()).toBe(true);
      expect(world.unroll).toHaveBeenCalledExactlyOnceWith('wood');
    });

    it('asks by itself when the player arrives from its sign', async () => {
      game = createGame(readyCatalog, storage, () => new Date());
      await play();
      wait();
      fireEvent.click(screen.getByLabelText(texts['go-to-roll']));
      const spot = world.travelTo.mock.lastCall![0];
      expect(spot).toEqual(frontOfId('wood'));
      sendWorldEvent({ type: 'travelled', spot });
      await act(async () => {});
      expect(screen.getByRole('button', { name: texts.unroll })).toBeTruthy();
    });

    it('stays closed when the player prefers later', async () => {
      await openRoll(readyCatalog);
      click(texts.later);
      expect(panel()).toBeNull();
      expect(isUnrolled()).toBe(false);
      expect(world.unroll).not.toHaveBeenCalled();
    });

    it('has no show when another tab has newer progress', async () => {
      await openRoll(readyCatalog);
      createGame(readyCatalog, storage, () => new Date()).change((state) => ({ ...state, items: ['lamp'] }));
      click(texts.unroll);
      expect(game.saveStatus).toBe('stale');
      expect(world.unroll).not.toHaveBeenCalled();
      expect(screen.getByRole('alertdialog')).toBeTruthy();
    });
  });

  describe('the pier', () => {
    const fishingButton = () => document.querySelector<HTMLButtonElement>('.fishing-button')!;
    const pressFocused = () => {
      const { activeElement } = document;
      if (activeElement instanceof HTMLButtonElement) fireEvent.click(activeElement);
      else pressKey('Enter');
    };

    async function goToPier(kind: 'fishing' | 'catches') {
      game = createGame(catalog, storage, () => new Date());
      game.change((state) => ({ ...state, unrolled: ['wood', 'beach'] }));
      await play();
      world.visitables = listVisitables(catalog, game.state);
      sendWorldEvent({ type: 'changed' });
      moveTo(world.visitables.find((visitable) => visitable.kind === kind)!.front);
    }

    function waitForBite() {
      for (let frames = 0; frames < 400 && !screen.queryByText(texts.pull, { selector: 'strong' }); frames += 1) act(() => void vi.advanceTimersByTime(FRAME));
    }

    function expectToWalk() {
      world.steer.mockClear();
      pressKey('ArrowRight');
      expect(world.steer).toHaveBeenLastCalledWith({ x: 1, z: 0 });
    }

    it.each<[string, () => unknown, () => unknown, () => unknown]>([
      ['the keyboard', () => pressKey('Enter'), pressFocused, () => pressKey('Escape')],
      ['taps', () => fireEvent.click(visitButton('Pesca')!), () => fireEvent.click(fishingButton()), () => fireEvent.click(screen.getByRole('button', { name: texts['stop-fishing'] }))],
    ])('gives a catch and the city back with %s', async (_, open, press, leave) => {
      await goToPier('fishing');
      open();
      await act(async () => {});
      expect(screen.getByRole('dialog', { name: 'Pesca' })).toBeTruthy();
      expect(document.activeElement).toBe(fishingButton());
      expect(world.steer).toHaveBeenLastCalledWith(null);
      wait();

      world.frame.mockClear();
      press();
      waitForBite();
      expect(world.frame).toHaveBeenCalled();
      press();
      expect(createGame(catalog, storage, () => new Date()).state.album.catches).toHaveLength(1);

      wait();
      leave();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(visitButton('Pesca'));
      expectToWalk();
    });

    it('opens the fishing on arrival when the rod was tapped from far away', async () => {
      await goToPier('catches');
      const rod = world.visitables.find(({ kind }) => kind === 'fishing')!;
      const target = { kind: 'fishing', id: rod.id } as const;
      sendWorldEvent({ type: 'tapped', target });
      expect(panel()).toBeNull();
      moveTo(rod.front);
      sendWorldEvent({ type: 'arrived', target });
      expect(screen.getByRole('dialog', { name: 'Pesca' })).toBeTruthy();
    });

    it('shows on the board what has been caught, and gives the city back', async () => {
      const [first, second] = Object.values(catalog.catches);
      await goToPier('catches');
      act(() => game.change((state) => ({ ...state, album: { ...state.album, catches: [first.id] } })));
      fireEvent.click(visitButton('Guarda: Bacheca delle catture')!);
      await act(async () => {});
      const board = screen.getByRole('dialog', { name: 'Bacheca delle catture' });
      expect(board.textContent).toContain(first.name);
      expect(board.textContent).not.toContain(second.name);

      wait();
      fireEvent.click(screen.getByRole('button', { name: 'Chiudi' }));
      expect(panel()).toBeNull();
      expectToWalk();
    });

    it('puts the panel away when another tab has newer progress', async () => {
      await goToPier('fishing');
      fireEvent.click(visitButton('Pesca')!);
      await act(async () => {});
      saveInAnotherTab();
      expect(panel()).toBeNull();
      expect(screen.getByRole('alertdialog')).toBeTruthy();
    });
  });

  it.each(['moon', 'constructor', 'bakery'])('opens as in the city with a save in "%s", where nobody can be', async (area) => {
    game.change((state) => ({ ...state, where: { area, x: 0, z: 8 } }));
    await play();

    expect(screen.getByRole('img', { name: texts['city-view'] })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Torna in città' })).toBeNull();
  });

  it('opens no panel for something that has nothing to say', async () => {
    const silent = { ...catalog, places: { ...catalog.places, bakery: { ...catalog.places.bakery, lines: [] } } };
    game = createGame(silent, storage, () => new Date());
    await play();
    moveTo(frontOfId('bakery'));
    fireEvent.click(visitButton('Guarda: Forno')!);
    await act(async () => {});

    expect(panel()).toBeNull();
  });

  it('puts the button of what is near away while the curtain is closed', async () => {
    await play();
    sendWorldEvent({ type: 'curtain', isClosed: true });
    expect(visitButton()).toBeNull();
    pressKey('Enter');
    expect(panel()).toBeNull();
    expect(document.querySelector('.curtain.closed')).toBeTruthy();

    sendWorldEvent({ type: 'curtain', isClosed: false });
    expect(visitButton()).toBeTruthy();
    expect(document.querySelector('.curtain.closed')).toBeNull();
  });

  it('follows what the city offers when it changes, and opens nothing yet for an object', async () => {
    await play();
    world.visitables = [{ kind: 'object', id: 'spoon', front: WHERE, isNeeded: true }];
    sendWorldEvent({ type: 'changed' });
    expect(visitButton()).toBeNull();

    fireEvent.click(visitButton('Raccogli')!);
    await act(async () => {});
    expect(panel()).toBeNull();
  });

  describe('the stories', () => {
    const NILO_GUIDE: Spot = { area: 'park', x: 1, z: 8 };
    const PUZZLE_GUIDE: Spot = { area: 'town', x: 3, z: 12 };
    const steps: Step[] = [
      { id: 'talk-nilo', kind: 'talk', resident: 'nilo', guide: NILO_GUIDE, goal: 'Parla con Nilo.', hints: ['È al parco.', 'È vicino al chiosco.'], lines: ['Ciao!', 'Mi aiuti?'] },
      {
        id: 'sort',
        kind: 'order',
        goal: 'Metti in ordine.',
        hints: ['Pensaci.', 'Prima il latte.'],
        guide: PUZZLE_GUIDE,
        prompt: 'Che cosa viene prima?',
        pieces: [
          { id: 'milk', text: 'Latte' },
          { id: 'park', text: 'Parco' },
        ],
      },
      findStep('spoon', WHERE),
      {
        id: 'name',
        kind: 'choose',
        goal: 'Scegli il nome.',
        hints: ['Parla con Nilo.', 'È al parco.'],
        guide: NILO_GUIDE,
        resident: 'nilo',
        question: 'Come lo chiamiamo?',
        options: [
          { id: 'saturday', text: 'Sabato', reply: 'Che bel nome!' },
          { id: 'sunday', text: 'Domenica', reply: 'Mi piace!' },
        ],
      },
    ];
    const storyOf = (leader: string, ownSteps: Step[]): Catalog['stories'][string] => ({
      id: leader,
      kind: 'resident',
      leader,
      signObject: 'flower',
      chapters: [{ id: `${leader}-1`, title: 'Il gelato', condition: {}, steps: ownSteps, changes: [], rewards: leader === 'nilo' ? ['lamp'] : [] }],
    });
    const lamp: Catalog['items'][string] = {
      id: 'lamp',
      name: 'Lampada gelato',
      shape: 'street-lamp',
      footprint: { width: 1, depth: 1 },
      surface: 'floor',
      earnedBy: { chapter: 'nilo-1' },
    };
    const withStories: Catalog = { ...catalog, items: { lamp }, stories: { nilo: storyOf('nilo', steps), baker: storyOf('baker', [talkStep('baker')]) } };
    const stepNow = () => game.state.stories.nilo?.step;
    const click = (name: string | RegExp) => {
      wait();
      fireEvent.click(screen.getByRole('button', { name }));
    };
    const refresh = () => {
      world.visitables = listVisitables(game.catalog, game.state);
      sendWorldEvent({ type: 'changed' });
    };

    beforeEach(() => {
      game = createGame(withStories, storage, () => new Date());
    });

    async function startNilo() {
      await play();
      moveTo(frontOfId('nilo'));
      click('Parla con Nilo');
      await act(async () => {});
    }

    it('answers the puzzle that is open, also when the followed story has one with the same pieces', async () => {
      const twin: Step = { ...steps[1], id: 'sort-bread', guide: WHERE };
      const stories = { ...withStories.stories, baker: storyOf('baker', [twin, talkStep('baker')]) };
      const progressAt = (step: string) => ({ done: [], step, hint: 1 as const, choices: {} });
      const stepsNow = () => [stepNow(), game.state.stories.baker.step];
      game = createGame({ ...withStories, stories }, storage, () => new Date());
      game.change((state) => ({ ...state, followed: 'baker', stories: { nilo: progressAt('sort'), baker: progressAt('sort-bread') } }));
      await play();
      refresh();
      moveTo(PUZZLE_GUIDE);
      click('Riprova: Il gelato');

      click(/Parco/);
      click(/Latte/);
      await act(async () => {});
      expect(screen.getByText(texts['wrong-order'])).toBeTruthy();
      expect(stepsNow()).toEqual(['sort', 'sort-bread']);

      click(/Latte/);
      click(/Parco/);
      await act(async () => {});
      expect(panel()!.textContent).toContain(texts['right-order']);
      expect(stepsNow()).toEqual(['find-spoon', 'sort-bread']);
    });

    it('starts the chapter and opens the first talk with one tap, and moves on only after the last line', async () => {
      await startNilo();
      expect(screen.getByRole('dialog', { name: 'Nilo' }).textContent).toContain('Ciao!');
      expect(stepNow()).toBe('talk-nilo');

      click('Avanti');
      expect(stepNow()).toBe('talk-nilo');
      click('Va bene');
      await act(async () => {});
      expect(stepNow()).toBe('sort');
    });

    it('leaves the story where it is when the talk is closed before the end, and opens it again', async () => {
      await startNilo();
      wait();
      pressKey('Escape');
      expect(panel()).toBeNull();
      expect(stepNow()).toBe('talk-nilo');

      click('Parla con Nilo');
      expect(panel()!.textContent).toContain('Ciao!');
    });

    it('puts the joystick away while a talk is open, stops the player and gives no direction', async () => {
      vi.mocked(hasTouch).mockReturnValue(true);
      await play();
      moveTo(frontOfId('nilo'));
      wait();
      expect(screen.getByLabelText(texts.joystick)).toBeTruthy();
      pressKey('ArrowUp');
      expect(world.steer).toHaveBeenLastCalledWith({ x: 0, z: -1 });

      click('Parla con Nilo');
      await act(async () => {});
      expect(panel()).toBeTruthy();
      expect(screen.queryByLabelText(texts.joystick)).toBeNull();
      expect(world.steer).toHaveBeenLastCalledWith(null);
      world.steer.mockClear();
      pressKey('ArrowUp');
      expect(world.steer).not.toHaveBeenCalled();
    });

    it('is played from the first talk to the closing panel, and gives the focus back', async () => {
      await startNilo();
      click('Avanti');
      click('Va bene');
      await act(async () => {});

      expect(screen.getByRole('dialog', { name: 'Il gelato' }).textContent).toContain('Che cosa viene prima?');
      click('Chiudi');
      expect(panel()).toBeNull();
      refresh();
      moveTo(PUZZLE_GUIDE);
      const retry = visitButton('Riprova: Il gelato')!;
      retry.focus();
      click('Riprova: Il gelato');
      click(/Parco/);
      click(/Latte/);
      await act(async () => {});
      expect(screen.getByText(texts['wrong-order'])).toBeTruthy();
      expect(stepNow()).toBe('sort');
      click(/Latte/);
      click(/Parco/);
      await act(async () => {});
      expect(panel()!.textContent).toContain(texts['right-order']);
      click('Va bene');

      refresh();
      moveTo(WHERE);
      click('Raccogli');
      await act(async () => {});
      expect(panel()!.textContent).toContain('Eccolo!');
      expect(stepNow()).toBe('name');
      click('Va bene');

      refresh();
      moveTo(frontOfId('nilo'));
      wait();
      const talk = visitButton('Parla con Nilo')!;
      talk.focus();
      click('Parla con Nilo');
      expect(screen.getByRole('dialog', { name: 'Nilo', description: 'Come lo chiamiamo?' })).toBeTruthy();
      click('Sabato');
      await act(async () => {});
      expect(panel()!.textContent).toContain('Che bel nome!');
      click('Va bene');
      const closing = screen.getByRole('dialog', { name: 'Evviva!', description: /Hai finito.*Hai vinto.*è completa!/ });
      expect(world.holdCast).toHaveBeenLastCalledWith(true);
      expect(closing.textContent).toContain('Hai finito «Il gelato».');
      expect(closing.textContent).toContain('Hai vinto: Lampada gelato!');
      expect(closing.textContent).toContain('La storia di Nilo è completa!');
      click('Va bene');
      expect(panel()).toBeNull();
      expect(world.holdCast).toHaveBeenLastCalledWith(false);
      expect(document.activeElement).toBe(visitButton('Parla con Nilo'));
      expect(game.state.stories.nilo).toMatchObject({ done: ['nilo-1'], choices: { name: 'saturday' } });
    });

    it('invites to install the game only after the closing panel of the first chapter', async () => {
      vi.mocked(hasTouch).mockReturnValue(true);
      game = createGame({ ...withStories, stories: { nilo: storyOf('nilo', [talkStep('nilo')]) } }, storage, () => new Date());
      const installer = createInstaller();
      window.dispatchEvent(new Event('beforeinstallprompt'));
      render(<App game={game} installer={installer} />);
      await finish();
      moveTo(frontOfId('nilo'));
      click('Parla con Nilo');
      await act(async () => {});
      click('Va bene');
      await act(async () => {});
      expect(game.state.stories.nilo.done).toEqual(['nilo-1']);
      expect(screen.getByRole('dialog', { name: 'Evviva!' })).toBeTruthy();
      click('Va bene');
      expect(screen.getByRole('dialog', { name: texts['install-title'] })).toBeTruthy();
    });

    it('takes the player to Nilo from the note and brings back the day, and he talks on arrival', async () => {
      await startNilo();
      wait();
      pressKey('Escape');
      act(() => game.change((state) => ({ ...state, time: 'night' })));
      moveTo(WHERE);
      click(texts.missions);
      wait();
      fireEvent.click(screen.getAllByRole('button', { name: 'Portami lì' })[0]);

      expect(panel()).toBeNull();
      expect(game.state.time).toBe('day');
      const [spot] = world.travelTo.mock.lastCall!;
      expect(spot).toEqual(NILO_GUIDE);
      sendWorldEvent({ type: 'travelled', spot: { ...NILO_GUIDE } });
      expect(panel()).toBeNull();
      sendWorldEvent({ type: 'travelled', spot });
      expect(screen.getByRole('dialog', { name: 'Nilo' })).toBeTruthy();
    });

    it('gives Enter back to the game when the player leaves the note for a trip or walks away from a button', async () => {
      await startNilo();
      wait();
      pressKey('Escape');
      const noteButton = screen.getByRole('button', { name: texts.missions });
      const openWithKeyboard = () => {
        noteButton.focus();
        click(texts.missions);
        wait();
      };
      const hintLine = () => document.querySelector('.hint-line');
      expect(hintLine()).not.toBeNull();
      openWithKeyboard();
      expect(noteButton.hidden).toBe(true);
      expect(hintLine()).toBeNull();
      pressKey('Escape');
      expect(noteButton.hidden).toBe(false);
      expect(hintLine()).not.toBeNull();
      expect(document.activeElement).toBe(noteButton);
      pressKey('ArrowUp');
      expect(document.activeElement).toBe(document.body);
      fireEvent.keyUp(window, { key: 'ArrowUp' });

      openWithKeyboard();
      fireEvent.click(screen.getAllByRole('button', { name: 'Portami lì' })[0]);
      expect(document.activeElement).not.toBe(noteButton);
    });

    it('goes to a sign with a tap, follows its story and begins it on arrival', async () => {
      await play();
      wait();
      fireEvent.click(screen.getByLabelText('Vai da Duilio'));
      expect(game.state.followed).toBe('baker');
      const spot = world.travelTo.mock.lastCall![0];
      expect(spot).toEqual(game.catalog.stories.baker.chapters[0].steps[0].guide);

      sendWorldEvent({ type: 'travelled', spot });
      await act(async () => {});
      expect(screen.getByRole('dialog', { name: 'Duilio' }).textContent).toContain('Ciao.');
    });

    it('ignores a sign while the sentence of a shop is open', async () => {
      await play();
      sendWorldEvent({ type: 'tapped', target: VIDEO_SHOP });
      expect(screen.getByRole('dialog', { name: 'Videoteca' })).toBeTruthy();
      wait();
      fireEvent.click(screen.getByLabelText('Vai da Duilio'));
      expect(world.travelTo).not.toHaveBeenCalled();
      expect(game.state.followed).toBeNull();
    });

    it('forgets the building tapped before the note was opened', async () => {
      await play();
      sendWorldEvent({ type: 'tapped', target: SCHOOL });
      click(texts.missions);
      wait();
      pressKey('Escape');
      sendWorldEvent({ type: 'arrived', target: SCHOOL });
      expect(panel()).toBeNull();
    });

    it('offers to change the time when nobody is there now', async () => {
      act(() => game.change((state) => ({ ...state, time: 'night' })));
      await play();
      wait();
      fireEvent.click(screen.getByLabelText('Vai da Nilo, di giorno'));
      sendWorldEvent({ type: 'travelled', spot: world.travelTo.mock.lastCall![0] });
      expect(screen.getByRole('dialog', { name: 'È notte' })).toBeTruthy();
      click('Non ora');
      expect(panel()).toBeNull();
      expect(game.state.time).toBe('night');

      wait();
      fireEvent.click(screen.getByLabelText('Vai da Nilo, di giorno'));
      sendWorldEvent({ type: 'travelled', spot: world.travelTo.mock.lastCall![0] });
      click('Sì');
      await act(async () => {});
      expect(game.state.time).toBe('day');
      expect(screen.getByRole('dialog', { name: 'Nilo' }).textContent).toContain('Ciao!');
    });

    it('shows the second hint after a minute of play on the same step, not of an open panel', async () => {
      const hint = () => screen.getByText('Parla con Nilo.').closest('p')!.textContent;
      const playMinute = () => act(() => void vi.advanceTimersByTime(61_000));
      await startNilo();
      playMinute();
      pressKey('Escape');
      expect(hint()).toBe('Parla con Nilo. È al parco.');
      playMinute();
      expect(hint()).toBe('Parla con Nilo. È vicino al chiosco.');
    });

    it('closes the panels when another tab has newer progress', async () => {
      await startNilo();
      expect(panel()).toBeTruthy();
      saveInAnotherTab();
      expect(panel()).toBeNull();
      expect(screen.getByRole('alertdialog')).toBeTruthy();
    });
  });

  describe('the install invite', () => {
    const FINISHED = { nilo: { done: ['nilo-1'], step: null, hint: 1 as const, choices: {} } };
    let installer: Installer;
    const prompt = vi.fn(async () => {});
    const invite = () => screen.queryByRole('dialog', { name: 'Il gioco sul telefono', description: 'Vuoi mettere Top Pop Ville tra le app? Così lo ritrovi subito.' });
    const tap = (name: string) => {
      wait();
      fireEvent.click(screen.getByRole('button', { name }));
    };
    const moveCurtain = (isClosed: boolean) => sendWorldEvent({ type: 'curtain', isClosed });
    const readNote = () => {
      tap(texts.missions);
      tap('Chiudi');
    };

    function sendOffer() {
      const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
      act(() => void window.dispatchEvent(event));
    }

    async function load() {
      const page = render(<App game={game} storage={null} installer={installer} />);
      await finish();
      return page;
    }

    async function loadAgain(leave: () => void) {
      leave();
      game = createGame(catalog, storage, () => new Date());
      installer = createInstaller();
      sendOffer();
      return load();
    }

    beforeEach(() => {
      vi.mocked(hasTouch).mockReturnValue(true);
      installer = createInstaller();
      game.change((state) => ({ ...state, stories: FINISHED }));
    });

    it('opens at the end of the loading, stops the player and waits for an answer', async () => {
      sendOffer();
      const { unmount } = await load();
      expect(invite()).toBeTruthy();
      expect(world.goTo).toHaveBeenCalledWith(WHERE);
      expect(game.state.installInvited).toBe(false);

      await loadAgain(unmount);
      expect(invite()).toBeTruthy();
    });

    it('opens the request of the browser in the same tap, and never comes back', async () => {
      sendOffer();
      const { unmount } = await load();
      tap('Installa');
      expect(prompt).toHaveBeenCalledOnce();
      expect(panel()).toBeNull();
      expect(game.state.installInvited).toBe(true);
      await act(async () => {});
      expect(installer.isReady).toBe(false);

      sendOffer();
      readNote();
      expect(panel()).toBeNull();
      await loadAgain(unmount);
      expect(panel()).toBeNull();
    });

    it('opens the request of the browser at the end of the touch, when "Installa" is pressed with the drawn A button', async () => {
      Object.defineProperty(navigator, 'userActivation', { configurable: true, value: { isActive: false } });
      sendOffer();
      await load();
      wait();
      const drawnA = document.querySelector('[data-key=Enter]')!;
      fireEvent.pointerDown(drawnA, { button: 0 });
      expect(panel()).toBeNull();
      expect(prompt).not.toHaveBeenCalled();

      fireEvent.pointerUp(drawnA, { button: 0 });
      expect(prompt).toHaveBeenCalledOnce();
      expect(game.state.installInvited).toBe(true);
      await act(async () => {});
      Reflect.deleteProperty(navigator, 'userActivation');
    });

    it.each([
      ['Non ora', () => tap('Non ora')],
      ['X', () => tap('Chiudi')],
      ['Escape', () => pressKey('Escape')],
      ['B', () => fireEvent.pointerDown(document.querySelector('[data-key=Escape]')!, { button: 0 })],
    ])('takes %s as a no, once and for all, and keeps the offer for later', async (_, refuse) => {
      sendOffer();
      const { unmount } = await load();
      wait();
      refuse();
      expect(panel()).toBeNull();
      expect(game.state.installInvited).toBe(true);
      expect(prompt).not.toHaveBeenCalled();
      expect(installer.isReady).toBe(true);

      readNote();
      expect(panel()).toBeNull();
      await loadAgain(unmount);
      expect(panel()).toBeNull();
    });

    it('comes also to who finished a chapter before the invite existed', async () => {
      storage.setItem(SAVE_KEY, JSON.stringify({ ...v1, installInvited: false }));
      game = createGame(catalog, storage, () => new Date());
      expect(game.state.stories.nilo.done).toContain('nilo-1');
      sendOffer();
      await load();
      expect(invite()).toBeTruthy();
    });

    it.each([
      ['no chapter is finished', () => game.change((state) => ({ ...state, stories: { nilo: { ...FINISHED.nilo, done: [] } } }))],
      ['the player has a mouse', () => vi.mocked(hasTouch).mockReturnValue(false)],
      ['the browser offers nothing, as an iPhone', () => (installer = createInstaller())],
    ])('stays away when %s, and is not used up', async (_, prepare) => {
      sendOffer();
      prepare();
      await load();
      readNote();
      expect(panel()).toBeNull();
      expect(game.state.installInvited).toBe(false);
    });

    it('waits for the end of the next panel when the offer comes during the play', async () => {
      await load();
      sendOffer();
      expect(panel()).toBeNull();
      tap(texts.missions);
      expect(invite()).toBeNull();
      tap('Chiudi');
      expect(invite()).toBeTruthy();
    });

    it('comes also in full screen', async () => {
      vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }));
      Object.defineProperties(document, { fullscreenEnabled: { configurable: true, value: true }, fullscreenElement: { configurable: true, value: document.documentElement } });
      sendOffer();
      await load();
      for (const name of ['fullscreenEnabled', 'fullscreenElement']) Reflect.deleteProperty(document, name);
      expect(invite()).toBeTruthy();
    });

    it('waits for the curtain to open', async () => {
      await load();
      sendOffer();
      moveCurtain(true);
      expect(panel()).toBeNull();
      moveCurtain(false);
      expect(invite()).toBeTruthy();
    });

    it('does not stop a trip, neither when the note closes for it nor when the curtain opens on the way', async () => {
      await load();
      sendOffer();
      world.travelTo.mockImplementationOnce(() => void (world.status.isTravelling = true));
      tap(texts.missions);
      wait();
      fireEvent.click(screen.getAllByRole('button', { name: 'Portami lì' })[0]);
      expect(world.travelTo).toHaveBeenCalledOnce();
      expect(panel()).toBeNull();
      moveCurtain(true);
      moveCurtain(false);
      expect(panel()).toBeNull();

      world.status.isTravelling = false;
      moveCurtain(true);
      moveCurtain(false);
      expect(invite()).toBeTruthy();
    });

    it('leaves the player the time to read the news of an unrolled piece', async () => {
      await load();
      sendOffer();
      sendWorldEvent({ type: 'unrolling', piece: 'wood' });
      sendWorldEvent({ type: 'unrolled', piece: 'wood' });
      expect(screen.getByText(texts['new-piece'])).toBeTruthy();
      expect(panel()).toBeNull();
      act(() => void vi.advanceTimersByTime(6000));
      expect(panel()).toBeNull();
      readNote();
      expect(invite()).toBeTruthy();
    });

    it('goes away when the game has been installed from the menu of the browser', async () => {
      sendOffer();
      await load();
      act(() => void window.dispatchEvent(new Event('appinstalled')));
      expect(panel()).toBeNull();
      expect(game.state.installInvited).toBe(true);
    });

    it('closes nothing else when the game is installed while another panel is open', async () => {
      await load();
      tap(texts.missions);
      act(() => void window.dispatchEvent(new Event('appinstalled')));
      expect(panel()).toBeTruthy();
      expect(game.state.installInvited).toBe(true);
    });
  });

  describe('the ribbon of the development', () => {
    const query = Object.assign(new EventTarget(), { matches: false });
    const ribbon = () => document.querySelector('.ribbon');
    const hasRowAtTheTop = () => document.querySelector('.without-ribbon .first-row') !== null;
    const setFullScreen = (element: Element | null) => Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: element });
    const changeFullScreen = (element: Element | null) => {
      setFullScreen(element);
      act(() => void document.dispatchEvent(new Event('fullscreenchange')));
    };
    const changeDisplayMode = (isWithoutBars: boolean) => {
      query.matches = isWithoutBars;
      act(() => void query.dispatchEvent(new Event('change')));
    };
    const showIn = (mode: string, pointer = 'fine') => vi.stubGlobal('matchMedia', (asked: string) => Object.assign(new EventTarget(), { matches: asked.includes(`(display-mode: ${mode})`) || asked === `(pointer: ${pointer})` }));
    const labLink = () => screen.queryByRole('link', { name: texts['back-to-lab'] });
    const firstRow = () => document.querySelector('.first-row');

    beforeEach(() => {
      query.matches = false;
      vi.stubGlobal('matchMedia', () => query);
    });

    afterEach(() => {
      for (const name of ['fullscreenEnabled', 'fullscreenElement']) Reflect.deleteProperty(document, name);
    });

    it.each([
      ['a computer', false, true],
      ['an iPhone, which has no full screen', true, undefined],
    ])('is in the page of a browser on %s', async (_, isTouch, isEnabled) => {
      Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: isEnabled });
      showIn('browser');
      vi.mocked(hasTouch).mockReturnValue(isTouch);
      await play();
      expect(ribbon()).toBeTruthy();
      expect(hasRowAtTheTop()).toBe(false);
    });

    it.each([
      ['standalone', 'fine'],
      ['standalone', 'coarse'],
      ['fullscreen', 'coarse'],
    ])('is not in the installed game (%s, %s pointer), which has no first row and no way back to the Lab', async (mode, pointer) => {
      showIn(mode, pointer);
      render(<App game={game} storage={storage} />);
      const expectNoRow = () => {
        expect(ribbon()).toBeNull();
        expect(labLink()).toBeNull();
        expect(firstRow()).toBeNull();
      };
      expect(loadingBar()).toBeTruthy();
      expectNoRow();

      await finish();
      expect(loadingBar()).toBeNull();
      expectNoRow();

      saveInAnotherTab();
      expect(screen.getByRole('alertdialog')).toBeTruthy();
      expectNoRow();
    });

    it('keeps the way back to the Lab after the full screen button of the game, also while the browser is entering full screen', async () => {
      showIn('browser', 'coarse');
      vi.mocked(canGoFullScreen).mockReturnValue(true);
      await play();
      fireEvent.click(screen.getByRole('button', { name: texts['full-screen'] }));
      expect(goFullScreen).toHaveBeenCalledOnce();
      showIn('fullscreen', 'coarse');
      changeFullScreen(null);
      expect(ribbon()).toBeNull();
      expect(labLink()).toBeTruthy();
      changeFullScreen(document.documentElement);
      expect(ribbon()).toBeNull();
      expect(labLink()).toBeTruthy();
      expect(firstRow()!.firstElementChild).toBe(labLink());
    });

    it('keeps the way back to the Lab on a computer in the full screen of F11', async () => {
      showIn('fullscreen', 'fine');
      await play();
      expect(ribbon()).toBeNull();
      expect(labLink()).toBeTruthy();
      expect(hasRowAtTheTop()).toBe(true);
    });

    it('is not there when the game starts in full screen', async () => {
      setFullScreen(document.documentElement);
      await play();
      expect(ribbon()).toBeNull();
    });

    it('goes and comes back while playing, with full screen and with the bars of the browser', async () => {
      await play();
      for (const change of [() => changeFullScreen(document.documentElement), () => changeDisplayMode(true)]) {
        change();
        expect(ribbon()).toBeNull();
        expect(hasRowAtTheTop()).toBe(true);
        changeFullScreen(null);
        changeDisplayMode(false);
        expect(ribbon()).toBeTruthy();
        expect(hasRowAtTheTop()).toBe(false);
      }
    });

    it('stops listening when the page goes away', () => {
      const listeners = [vi.spyOn(document, 'addEventListener'), vi.spyOn(query, 'addEventListener')];
      const { unmount } = render(<App game={game} />);
      const signals = listeners.flatMap(({ mock }) => mock.calls.filter(([type]) => type === 'fullscreenchange' || type === 'change').map(([, , options]) => (options as AddEventListenerOptions).signal!));
      expect(signals.map(({ aborted }) => aborted)).toEqual([false, false]);
      act(() => void unmount());
      expect(signals.map(({ aborted }) => aborted)).toEqual([true, true]);
      listeners.forEach((listener) => listener.mockRestore());
    });
  });

  it('opens the pictures panel from the frame and saves the picked picture', async () => {
    const FRAME_FRONT = frontOfId('home-picture');
    const picturesButton = () => visitButton('Guarda i quadri');
    const leaveButton = () => screen.queryByRole('button', { name: texts['back-to-city'] });
    game.change((state) => ({ ...state, where: FRAME_FRONT }));
    world.status.where = FRAME_FRONT;
    await play();
    expect(leaveButton()).toBeTruthy();

    fireEvent.click(picturesButton()!);
    fireEvent.click(screen.getByRole('button', { name: 'Spiaggia' }));
    expect(game.state.picture).toBe('wood');
    wait();
    expect(screen.getByRole('dialog', { name: 'Quadri' })).toBeTruthy();
    expect(picturesButton()).toBeNull();
    expect(leaveButton()).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Spiaggia' }));
    expect(game.state.picture).toBe('beach');
    expect(screen.getByRole('button', { name: 'Spiaggia' }).getAttribute('aria-pressed')).toBe('true');
    expect(createGame(catalog, storage, () => new Date()).state.picture).toBe('beach');

    pressKey('Escape');
    wait();
    expect(panel()).toBeNull();
    expect(picturesButton()).toBeTruthy();
    expect(leaveButton()).toBeTruthy();
  });

  describe('the laptop', () => {
    const deskButton = () => visitButton('Apri il portatile');
    const laptop = () => screen.queryByRole('dialog', { name: texts['laptop-title'] });

    async function openFromDesk() {
      const front = frontOfId('home-desk');
      game.change((state) => ({ ...state, where: front }));
      world.status.where = front;
      await play();
      fireEvent.click(deskButton()!);
    }

    it('opens the laptop from the desk, previews the player and clears the preview on close', async () => {
      await openFromDesk();
      const before = game.state;

      expect(laptop()).toBeTruthy();
      expect(world.previewPlayer).toHaveBeenCalledExactlyOnceWith(PLAYER.look);
      wait();
      fireEvent.click(screen.getByRole('button', { name: texts['piece-cat-head'] }));
      expect(world.previewPlayer).toHaveBeenLastCalledWith({ ...PLAYER.look, headPiece: 'cat' });
      expect(game.state).toBe(before);

      pressKey('Escape');
      wait();
      expect(laptop()).toBeNull();
      expect(world.previewPlayer).toHaveBeenLastCalledWith(null);
      expect(deskButton()).toBeTruthy();
    });

    it('takes a piece for two tickets, not with a tap that comes too early, and shows it as taken', async () => {
      game.change((state) => ({ ...state, wardrobe: { ...state.wardrobe, tickets: 3, lastTicketDay: romeDayKey(new Date()) } }));
      await openFromDesk();
      const firstTake = () => screen.getAllByRole('button', { name: texts['laptop-take'] })[0];

      fireEvent.click(firstTake());
      expect(game.state.wardrobe.pieces).toEqual([]);
      wait();
      fireEvent.click(firstTake());

      expect(game.state.wardrobe).toMatchObject({ tickets: 1, pieces: ['cat-head'] });
      expect(screen.getByText(`${texts['laptop-tickets']}: 1`)).toBeTruthy();
      expect(screen.getByRole<HTMLButtonElement>('button', { name: texts['laptop-owned'] }).disabled).toBe(true);
      expect(createGame(catalog, storage, () => new Date()).state.wardrobe.pieces).toEqual(['cat-head']);
    });
  });

  describe('the character panel', () => {
    const WARDROBE = frontOfId('wardrobe');
    const wardrobeButton = () => visitButton('Apri l’armadio');
    const doneButton = () => screen.queryByRole('button', { name: texts['creator-done'] });
    const nameField = () => screen.getByLabelText(texts['creator-name']);
    const lastPreview = () => world.previewPlayer.mock.lastCall![0];
    const withoutPlayer = () => game.change((state) => ({ ...state, player: null }));

    async function openFromWardrobe() {
      game.change((state) => ({ ...state, where: WARDROBE }));
      world.status.where = WARDROBE;
      await play();
      fireEvent.click(wardrobeButton()!);
      wait();
    }

    it('opens from the wardrobe on the look in force, keeps the city still, and Done changes only the player', async () => {
      await openFromWardrobe();
      const before = game.state;

      expect(doneButton()).toBeTruthy();
      expect(world.previewPlayer).toHaveBeenCalledExactlyOnceWith(PLAYER.look);
      pressKey('ArrowRight');
      expect(world.steer).not.toHaveBeenCalledWith({ x: 1, z: 0 });

      fireEvent.click(screen.getByRole('button', { name: texts['hair-long'] }));
      expect(lastPreview()).toEqual({ ...PLAYER.look, topShape: 'tshirt', bottomShape: 'trousers', headPiece: 'none', bodyPiece: 'none', backPiece: 'none', hairStyle: 'long' });
      fireEvent.input(nameField(), { target: { value: 'Anna' } });
      fireEvent.click(doneButton()!);

      expect(doneButton()).toBeNull();
      expect(game.state.player).toEqual({ name: 'Anna', look: { ...PLAYER.look, topShape: 'tshirt', bottomShape: 'trousers', headPiece: 'none', bodyPiece: 'none', backPiece: 'none', hairStyle: 'long' } });
      expect(game.state).toEqual({ ...before, player: game.state.player, revision: game.state.revision });
      expect(lastPreview()).toBeNull();
      expect(wardrobeButton()).toBeTruthy();
    });

    it('offers the costumes of the pieces taken and previews the whole animal', async () => {
      game.change((state) => ({ ...state, wardrobe: { ...state.wardrobe, pieces: ['cat-head', 'cat-body', 'cat-back'] } }));
      await openFromWardrobe();

      fireEvent.click(screen.getByRole('button', { name: texts['creator-tab-costumes'] }));
      fireEvent.click(screen.getByRole('button', { name: texts['animal-cat'] }));

      expect(lastPreview()).toMatchObject({ headPiece: 'cat', bodyPiece: 'cat', backPiece: 'cat' });
    });

    it('turns the player in the close-up with the round buttons, without touching the saved state', async () => {
      await openFromWardrobe();
      const before = game.state;

      fireEvent.click(screen.getByRole('button', { name: texts['creator-turn-right'] }));
      fireEvent.click(screen.getByRole('button', { name: texts['creator-turn-left'] }));
      fireEvent.click(screen.getByRole('button', { name: texts['creator-turn-left'] }));

      expect(world.turnPreview.mock.calls).toEqual([[Math.PI / 4], [0], [-Math.PI / 4]]);
      expect(game.state).toBe(before);
    });

    it('discards the draft with Esc when the character exists, and leaves the state as it was', async () => {
      await openFromWardrobe();
      const before = game.state;

      fireEvent.click(screen.getByRole('button', { name: texts['hair-long'] }));
      pressKey('Escape');

      expect(doneButton()).toBeNull();
      expect(game.state).toBe(before);
      expect(lastPreview()).toBeNull();
    });

    it('does not close with Esc at the first run, and Done asks nothing but a clean name', async () => {
      withoutPlayer();
      render(<App game={game} />);
      await finish();
      act(() => void vi.advanceTimersByTime(SETTLED));

      expect(doneButton()).toBeTruthy();
      expect(world.previewPlayer).toHaveBeenCalledExactlyOnceWith(DEFAULT_LOOK);
      pressKey('Escape');
      expect(doneButton()).toBeTruthy();
      expect(game.state.player).toBeNull();

      fireEvent.click(doneButton()!);
      expect(doneButton()).toBeNull();
      expect(game.state.player).toEqual({ name: 'Pop', look: expect.objectContaining({ skin: DEFAULT_LOOK.skin }) });
      expect(lastPreview()).toBeNull();
    });

    it('shows once the panel for a save without a character, and not again after Done', async () => {
      withoutPlayer();
      game = createGame(catalog, storage, () => new Date());
      render(<App game={game} />);
      await finish();
      act(() => void vi.advanceTimersByTime(SETTLED));
      fireEvent.click(doneButton()!);
      act(() => void vi.advanceTimersByTime(SETTLED * 5));

      expect(doneButton()).toBeNull();
      expect(world.previewPlayer.mock.calls.filter(([look]) => look !== null)).toHaveLength(1);
      expect(createGame(catalog, storage, () => new Date()).state.player).not.toBeNull();
    });
  });

  describe('the daily ticket', () => {
    const note = () => screen.queryByText(texts['ticket-arrived']);
    const tap = (name: string) => {
      wait();
      fireEvent.click(screen.getByRole('button', { name }));
    };

    it('keeps the note back while the creator, a panel, a story or a trip is on and shows it once after', async () => {
      storage = new FakeStorage();
      game = createGame(catalog, storage, () => new Date());
      game.change((state) => ({ ...state, unrolled: ['wood', 'beach'] }));
      render(<App game={game} />);
      await finish();
      wait();
      expect(game.state.wardrobe.tickets).toBe(1);
      expect(note()).toBeNull();

      act(() => game.change((state) => ({ ...state, player: PLAYER })));
      expect(note()).toBeTruthy();

      world.visitables = listVisitables(catalog, game.state);
      sendWorldEvent({ type: 'changed' });
      moveTo(world.visitables.find(({ kind }) => kind === 'catches')!.front);
      wait();
      pressKey('Enter');
      expect(screen.getByRole('dialog', { name: 'Bacheca delle catture' })).toBeTruthy();
      expect(note()).toBeNull();
      act(() => void vi.advanceTimersByTime(6000));
      tap(texts.close);
      expect(note()).toBeTruthy();

      world.travelTo.mockImplementationOnce(() => void (world.status.isTravelling = true));
      tap(texts.missions);
      expect(panel()).toBeTruthy();
      expect(note()).toBeNull();
      wait();
      fireEvent.click(screen.getAllByRole('button', { name: 'Portami lì' })[0]);
      expect(panel()).toBeNull();
      expect(note()).toBeNull();
      act(() => void vi.advanceTimersByTime(6000));

      world.status.isTravelling = false;
      sendWorldEvent({ type: 'curtain', isClosed: true });
      sendWorldEvent({ type: 'curtain', isClosed: false });
      expect(note()).toBeTruthy();
      act(() => void vi.advanceTimersByTime(4000));
      expect(note()).toBeNull();

      tap(texts.missions);
      tap('Chiudi');
      expect(note()).toBeNull();
    });
  });

  describe('the title', () => {
    const titleButton = () => screen.queryByRole('button', { name: new RegExp(texts['game-name']) });
    const clockButton = () => screen.queryByRole('button', { name: texts['switch-to-night'] });
    const unroll = () => {
      fireEvent.click(titleButton()!);
      act(() => void vi.advanceTimersByTime(UNROLL_MS));
    };

    async function openWithTitle() {
      render(<App game={game} withTitle />);
      await finish();
    }

    it('goes straight to the game without the title', async () => {
      await play();

      expect(titleButton()).toBeNull();
      expect(clockButton()).toBeTruthy();
    });

    it('shows the title over the loaded city before the game, and a tap takes it away', async () => {
      render(<App game={game} withTitle />);
      expect(titleButton()).toBeNull();
      expect(loadingBar()).toBeTruthy();

      await finish();
      expect(loadingBar()).toBeNull();
      expect(titleButton()).toBeTruthy();
      expect(clockButton()).toBeNull();

      unroll();
      expect(titleButton()).toBeNull();
      expect(clockButton()).toBeTruthy();
    });

    it('offers the same button to who has played, and starts with Enter too', async () => {
      await openWithTitle();

      expect(titleButton()!.textContent).toBe(texts['title-start']);
      pressKey('Enter');
      act(() => void vi.advanceTimersByTime(UNROLL_MS));
      expect(titleButton()).toBeNull();
      expect(clockButton()).toBeTruthy();
    });

    it('does not steer the city, or open anything, while it is open', async () => {
      render(<App game={game} withTitle />);
      pressKey('ArrowRight');
      await finish();
      pressKey('ArrowLeft');
      pressKey('Escape');
      wait();

      expect(titleButton()).toBeTruthy();
      expect(world.steer).not.toHaveBeenCalled();
      expect(world.frame).toHaveBeenCalled();
    });

    it('leads a new player to the character panel, and then to the scooter in front of home with the first hint', async () => {
      game.change((state) => ({ ...state, player: null }));
      await openWithTitle();

      expect(titleButton()!.textContent).toBe(texts['title-start']);
      expect(screen.queryByLabelText(texts['creator-name'])).toBeNull();
      unroll();
      expect(screen.getByLabelText(texts['creator-name'])).toBeTruthy();

      wait();
      fireEvent.click(screen.getByRole('button', { name: texts['creator-done'] }));
      wait();
      expect(game.state.where).toEqual(NOWHERE);
      expect(game.state.riding).toBe(true);
      expect(screen.getByRole('button', { name: 'A piedi' })).toBeTruthy();
      expect(screen.getByText(/parla con Nilo/)).toBeTruthy();
    });

    it('stays behind a blocking notice', async () => {
      await openWithTitle();
      saveInAnotherTab();

      expect(screen.getByRole('alertdialog')).toBeTruthy();
      expect(titleButton()).toBeNull();
    });
  });

  describe('with a guest game', () => {
    const POT = { id: 'pot-at-home', name: 'Vasco', shape: 'bush', x: 0, z: 0, playsGame: 'flower-shop' } as const;
    const GARDEN = { garden: ['rosa'], potStyles: [null], foundSeeds: [] };
    const { home } = catalog.places;
    const withPot: Catalog = { ...catalog, places: { ...catalog.places, home: { ...home, interior: { ...home.interior!, nodes: [POT] } } } };
    const offered = listVisitables(withPot, newGame());
    const inFront = offered.find(({ id }) => id === POT.id)!.front;
    const openGuest = vi.mocked(GUESTS['flower-shop']);
    const handle = { key: vi.fn(), pause: vi.fn(), leave: vi.fn(), close: vi.fn() };
    const guest = () => screen.queryByText(texts['guest-loading']);
    const sleeping = () => screen.queryByText(texts['guest-failed']);
    const ribbon = () => document.querySelector('.ribbon');
    const potButton = () => visitButton('Gioca con Vasco');
    const setup = (opening = 0) => openGuest.mock.calls[opening][0];
    const pressA = () => {
      const button = document.querySelector('[data-key=Enter]')!;
      fireEvent.pointerDown(button, { button: 0 });
      fireEvent.pointerUp(button);
    };

    beforeEach(() => {
      vi.spyOn(window, 'focus').mockImplementation(() => {});
      openGuest.mockImplementation(({ container }) => {
        container.append(document.createElement('iframe'));
        return handle;
      });
      game = createGame(withPot, storage, () => new Date());
      game.change((state) => ({ ...state, where: inFront }));
      world.visitables = offered;
      world.status.where = inFront;
    });

    afterEach(() => {
      cleanup();
      vi.advanceTimersByTime(FRAME);
    });

    async function playWithVasco() {
      const page = await play();
      fireEvent.click(potButton()!);
      wait();
      return page;
    }

    async function playInTheRealShop() {
      const { openFlowerShopGuest } = await vi.importActual<typeof import('./guests/flower-shop')>('./guests/flower-shop');
      openGuest.mockImplementation(openFlowerShopGuest);
      await playWithVasco();
      const source = document.querySelector('iframe')!.contentWindow!;
      const posted = vi.spyOn(source, 'postMessage').mockImplementation(() => {});
      const send = (type: string, state?: object) =>
        act(() => void window.dispatchEvent(new MessageEvent('message', { data: { type: `flower-shop:${type}`, state }, origin: location.origin, source })));
      return { send, messages: () => posted.mock.calls.map(([message]) => message) };
    }

    it('opens it from the thing in the room, alone on the screen, while the city stands still', async () => {
      vi.mocked(hasTouch).mockReturnValue(true);
      await playWithVasco();

      expect(setup().game).toBe(game);
      expect(setup().container.querySelector('iframe')).toBeTruthy();
      expect(guest()).toBeTruthy();
      expect(document.querySelector('.device')).toBeTruthy();
      expect(document.querySelector('.first-row')).toBeNull();
      expect(screen.queryAllByRole('button')).toEqual([]);
      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.queryByLabelText(texts.joystick)).toBeNull();
      world.frame.mockClear();
      vi.advanceTimersByTime(FRAME * 3);
      expect(world.frame).not.toHaveBeenCalled();
    });

    it('hides the ribbon of the development while it is open, and only then', async () => {
      await playWithVasco();
      expect(ribbon()).toBeNull();
      act(() => setup().onClose());
      expect(ribbon()).toBeTruthy();

      wait();
      fireEvent.click(potButton()!);
      expect(ribbon()).toBeNull();
      act(() => setup(1).onError());
      expect(sleeping()).toBeTruthy();
      expect(ribbon()).toBeTruthy();
    });

    it('opens once with two fast taps, also when the game sends its state', async () => {
      await play();
      const button = potButton()!;
      act(() => {
        button.click();
        button.click();
      });
      pressA();
      act(() => game.change((state) => ({ ...state, flowerShop: { ...state.flowerShop, state: GARDEN } })));
      expect(openGuest).toHaveBeenCalledOnce();
      expect(setup().container.querySelectorAll('iframe')).toHaveLength(1);
    });

    it('gives it the keys pressed from now on, and gives the city none of them back', async () => {
      await play();
      pressKey('Enter');
      wait();
      fireEvent.keyUp(window, { key: 'Enter' });
      expect(openGuest).toHaveBeenCalledOnce();
      expect(handle.key).not.toHaveBeenCalled();

      world.steer.mockClear();
      pressKey('ArrowLeft');
      act(() => setup().onClose());
      expect(handle.key.mock.calls).toEqual([
        ['ArrowLeft', true],
        ['ArrowLeft', false],
      ]);
      expect(world.steer.mock.calls.every(([direction]) => direction === null)).toBe(true);
    });

    it('pauses it only while the page is hidden', async () => {
      await playWithVasco();
      fireEvent.blur(window);
      expect(handle.pause).not.toHaveBeenCalled();

      const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      fireEvent(document, new Event('visibilitychange'));
      visibility.mockRestore();
      fireEvent(document, new Event('visibilitychange'));
      expect(handle.pause.mock.calls).toEqual([[true], [false]]);
    });

    it('goes back to the city where the player was, with the focus, when it closes', async () => {
      await playWithVasco();
      act(() => setup().onClose());

      expect(guest()).toBeNull();
      expect(potButton()).toBeTruthy();
      expect(game.state.where).toEqual(inFront);
      expect(window.focus).toHaveBeenCalledOnce();
      expect(handle.close).not.toHaveBeenCalled();
      vi.advanceTimersByTime(FRAME * 3);
      expect(world.frame).toHaveBeenCalled();
    });

    it('says that Vasco sleeps after an error, until A, which does not open the game again', async () => {
      await playWithVasco();
      act(() => {
        setup().onError();
        setup().onClose();
      });
      expect(guest()).toBeNull();
      expect(sleeping()).toBeTruthy();
      act(() => setup().onClose());
      pressA();
      await act(async () => {});
      expect(sleeping()).toBeTruthy();

      wait();
      pressA();
      await act(async () => {});
      expect(sleeping()).toBeNull();
      pressA();
      await act(async () => {});
      expect(openGuest).toHaveBeenCalledOnce();
      expect(potButton()).toBeTruthy();
    });

    it.each<[string, () => unknown]>([
      ['Esc', () => pressKey('Escape')],
      ['B', () => fireEvent.pointerDown(document.querySelector('[data-key=Escape]')!, { button: 0 })],
    ])('closes with %s the notice that Vasco sleeps, and stays in the room', async (_, cancel) => {
      await playWithVasco();
      act(() => setup().onError());
      wait();
      cancel();
      await act(async () => {});

      expect(sleeping()).toBeNull();
      expect(potButton()).toBeTruthy();
      expect(world.leave).not.toHaveBeenCalled();
      expect(openGuest).toHaveBeenCalledOnce();
    });

    describe('under its way out', () => {
      const EXIT_SETTLED = 1000;
      const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
      const fullScreenButton = () => screen.getByRole('button', { name: texts['full-screen'] });
      const followsLinks = () =>
        [texts['back-to-lab'], texts['development-site']].map((name) => {
          const link = screen.getByRole('link', { name });
          link.setAttribute('href', '#');
          link.removeAttribute('target');
          return fireEvent.click(link);
        });

      beforeEach(() => {
        vi.mocked(canGoFullScreen).mockReturnValue(true);
      });

      it('has links and a button that work at once before any game', () => {
        render(<App game={game} />);
        expect(ribbon()).toBeTruthy();
        expect(followsLinks()).toEqual([true, true]);
        fireEvent.click(fullScreenButton());
        expect(goFullScreen).toHaveBeenCalledOnce();
      });

      it.each<[string, () => void]>([
        ['the player leaves', () => act(() => setup().onClose())],
        ['an error', () => act(() => setup().onError())],
        ['another tab has newer progress', saveInAnotherTab],
      ])('ignores the taps for 1000 ms when it closes because of: %s', async (_, close) => {
        await playWithVasco();
        advance(EXIT_SETTLED);
        close();
        const pressWithSecondFinger = () => fireEvent.touchEnd(fullScreenButton(), { touches: [{}] });

        advance(EXIT_SETTLED - 1);
        expect(followsLinks()).toEqual([false, false]);
        fireEvent.click(fullScreenButton());
        pressWithSecondFinger();
        expect(goFullScreen).not.toHaveBeenCalled();

        advance(1);
        expect(followsLinks()).toEqual([true, true]);
        fireEvent.click(fullScreenButton());
        pressWithSecondFinger();
        expect(goFullScreen).toHaveBeenCalledTimes(2);
      });

      it('leaves the other buttons of the city at 400 ms', async () => {
        await playWithVasco();
        act(() => setup().onClose());

        advance(SETTLED - 1);
        fireEvent.click(potButton()!);
        expect(openGuest).toHaveBeenCalledOnce();

        advance(1);
        fireEvent.click(potButton()!);
        expect(openGuest).toHaveBeenCalledTimes(2);
      });
    });

    describe('opens a thing', () => {
      const SENTENCE = 'Una frase del parco.';
      const { park } = catalog.places;
      const withPassages: Catalog = {
        ...withPot,
        places: {
          ...withPot.places,
          home: { ...home, interior: { ...home.interior!, nodes: [{ ...POT, leadsTo: 'home-balcony' }] } },
          park: { ...park, lines: [{ text: SENTENCE }] },
        },
      };

      async function playAt(where: Spot, played: Pick<Game, 'catalog' | 'state'>) {
        game = createGame(played.catalog, storage, () => new Date());
        game.change(() => ({ ...played.state, player: PLAYER, where }));
        world.visitables = listVisitables(played.catalog, played.state);
        world.status.where = where;
        await play();
      }

      it('for the story that needs it, before the game', async () => {
        await playAt(inFront, withSteps(withPot, [useStep(POT.id)]));
        fireEvent.click(visitButton(texts.use)!);
        await act(async () => {});

        expect(panel()!.textContent).toContain('Fatto.');
        expect(openGuest).not.toHaveBeenCalled();
      });

      it('for its game, before the way through', async () => {
        await playAt(inFront, { catalog: withPassages, state: newGame() });
        fireEvent.click(potButton()!);

        expect(openGuest).toHaveBeenCalledOnce();
        expect(world.enter).not.toHaveBeenCalled();
      });

      it('for the way through, before its sentence', async () => {
        await playAt(visitPlace(park).front, { catalog: withPassages, state: newGame() });
        fireEvent.click(visitButton('Entra: Parco')!);

        expect(world.enter).toHaveBeenCalledExactlyOnceWith('park');
        expect(screen.queryByText(SENTENCE)).toBeNull();
      });
    });

    describe('with flowers already growing', () => {
      const grown = { state: GARDEN, seeds: ['iris'] };
      const benchPanel = () => screen.queryByRole('dialog', { name: texts['flowers-title'] });
      const answer = (key: string) => fireEvent.click(screen.getByRole('button', { name: texts[key] }));
      const savedFlowers = () => JSON.parse(storage.getItem(SAVE_KEY)!).flowerShop;

      async function goToBench() {
        game.change((state) => ({ ...state, flowerShop: grown }));
        await playWithVasco();
      }

      function askToRestart() {
        answer('flowers-restart');
        wait();
      }

      it('asks first, while the city keeps moving behind', async () => {
        await goToBench();

        expect(benchPanel()).toBeTruthy();
        expect(openGuest).not.toHaveBeenCalled();
        expect(potButton()).toBeNull();
        world.frame.mockClear();
        vi.advanceTimersByTime(FRAME * 3);
        expect(world.frame).toHaveBeenCalled();
      });

      it('opens the game with the same flowers for "Gioca"', async () => {
        await goToBench();
        answer('flowers-play');
        await act(async () => {});

        expect(openGuest).toHaveBeenCalledOnce();
        expect(benchPanel()).toBeNull();
        expect(guest()).toBeTruthy();
        expect(game.state.flowerShop).toEqual(grown);
      });

      it('empties the flowers after the confirmation, and opens the game', async () => {
        await goToBench();
        askToRestart();
        answer('flowers-restart-confirm');
        await act(async () => {});

        expect(openGuest).toHaveBeenCalledOnce();
        expect(guest()).toBeTruthy();
        expect(game.state.flowerShop).toEqual({ state: null, seeds: ['iris'] });
        expect(savedFlowers()).toEqual({ state: null, seeds: ['iris'] });

        act(() => setup().onClose());
        wait();
        fireEvent.click(potButton()!);
        expect(openGuest).toHaveBeenCalledTimes(2);
        expect(benchPanel()).toBeNull();
      });

      it.each<[string, () => unknown]>([
        ['the button to close', () => answer('close')],
        ['Esc', () => pressKey('Escape')],
      ])('goes back to the city with %s, from both steps, with the focus on the button of the bench', async (_, close) => {
        await goToBench();
        for (const reach of [() => {}, askToRestart]) {
          reach();
          close();
          await act(async () => {});

          expect(benchPanel()).toBeNull();
          expect(document.activeElement).toBe(potButton());
          expect(game.state.flowerShop).toEqual(grown);
          wait();
          fireEvent.click(potButton()!);
          wait();
          expect(benchPanel()!.textContent).toContain(texts['flowers-question']);
        }
        expect(openGuest).not.toHaveBeenCalled();
        expect(world.leave).not.toHaveBeenCalled();
      });

      it('comes after the story that needs the bench', async () => {
        const { catalog: withStory, state } = withSteps(withPot, [useStep(POT.id)]);
        game = createGame(withStory, storage, () => new Date());
        game.change(() => ({ ...state, player: PLAYER, where: inFront, flowerShop: grown }));
        world.visitables = listVisitables(withStory, state);
        await play();
        fireEvent.click(visitButton(texts.use)!);
        await act(async () => {});

        expect(panel()!.textContent).toContain('Fatto.');
        expect(benchPanel()).toBeNull();
        expect(openGuest).not.toHaveBeenCalled();
      });

      it('opens the game with new flowers when starting again cannot be saved', async () => {
        await goToBench();
        askToRestart();
        storage.isFull = true;
        answer('flowers-restart-confirm');
        await act(async () => {});

        expect(openGuest).toHaveBeenCalledOnce();
        expect(game.state.flowerShop).not.toEqual(grown);
        expect(game.saveStatus).toBe('failed');
      });

      it('opens no game when starting again finds newer progress in another tab', async () => {
        await goToBench();
        askToRestart();
        createGame(withPot, storage, () => new Date()).change((state) => ({ ...state, items: ['lamp'] }));
        answer('flowers-restart-confirm');
        await act(async () => {});

        expect(screen.getByText(texts['stale-notice'])).toBeTruthy();
        expect(benchPanel()).toBeNull();
        expect(openGuest).not.toHaveBeenCalled();
        expect(savedFlowers()).toEqual(grown);

        wait();
        fireEvent.click(screen.getByRole('button', { name: 'Continua qui' }));
        await act(async () => {});
        expect(openGuest).not.toHaveBeenCalled();
        expect(benchPanel()).toBeNull();
      });
    });

    it('is not closed by the late answer of the game opened before', async () => {
      await playWithVasco();
      act(() => setup().onError());
      wait();
      fireEvent.click(screen.getByRole('button', { name: texts['close-panel'] }));
      wait();
      fireEvent.click(potButton()!);
      expect(openGuest).toHaveBeenCalledTimes(2);

      act(() => setup(0).onClose());
      expect(guest()).toBeTruthy();
      act(() => setup(1).onClose());
      expect(guest()).toBeNull();
    });

    it('closes when another tab has newer progress, and does not come back', async () => {
      await playWithVasco();
      saveInAnotherTab();
      expect(guest()).toBeNull();
      expect(handle.close).toHaveBeenCalledOnce();
      expect(screen.getByText(texts['stale-notice'])).toBeTruthy();
      act(() => setup().onError());

      wait();
      fireEvent.click(screen.getByRole('button', { name: 'Continua qui' }));
      expect(openGuest).toHaveBeenCalledOnce();
      expect(guest()).toBeNull();
      expect(sleeping()).toBeNull();
    });

    it('goes on when the city can no longer be drawn, and the notice waits for its end', async () => {
      await playWithVasco();
      sendWorldEvent({ type: 'failed' });
      expect(guest()).toBeTruthy();
      expect(handle.close).not.toHaveBeenCalled();

      act(() => setup().onClose());
      expect(screen.getByText(texts['broken-notice'])).toBeTruthy();
    });

    it('starts again in the city, with the last flowers received, when the page is loaded again', async () => {
      const { unmount } = await playWithVasco();
      act(() => setup().game.change((state) => ({ ...state, flowerShop: { ...state.flowerShop, state: GARDEN } })));
      unmount();
      expect(handle.close).toHaveBeenCalledOnce();

      game = createGame(withPot, storage, () => new Date());
      await play();
      expect(guest()).toBeNull();
      expect(potButton()).toBeTruthy();
      expect(game.state.flowerShop.state).toEqual(GARDEN);
      expect(game.state.where).toEqual(inFront);
    });

    it('ignores the state that the flower shop sends after the city has closed it', async () => {
      const { send } = await playInTheRealShop();
      send('state', GARDEN);
      expect(game.state.flowerShop.state).toEqual(GARDEN);

      saveInAnotherTab();
      send('state', { ...GARDEN, garden: ['iris'] });
      expect(game.state.flowerShop.state).toEqual(GARDEN);
    });

    describe('and the back button of the phone', () => {
      const LAST_GARDEN = { ...GARDEN, garden: ['iris'] };
      const pressBack = () =>
        act(() => {
          history.back();
          vi.advanceTimersByTime(FRAME);
        });
      const isMarked = () => history.state?.isGuestOpen === true;

      beforeEach(() => history.pushState({ step: 'city' }, ''));

      it('goes back to the city with the last state saved', async () => {
        const { send, messages } = await playInTheRealShop();
        expect(isMarked()).toBe(true);
        send('ready');
        send('state', GARDEN);
        pressBack();
        expect(messages().at(-1)).toMatchObject({ type: 'flower-shop:close' });

        send('close', LAST_GARDEN);
        expect(guest()).toBeNull();
        expect(potButton()).toBeTruthy();
        expect(JSON.parse(storage.getItem(SAVE_KEY)!).flowerShop.state).toEqual(LAST_GARDEN);
        expect(history.state).toEqual({ step: 'city' });
      });

      it('goes back to the city within one second while the game is still loading', async () => {
        await playInTheRealShop();
        pressBack();
        act(() => void vi.advanceTimersByTime(1000));
        expect(guest()).toBeNull();
        expect(sleeping()).toBeNull();
        expect(potButton()).toBeTruthy();
      });

      it.each([
        ['with its own button', () => act(() => setup().onClose())],
        ['with an error', () => act(() => setup().onError())],
        ['because another tab has newer progress', saveInAnotherTab],
      ])('leaves no entry behind when the game closes %s', async (_, close) => {
        await playWithVasco();
        expect(isMarked()).toBe(true);
        close();
        expect(guest()).toBeNull();
        act(() => void vi.advanceTimersByTime(FRAME));
        expect(history.state).toEqual({ step: 'city' });
        expect(handle.leave).not.toHaveBeenCalled();
      });
    });
  });
});
