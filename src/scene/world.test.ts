import { Color, InstancedMesh, Mesh, Texture, Vector3, MeshToonMaterial, type DataTexture, type MeshBasicMaterial, type Object3D, type PerspectiveCamera, type Scene } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { createGame, type Game } from '../app/game';
import { distanceBetween, toWorld } from '../core/geometry';
import { BASE_LOOK } from '../core/look';
import { buildCityArea, isWayClear, openPieces } from '../core/movement';
import type { AvatarLook, Spot, Step } from '../core/sheets';
import { playUntil } from '../core/playthrough';
import { unrollPiece } from '../core/rules';
import { exitOf, passageTo, visitPlace } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { FakeStorage } from '../test/fake-storage';
import { threeStoriesCatalog } from '../test/three-stories';
import { SLOW_TEST_TIMEOUT_MS } from '../test/slow-test';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { createAvatar, DEFAULT_LOOK, type Avatar } from './avatar';
import { listHiddenPlants } from './city';
import { createPlaceView, type PlaceView } from './place-view';
import { slotCoordinate } from './palette';
import { startingQuality } from './quality';
import { LANTERN_FLAME } from './shapes/wood';
import { createSignTexture } from './sign-texture';
import { createStage, type Stage } from './stage';
import { createWorld, type World, type WorldEvent } from './world';

vi.mock('./avatar', async (importOriginal) => {
  const original = await importOriginal<typeof import('./avatar')>();
  return { ...original, createAvatar: vi.fn(original.createAvatar) };
});
vi.mock('./sign-texture', () => ({ createSignTexture: vi.fn() }));
vi.mock('./place-view', async (importOriginal) => {
  const original = await importOriginal<typeof import('./place-view')>();
  return { ...original, createPlaceView: vi.fn(original.createPlaceView) };
});
vi.mock('./stage', async (importOriginal) => ({ ...(await importOriginal<typeof import('./stage')>()), createStage: vi.fn() }));

const HOME: Spot = { area: 'town', x: -22, z: 0.6 };
const FRAME = 16;
const CAR_HEIGHT = 0.07;
const WORLD_WAIT_TIMEOUT_MS = 15_000;
const catalog = loadCatalog();
const { school, park } = catalog.places;
const schoolDoor: Spot = { area: 'town', ...school.door };
const parkFront = visitPlace(park).front;
const parkEntry: Spot = { area: 'park', ...park.interior!.entry };

describe('createWorld', { timeout: SLOW_TEST_TIMEOUT_MS }, () => {
  let canvas: HTMLCanvasElement;
  let game: Game;
  let events: WorldEvent[];
  let worlds: World[];
  let camera: PerspectiveCamera;
  let scene: Scene;
  let framesPassed: number;
  let signal: AbortSignal;
  let stage: ReturnType<typeof createFakeStage>;
  const progress: [number, number][] = [];
  const createFakeStage = () =>
    ({
      prepare: vi.fn(async () => {}),
      draw: vi.fn((drawnScene, drawnCamera) => {
        scene = drawnScene;
        camera = drawnCamera as PerspectiveCamera;
      }),
      refreshShadows: vi.fn(),
      resize: vi.fn(),
      cost: { calls: 12, triangles: 3400 },
      dispose: vi.fn(),
    }) satisfies Stage;

  beforeEach((context) => {
    vi.clearAllMocks();
    signal = context.signal;
    stage = createFakeStage();
    vi.mocked(createStage).mockReturnValue(stage);
    vi.mocked(createSignTexture).mockImplementation(async () => new Texture() as Awaited<ReturnType<typeof createSignTexture>>);
    framesPassed = 0;
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => {
      framesPassed++;
      return setTimeout(() => run(performance.now()));
    });
    canvas = document.createElement('canvas');
    Object.defineProperties(canvas, { clientWidth: { value: 1440 }, clientHeight: { value: 900 } });
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1440, 900));
    game = createGame(catalog, new FakeStorage(), () => new Date(2026, 5, 1));
    events = [];
    worlds = [];
    progress.length = 0;
  });

  afterEach(() => {
    worlds.forEach((world) => world.dispose());
    vi.unstubAllGlobals();
  });

  async function whileRunning<Value>(pending: Promise<Value>, discard?: (value: Value) => void): Promise<Value> {
    const testSignal = signal;
    const value = await pending;
    if (!testSignal.aborted) return value;
    discard?.(value);
    return new Promise<never>(() => {});
  }

  async function open({ movesOnRoadTap = true } = {}): Promise<World> {
    const testSignal = signal;
    const onProgress = (done: number, total: number) => {
      if (!testSignal.aborted) progress.push([done, total]);
    };
    const world = await whileRunning(createWorld(canvas, game, startingQuality(2), onProgress, movesOnRoadTap), (stale) => stale.dispose());
    worlds.push(world);
    world.on((event) => events.push(event));
    world.frame(FRAME);
    return world;
  }

  function play(world: World, seconds: number, milliseconds = FRAME) {
    for (let time = 0; time < seconds * 1000; time += milliseconds) world.frame(milliseconds);
  }

  function tap({ left, top }: { left: number; top: number }) {
    for (const type of ['pointerdown', 'pointerup']) {
      canvas.dispatchEvent(Object.assign(new MouseEvent(type, { clientX: left, clientY: top }), { pointerId: 1 }));
    }
  }

  function catalogHidingLamp(season: 'summer' | 'winter') {
    const source = loadCatalog();
    const lamp = source.pieces.town.nodes.find(({ shape }) => shape === 'street-lamp')!;
    source.seasons[season].layer.variants = { [lamp.id]: 'hidden' };
    return { source, lamp };
  }

  function countMeshes(): number {
    let count = 0;
    scene.traverse((node) => (count += node instanceof Mesh ? 1 : 0));
    return count;
  }

  const reachedTotal = () => progress.filter(([done, total]) => done === total);
  const settle = () => whileRunning(vi.waitFor(() => expect(worlds[0].status.isReady).toBe(true), { timeout: WORLD_WAIT_TIMEOUT_MS }));

  it('lets a frame pass between the pieces and reaches the total once, after the first complete drawing', async () => {
    let progressBeforeDrawing: [number, number] | undefined;
    stage.prepare.mockImplementationOnce(async () => {
      progressBeforeDrawing = progress.at(-1);
    });

    await open();

    expect(framesPassed).toBeGreaterThanOrEqual(6);
    expect(progress[0][0]).toBe(0);
    expect(progressBeforeDrawing![0]).toBeLessThan(progressBeforeDrawing![1]);
    expect(reachedTotal()).toHaveLength(1);
    expect(progress.at(-1)).toEqual(reachedTotal()[0]);
  });

  it('fails when the device has no WebGL, and frees the canvas when the build breaks', async () => {
    vi.mocked(createStage).mockImplementationOnce(() => {
      throw new Error('no WebGL');
    });
    await whileRunning(expect(open()).rejects.toThrow('no WebGL'));

    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    stage.prepare.mockRejectedValueOnce(new Error('broken'));
    await whileRunning(expect(open()).rejects.toThrow('broken'));
    expect(stage.dispose).toHaveBeenCalledOnce();
    expect(reachedTotal()).toHaveLength(0);
    report.mockRestore();
  });

  it('goes to a door, saves the position on the way and announces the arrival once', async () => {
    const world = await open();
    world.goTo(schoolDoor);
    play(world, 1);
    const halfway = game.state.where;
    play(world, 8);

    expect(halfway).not.toEqual(HOME);
    expect(distanceBetween(game.state.where, schoolDoor)).toBeLessThan(0.5);
    expect(world.status.where).toBe(game.state.where);
    expect(events).toEqual([{ type: 'arrived', target: { kind: 'place', id: 'school' } }]);
  });

  it('announces the arrival also when the player is already at the door', async () => {
    const world = await open();
    game.change((state) => ({ ...state, where: schoolDoor }));
    world.goTo(schoolDoor);
    play(world, 0.1);

    expect(events).toEqual([{ type: 'arrived', target: { kind: 'place', id: 'school' } }]);
  });

  it('walks slower than it rides', async () => {
    const world = await open();
    const distanceIn = (riding: boolean) => {
      game.change((state) => ({ ...state, riding, where: { ...HOME } }));
      world.steer({ x: 1, z: 0 });
      play(world, 0.5);
      world.steer(null);
      return distanceBetween(game.state.where, HOME);
    };

    expect(distanceIn(true) / distanceIn(false)).toBeCloseTo(13 / 7, 1);
  });

  it('follows the joystick, which cancels the trip, and stops when it is released', async () => {
    const world = await open();
    world.goTo(schoolDoor);
    play(world, 0.2);
    world.steer({ x: -1, z: 0 });
    const { x } = game.state.where;
    play(world, 0.3);
    const steered = game.state.where;
    world.steer(null);
    play(world, 5);

    expect(steered.x).toBeLessThan(x - 2);
    expect(game.state.where).toBe(steered);
    expect(events).toEqual([]);
  });

  it('sends the player to the building that was tapped', async () => {
    const world = await open();
    tap(world.project({ area: 'town', x: school.at.x, z: school.at.z }, 1));
    expect(events).toEqual([{ type: 'tapped', target: { kind: 'place', id: 'school' } }]);

    play(world, 9);
    expect(events[1]).toEqual({ type: 'arrived', target: { kind: 'place', id: 'school' } });
  });

  it('lets a listener stop the trip of a tap', async () => {
    const world = await open();
    const { where } = world.status;
    world.on(({ type }) => {
      if (type === 'tapped') world.goTo(world.status.where);
    });
    tap(world.project({ area: 'town', x: school.at.x, z: school.at.z }, 1));
    play(world, 2);

    expect(distanceBetween(world.status.where, where)).toBeLessThan(0.5);
    expect(events).toEqual([{ type: 'tapped', target: { kind: 'place', id: 'school' } }]);
  });

  it('moves on a tap on the road only when asked to', async () => {
    const goal: Spot = { area: 'town', x: -16, z: 0.6 };
    const mouse = await open();
    tap(mouse.project(goal, 0));
    play(mouse, 3);
    expect(distanceBetween(game.state.where, goal)).toBeLessThan(0.5);
    mouse.dispose();

    const touch = await open({ movesOnRoadTap: false });
    const { where } = game.state;
    tap(touch.project(HOME, 0));
    play(touch, 1);
    expect(game.state.where).toBe(where);
    expect(events).toEqual([]);
  });

  it('jumps to the position of a game continued from elsewhere, and to a safe spot when that is not walkable', async () => {
    const world = await open();
    const place = (where: Spot) => {
      game.change((state) => ({ ...state, where }));
      world.frame(FRAME);
      return world.status.where;
    };
    const before = camera.position.x;

    expect(place({ area: 'town', x: 20, z: 0.6 })).toMatchObject({ x: 20 });
    expect(camera.position.x - before).toBeGreaterThan(30);
    expect(place({ area: 'town', x: 500, z: 0 })).toEqual(HOME);
    expect(place({ area: 'moon', x: 20, z: 0.6 })).toEqual(HOME);
  });

  it('projects a point of the city on the canvas and says when it is out of sight', async () => {
    const world = await open();
    const near = world.project(HOME, 1);
    const above = world.project(HOME, 4);

    expect(near.left).toBeCloseTo(720, 0);
    expect(near.visible).toBe(true);
    expect(above.top).toBeLessThan(near.top);
    expect(world.project({ area: 'town', x: 50, z: 0 }, 1).visible).toBe(false);
    expect(new Vector3(HOME.x, 1, HOME.z).project(camera).x).toBeCloseTo(0);
  });

  it('lowers the quality one step at a time when the frames are slow', async () => {
    const world = await open();
    const steps = [world.status.quality];
    for (let count = 0; count < 5; count++) {
      play(world, 3.3, 50);
      steps.push(world.status.quality);
    }

    expect(steps.map(({ shadows, pixelRatio, trees, outlines }) => [shadows, pixelRatio, trees, outlines])).toEqual([
      ['static', 2, 95, 'all'],
      ['drawn', 2, 95, 'all'],
      ['drawn', 1, 95, 'all'],
      ['drawn', 1, 30, 'all'],
      ['drawn', 1, 30, 'near'],
      expect.anything(),
    ]);
    expect(stage.resize).toHaveBeenLastCalledWith(1440, 900, 1);
    expect(stage.refreshShadows).toHaveBeenCalled();
  });

  it('lets the player through where a lower quality no longer draws a plant', async () => {
    const world = await open();
    const hidden = listHiddenPlants(openPieces(catalog, []), { trees: 30 });
    const area = buildCityArea(catalog, [], {});
    const plant = catalog.pieces.town.nodes.find(
      ({ id, x, z, block }) =>
        block &&
        hidden.includes(id) &&
        isWayClear(area, { x: x - 3, z }, { x: x + 3, z }) &&
        area.obstacles.filter((obstacle) => distanceBetween(obstacle, { x, z }) < 5).length === 1,
    )!;
    const crossPlant = () => {
      game.change((state) => ({ ...state, where: { area: 'town', x: plant.x - 3, z: plant.z } }));
      world.steer({ x: 1, z: 0 });
      let detour = 0;
      while (game.state.where.x < plant.x + 2) {
        world.frame(FRAME);
        detour = Math.max(detour, Math.abs(game.state.where.z - plant.z));
      }
      world.steer(null);
      return detour;
    };

    expect(crossPlant()).toBeGreaterThan(1);
    for (let count = 0; count < 3; count++) play(world, 3.3, 50);
    expect(world.status.quality.trees).toBe(30);
    expect(crossPlant()).toBeCloseTo(0);
  });

  it('keeps the decorations still and the camera on the player in a calm game', async () => {
    const world = await open();
    const tilts = () => {
      const found: number[] = [];
      scene.traverse(({ children, rotation }) => {
        if (children.length > 0) found.push(rotation.z);
      });
      return found;
    };
    game.change((state) => ({ ...state, settings: { ...state.settings, calm: true } }));
    world.frame(FRAME);
    const still = tilts();
    play(world, 1);
    expect(tilts()).toEqual(still);

    world.steer({ x: 1, z: 0 });
    play(world, 0.2);
    expect(camera.position.x).toBeCloseTo(game.state.where.x);
    game.change((state) => ({ ...state, settings: { ...state.settings, calm: false } }));
    play(world, 0.2);
    expect(camera.position.x).toBeLessThan(game.state.where.x - 0.5);
    expect(tilts()).not.toEqual(still);
  });

  it('keeps the flame of the broken lantern full and steady in a calm game, also when that is asked while it blinks', async () => {
    game.change((state) => ({ ...state, unrolled: ['wood'], time: 'night' }));
    const world = await open();
    const flameSize = () => {
      let size = 0;
      scene.traverse(({ position, scale }) => {
        if (position.y === LANTERN_FLAME[1]) size = scale.x;
      });
      return size;
    };
    play(world, 1.5);
    expect(flameSize()).toBeGreaterThan(0);
    expect(flameSize()).toBeLessThan(0.8);

    game.change((state) => ({ ...state, settings: { ...state.settings, calm: true } }));
    world.frame(FRAME);
    expect(flameSize()).toBeCloseTo(1);
    play(world, 1.5);
    expect(flameSize()).toBeCloseTo(1);
  });

  it('drives the cars of a calm game at the same speed whatever the frame rate', async () => {
    const carsAfterSecond = async (calm: boolean, milliseconds: number) => {
      const world = await open();
      game.change((state) => ({ ...state, settings: { ...state.settings, calm } }));
      play(world, 1, milliseconds);
      const cars = scene.children.flatMap(({ children }) => children).filter(({ position }) => position.y === CAR_HEIGHT);
      const places = cars.flatMap(({ position: { x, z } }) => [x, z]);
      world.dispose();
      return places;
    };
    const smooth = await carsAfterSecond(false, 10);
    expect(smooth).toHaveLength(4);

    for (const milliseconds of [10, 50]) {
      const calm = await carsAfterSecond(true, milliseconds);
      calm.forEach((place, index) => expect(place).toBeCloseTo(smooth[index], 5));
    }
  });

  it('takes the look of the game at the start and follows the time of day', async () => {
    const skyColor = () => (scene.background as Color).getHexString();
    game.change((state) => ({ ...state, time: 'night' }));
    const world = await open();
    expect(skyColor()).toBe('27305f');

    progress.length = 0;
    game.change((state) => ({ ...state, time: 'day' }));
    world.frame(FRAME);
    expect(skyColor()).toBe('bfe6ee');
    expect(progress).toEqual([]);
  });

  it('shows the change of a step as soon as it is done, before its chapter ends', async () => {
    const source = threeStoriesCatalog();
    source.stories.nilo.chapters[0].steps = [{ ...talkStep('nilo'), changes: [{ node: 'bench-1', variant: 'hidden' }] }, useStep('home-plant')];
    game = createGame(source, new FakeStorage(), () => new Date(2026, 5, 1));
    game.change((state) => ({ ...state, where: { area: 'town', x: 0, z: 6 } }));
    game.story({ type: 'start', story: 'nilo' });
    const world = await open();
    const withBench = countMeshes();

    game.story({ type: 'talk', story: 'nilo', resident: 'nilo' });
    world.frame(FRAME);

    expect(game.state.stories.nilo).toMatchObject({ done: [], step: 'use-home-plant' });
    expect(countMeshes()).toBeLessThan(withBench);
  });

  it('keeps the look put by hand until the stories, the time or the date change', async () => {
    const skyColor = () => (scene.background as Color).getHexString();
    const world = await open();
    world.applyLook({ ...BASE_LOOK, light: { ...BASE_LOOK.light, sky: '#123456' } });
    game.change((state) => ({ ...state, riding: !state.riding }));
    world.frame(FRAME);
    expect(skyColor()).toBe('123456');

    game.change((state) => ({ ...state, time: 'night' }));
    world.frame(FRAME);
    expect(skyColor()).toBe('27305f');
  });

  describe('with the picture of the home', () => {
    const inHome: Spot = { area: 'home', x: -1, z: 5 };
    const roomViews = () => vi.mocked(createPlaceView).mock.results.map(({ value }) => value as PlaceView);

    async function openAtHome(): Promise<World> {
      game.change((state) => ({ ...state, where: inHome }));
      const world = await open();
      play(world, 2);
      return world;
    }

    it('redraws the room picture when the saved picture changes', async () => {
      const world = await openAtHome();
      const [before] = roomViews();
      const close = vi.spyOn(before, 'close');
      const meshes = countMeshes();

      game.change((state) => ({ ...state, picture: 'beach' }));
      play(world, 0.1);

      expect(close).toHaveBeenCalledOnce();
      expect(before.root.parent).toBeNull();
      expect(roomViews()).toHaveLength(2);
      expect(vi.mocked(createPlaceView).mock.lastCall![3]).toBe('beach');
      expect(roomViews()[1].root.parent).toBe(scene);
      expect(countMeshes()).toBe(meshes);
    });

    it('keeps the player where it stands when the picture changes', async () => {
      const world = await openAtHome();
      const avatar = vi.mocked(createAvatar).mock.results.at(-1)!.value as Avatar;
      const standing = avatar.root.position.clone();
      const seenFrom = camera.position.clone();

      game.change((state) => ({ ...state, picture: 'city' }));
      play(world, 0.1);

      expect(game.state.where).toEqual(inHome);
      expect(world.status.view).toBe('room');
      expect(avatar.root.position).toEqual(standing);
      expect(avatar.root.visible).toBe(true);
      expect(camera.position.distanceTo(seenFrom)).toBeLessThan(0.01);
    });
  });

  describe('on the character screen', () => {
    const SCREEN_LOOK: AvatarLook = { ...DEFAULT_LOOK, top: '#6a48b8', skin: '#6b3f2a' };
    const OTHER_LOOK: AvatarLook = { ...DEFAULT_LOOK, hairStyle: 'long', bottomShape: 'skirt', bottom: '#ffffff' };
    const SAVED_LOOK: AvatarLook = { ...DEFAULT_LOOK, top: '#16918d' };

    function watchAvatar() {
      const avatar = vi.mocked(createAvatar).mock.results.at(-1)!.value as Avatar;
      return { avatar, setLook: vi.spyOn(avatar, 'setLook'), setStill: vi.spyOn(avatar, 'setStill') };
    }

    function colorsOf(avatar: Avatar): Set<string> {
      const colors = new Set<string>();
      avatar.root.traverse((node) => {
        const attribute = node instanceof Mesh ? node.geometry.getAttribute('color') : null;
        for (let index = 0; attribute && index < attribute.count; index++) colors.add(`#${new Color().fromBufferAttribute(attribute, index).getHexString()}`);
      });
      return colors;
    }

    it('shows the player in a close-up with the look it is given, and gives back the view, the pose and the look of the game without building anything again', async () => {
      const world = await open();
      const { setLook, setStill } = watchAvatar();
      const { length: progressBefore } = progress;
      const preparedBefore = stage.prepare.mock.calls.length;
      const avatarsBefore = vi.mocked(createAvatar).mock.calls.length;

      world.previewPlayer(SCREEN_LOOK);
      world.previewPlayer(OTHER_LOOK);
      world.frame(FRAME);

      expect(world.status.view).toBe('creator');
      expect(setLook.mock.calls).toEqual([[SCREEN_LOOK], [OTHER_LOOK]]);
      expect(setStill).toHaveBeenLastCalledWith(true);

      world.previewPlayer(null);
      world.frame(FRAME);

      expect(world.status.view).toBe('city');
      expect(setStill).toHaveBeenLastCalledWith(false);
      expect(setLook).toHaveBeenLastCalledWith(DEFAULT_LOOK);
      expect(progress).toHaveLength(progressBefore);
      expect(stage.prepare).toHaveBeenCalledTimes(preparedBefore);
      expect(createAvatar).toHaveBeenCalledTimes(avatarsBefore);
    });

    it('does nothing when the preview is ended without having begun, and does not redraw a look it already shows', async () => {
      const world = await open();
      const { setLook, setStill } = watchAvatar();

      world.previewPlayer(null);
      world.previewPlayer(DEFAULT_LOOK);
      world.previewPlayer(DEFAULT_LOOK);

      expect(setLook).not.toHaveBeenCalled();
      expect(setStill).toHaveBeenCalledTimes(2);
    });

    it('turns the player in the close-up while the preview lasts, keeps the turn through a change of look, and starts from the front the next time', async () => {
      const world = await open();
      const [figure] = watchAvatar().avatar.root.children;

      world.turnPreview(1);
      expect(figure.rotation.y).toBe(0);

      world.previewPlayer(SCREEN_LOOK);
      world.turnPreview(1);
      world.previewPlayer(OTHER_LOOK);
      expect(figure.rotation.y).toBe(1);

      world.previewPlayer(null);
      world.turnPreview(2);
      expect(figure.rotation.y).toBe(1);

      world.previewPlayer(SCREEN_LOOK);
      expect(figure.rotation.y).toBe(0);
    });

    it('goes back to the view of the room it was in', async () => {
      game.change((state) => ({ ...state, where: parkEntry }));
      const world = await open();
      expect(world.status.view).toBe('room');

      world.previewPlayer(SCREEN_LOOK);
      expect(world.status.view).toBe('creator');
      world.previewPlayer(null);
      expect(world.status.view).toBe('room');
    });

    it('keeps the player still and the taps idle meanwhile, and lets them walk again afterwards', async () => {
      const world = await open();
      world.previewPlayer(SCREEN_LOOK);
      world.steer({ x: 1, z: 0 });
      world.goTo(schoolDoor);
      play(world, 0.5);

      expect(game.state.where).toEqual(HOME);
      expect(world.status.isTravelling).toBe(false);

      world.previewPlayer(null);
      play(world, 0.5);
      expect(game.state.where.x).toBeGreaterThan(HOME.x + 1);
    });

    it('draws the new look of the player at the next frame, once, and only after the preview when one is on', async () => {
      const world = await open();
      const { avatar, setLook } = watchAvatar();

      game.change((state) => ({ ...state, player: { name: 'Anna', look: SAVED_LOOK } }));
      play(world, 0.1);
      expect(setLook.mock.calls).toEqual([[SAVED_LOOK]]);
      expect(colorsOf(avatar)).toContain('#16918d');
      expect(colorsOf(avatar)).not.toContain(DEFAULT_LOOK.top);

      world.previewPlayer(SCREEN_LOOK);
      game.change((state) => ({ ...state, player: { name: 'Anna', look: { ...SAVED_LOOK, top: '#ffc629' } } }));
      play(world, 0.1);
      expect(colorsOf(avatar)).toContain('#6a48b8');
      expect(colorsOf(avatar)).not.toContain('#ffc629');

      world.previewPlayer(null);
      expect(colorsOf(avatar)).toContain('#ffc629');
      expect(colorsOf(avatar)).not.toContain('#6a48b8');
    });
  });

  it('opens the way and draws the shadows again when a look hides a solid node', async () => {
    const { source, lamp } = catalogHidingLamp('winter');
    game = createGame(source, new FakeStorage(), () => new Date(2026, 5, 1));
    const world = await open();
    const crossLamp = () => {
      game.change((state) => ({ ...state, where: { area: 'town', x: lamp.x - 2, z: lamp.z } }));
      world.steer({ x: 1, z: 0 });
      let detour = 0;
      for (let count = 0; count < 60 && game.state.where.x < lamp.x + 1; count++) {
        world.frame(FRAME);
        detour = Math.max(detour, Math.abs(game.state.where.z - lamp.z));
      }
      world.steer(null);
      return detour;
    };
    expect(crossLamp()).toBeGreaterThan(0.5);

    stage.refreshShadows.mockClear();
    world.applyLook({ ...BASE_LOOK, variants: { [lamp.id]: 'hidden' } });
    expect(stage.refreshShadows).toHaveBeenCalledOnce();
    expect(crossLamp()).toBeCloseTo(0);
  });

  it('moves the player out of an obstacle that appears on them, and lets them go on', async () => {
    const { source, lamp } = catalogHidingLamp('winter');
    game = createGame(source, new FakeStorage(), () => new Date(2026, 5, 1));
    const world = await open();
    world.applyLook({ ...BASE_LOOK, variants: { [lamp.id]: 'hidden' } });
    const covered: Spot = { area: 'town', x: lamp.x, z: lamp.z };
    game.change((state) => ({ ...state, where: covered }));
    expect(world.status.where).toEqual(covered);

    world.applyLook(BASE_LOOK);
    const { where } = world.status;
    expect(distanceBetween(where, lamp)).toBeGreaterThan(0.6);
    expect(distanceBetween(where, lamp)).toBeLessThan(3);
    expect(game.state.where).toEqual(where);

    world.goTo(schoolDoor);
    play(world, 20);
    expect(distanceBetween(world.status.where, schoolDoor)).toBeLessThan(0.5);
  });

  it('follows the date of the game at midnight, without the loading screen when the crowns stay the same', async () => {
    const { source } = catalogHidingLamp('summer');
    let today = new Date(2026, 5, 20, 23, 59);
    game = createGame(source, new FakeStorage(), () => today);
    const world = await open();
    const before = countMeshes();

    today = new Date(2026, 5, 21);
    world.frame(FRAME);
    expect(countMeshes()).toBeLessThan(before);
    expect(world.status.isReady).toBe(true);
  });

  it('keeps the guests of the last step in the scene while they are held, also after a lost graphics context, but out of what can be visited', async () => {
    const guest: Spot = { area: 'town', x: -20, z: 3 };
    const party = withSteps(loadCatalog(), [{ ...talkStep('nilo'), cast: [{ resident: 'nilo', at: guest }] }]);
    game = createGame(party.catalog, new FakeStorage(), () => new Date(2026, 5, 1));
    game.change(() => ({ ...party.state, where: HOME }));
    const world = await open();
    const withGuest = countMeshes();

    game.story({ type: 'talk', story: 'story-talk-nilo', resident: 'nilo' });
    world.holdCast(true);
    world.frame(FRAME);
    expect(countMeshes()).toBe(withGuest);
    expect(world.visitables.some(({ id, front }) => id === 'nilo' && front.area === 'town')).toBe(false);

    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    await settle();
    world.frame(FRAME);
    expect(countMeshes()).toBe(withGuest);

    world.holdCast(false);
    expect(countMeshes()).toBeLessThan(withGuest);
  });

  it('comes back from a lost graphics context with the night and the hidden node in force', async () => {
    const { source } = catalogHidingLamp('summer');
    let today = new Date(2026, 5, 20);
    game = createGame(source, new FakeStorage(), () => today);
    const world = await open();
    const before = countMeshes();

    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    today = new Date(2026, 5, 21);
    game.change((state) => ({ ...state, time: 'night' }));
    world.frame(FRAME);
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    await settle();
    world.frame(FRAME);
    expect((scene.background as Color).getHexString()).toBe('27305f');
    expect(countMeshes()).toBeLessThan(before);
  });

  it('builds the city again, with the player where it was, when the date brings another crown', async () => {
    let today = new Date(2026, 11, 20, 23, 59);
    game = createGame(catalog, new FakeStorage(), () => today);
    const world = await open();
    const { where } = world.status;
    progress.length = 0;

    today = new Date(2026, 11, 21);
    world.frame(FRAME);
    expect(world.status.isReady).toBe(false);
    expect(progress[0]).toEqual([0, 1]);

    await settle();
    world.frame(FRAME);
    expect(reachedTotal()).toHaveLength(1);
    expect(world.status.where).toBe(where);
    expect(world.status.isReady).toBe(true);
  });

  it('starts again from the loading screen after a lost graphics context, with the player where it was', async () => {
    const world = await open();
    world.steer({ x: 1, z: 0 });
    play(world, 0.5);
    world.steer(null);
    const { where } = world.status;
    progress.length = 0;

    const lost = new Event('webglcontextlost', { cancelable: true });
    canvas.dispatchEvent(lost);
    stage.draw.mockClear();
    world.frame(FRAME);

    expect(lost.defaultPrevented).toBe(true);
    expect(world.status.isReady).toBe(false);
    expect(progress).toEqual([[0, 1]]);
    expect(stage.draw).not.toHaveBeenCalled();

    canvas.dispatchEvent(new Event('webglcontextrestored'));
    await settle();
    world.frame(FRAME);

    expect(reachedTotal()).toHaveLength(1);
    expect(stage.draw).toHaveBeenCalledOnce();
    expect(world.status.where).toBe(where);
  });

  it('opens also when the context is lost while loading, even if the interrupted drawing never ends', async () => {
    stage.prepare.mockImplementationOnce(() => {
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      setTimeout(() => canvas.dispatchEvent(new Event('webglcontextrestored')));
      return new Promise(() => {});
    });

    const world = await open();

    expect(world.status.isReady).toBe(true);
    expect(reachedTotal()).toHaveLength(1);
  });

  it('waits for the context to come back when a step breaks because the context was lost', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    const world = await open();
    const loseAndBreak = async () => {
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      throw new Error('lost');
    };
    stage.prepare.mockImplementationOnce(loseAndBreak);
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    await whileRunning(vi.waitFor(() => expect(stage.prepare).toHaveBeenCalledTimes(2), { timeout: WORLD_WAIT_TIMEOUT_MS }));
    await whileRunning(new Promise((resolve) => setTimeout(resolve)));

    expect(events).toEqual([]);
    expect(report).not.toHaveBeenCalled();
    canvas.dispatchEvent(new Event('webglcontextrestored'));
    await settle();
    expect(world.status.isReady).toBe(true);
    report.mockRestore();
  });

  it('says so when the city cannot be built again after a lost graphics context', async () => {
    const report = vi.spyOn(console, 'error').mockImplementation(() => {});
    const world = await open();
    stage.prepare.mockRejectedValueOnce(new Error('broken'));

    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    canvas.dispatchEvent(new Event('webglcontextrestored'));

    await whileRunning(vi.waitFor(() => expect(events).toEqual([{ type: 'failed' }]), { timeout: WORLD_WAIT_TIMEOUT_MS }));
    expect(world.status.isReady).toBe(false);
    report.mockRestore();
  });

  it('frees everything and stops listening', async () => {
    const world = await open();
    const released = vi.fn();
    const signs = await whileRunning(Promise.all(vi.mocked(createSignTexture).mock.results.map(({ value }) => value as Promise<Texture>)));
    const signsReleased = signs.map((sign) => vi.spyOn(sign, 'dispose'));
    scene.traverse((node) => {
      if (node instanceof Mesh) node.geometry.addEventListener('dispose', released);
    });
    world.dispose();
    worlds.length = 0;
    const drawn = stage.draw.mock.calls.length;

    tap({ left: 720, top: 450 });
    world.frame(FRAME);
    game.change((state) => ({ ...state, where: { ...HOME, x: 20 } }));

    expect(released.mock.calls.length).toBeGreaterThan(30);
    expect(signs.length).toBeGreaterThan(5);
    for (const release of signsReleased) expect(release).toHaveBeenCalled();
    expect(scene.children).toHaveLength(0);
    expect(stage.dispose).toHaveBeenCalledOnce();
    expect(stage.draw).toHaveBeenCalledTimes(drawn);
    expect(events).toEqual([]);
  });

  describe('a place to enter', () => {
    const PASSAGE = 0.5;
    const OPENING = 1.5;
    const setCalm = (calm: boolean) => game.change((state) => ({ ...state, settings: { ...state.settings, calm } }));
    const startAt = (where: Spot) => game.change((state) => ({ ...state, where }));
    const curtains = () => events.flatMap((event) => (event.type === 'curtain' ? [event.isClosed] : []));
    const arrivals = () => events.filter(({ type }) => type === 'arrived');

    function playSteps(...steps: Step[]) {
      const { catalog: source, state } = withSteps(catalog, steps);
      game = createGame(source, new FakeStorage(), () => new Date(2026, 5, 1));
      game.change((current) => ({ ...current, stories: state.stories }));
    }

    async function openInPark(): Promise<World> {
      startAt(parkEntry);
      return open();
    }

    it('is entered behind the curtain, and then opens before the player can move', async () => {
      const world = await open();
      world.enter('park');
      play(world, 0.2);
      expect(curtains()).toEqual([true]);
      expect(game.state.where).toEqual(HOME);

      play(world, PASSAGE - 0.2);
      expect(curtains()).toEqual([true, false]);
      expect(game.state.where).toEqual(parkEntry);
      expect(world.status.view).toBe('room');

      world.steer({ x: 0, z: -1 });
      play(world, 0.2);
      expect(game.state.where).toEqual(parkEntry);
      play(world, OPENING);
      expect(game.state.where.z).toBeLessThan(parkEntry.z);
    });

    it('is entered and left at once, without a curtain, in a calm game', async () => {
      setCalm(true);
      const world = await open();
      world.enter('park');
      expect(world.status.where).toEqual(parkEntry);
      world.steer({ x: 0, z: -1 });
      play(world, 0.1);
      expect(world.status.where.z).toBeLessThan(parkEntry.z);

      world.leave();
      expect(world.status.where).toEqual(parkFront);
      expect(world.status.view).toBe('city');
      expect(curtains()).toEqual([]);
    });

    it('cannot be entered when it has no room, and cannot be left from the city', async () => {
      const world = await open();
      world.enter('bakery');
      world.enter('nowhere');
      world.leave();
      play(world, PASSAGE);

      expect(game.state.where).toEqual(HOME);
      expect(curtains()).toEqual([]);
    });

    it('puts the player back in front of its door', async () => {
      const world = await openInPark();
      world.leave();
      play(world, PASSAGE);

      expect(game.state.where).toEqual(parkFront);
      expect(world.status.view).toBe('city');
    });

    it('is left also by walking on the doormat', async () => {
      const world = await openInPark();
      world.goTo(exitOf(park));
      play(world, 2);

      expect(game.state.where).toEqual(parkFront);
      expect(curtains()).toEqual([true, false]);
    });

    it.each([
      ['the left', { x: -1, z: 0 }],
      ['the right', { x: 1, z: 0 }],
      ['the back', { x: 0, z: -1 }],
    ])('is not left by riding for a second towards %s from the entry', async (_, direction) => {
      const world = await openInPark();
      world.steer(direction);
      play(world, 1);

      expect(world.status).toMatchObject({ where: { area: 'park' }, view: 'room' });
      expect(distanceBetween(game.state.where, parkEntry)).toBeGreaterThan(4);
      expect(curtains()).toEqual([]);
    });

    it('frees the player of a save made where the fountain now stands', async () => {
      const inOldPark: Spot = { area: 'park', x: 6.8, z: 7 };
      const { x, z, block } = park.interior!.nodes.find(({ id }) => id === 'fountain')!;
      startAt(inOldPark);
      const world = await open();

      expect(world.status.where.area).toBe('park');
      expect(distanceBetween(inOldPark, { x, z })).toBeLessThan((block as { radius: number }).radius);
      expect(distanceBetween(world.status.where, { x, z })).toBeGreaterThan(2.2);
      expect(distanceBetween(world.status.where, inOldPark)).toBeLessThan(2);
      expect(game.state.where).toEqual(world.status.where);
    });

    it('starts again from there after a reload, already open', async () => {
      const world = await openInPark();
      expect(world.status).toMatchObject({ where: parkEntry, view: 'room', isReady: true });
      expect(game.state.where).toEqual(parkEntry);
      expect(world.project(parkEntry, 0).visible).toBe(true);
      expect(world.project(HOME, 0).visible).toBe(false);

      world.steer({ x: 0, z: -1 });
      play(world, 0.2);
      expect(game.state.where.z).toBeLessThan(parkEntry.z);
    });

    it.each(['moon', 'bakery', 'closed'])('starts from the city, and saves it, when the save is in "%s"', async (area) => {
      const closed = { ...park, id: 'closed', opens: { cityLevel: 1 } };
      game = createGame({ ...catalog, places: { ...catalog.places, closed } }, new FakeStorage(), () => new Date(2026, 5, 1));
      startAt({ area, x: 0, z: 8 });
      const world = await open();
      expect(world.status).toMatchObject({ where: HOME, view: 'city' });
      expect(game.state.where).toEqual(HOME);

      startAt(schoolDoor);
      startAt({ area, x: 0, z: 8 });
      expect(world.status.where).toEqual(HOME);
      expect(game.state.where).toEqual(HOME);
    });

    it('draws the shadows again when the room or its look changes', async () => {
      const world = await openInPark();
      stage.refreshShadows.mockClear();
      world.applyLook({ ...BASE_LOOK, variants: { freezer: 'hidden' } });
      expect(stage.refreshShadows).toHaveBeenCalled();

      setCalm(true);
      stage.refreshShadows.mockClear();
      world.leave();
      expect(stage.refreshShadows).toHaveBeenCalled();
    });

    it('shows from the tower which pieces of the city are open', async () => {
      const atTheTower = playUntil(catalog, game.state, { story: 'teo', chapter: 'teo-2' });
      game.change(() => ({ ...atTheTower, where: { area: 'tower', ...catalog.places.tower.interior!.entry } }));
      const world = await open();

      const [place, , pieces] = vi.mocked(createPlaceView).mock.lastCall!;
      expect(world.status.view).toBe('room');
      expect(place.id).toBe('tower');
      expect(pieces!.map(({ piece, status }) => [piece, status])).toEqual(Object.keys(catalog.pieces).map((piece) => [piece, piece === 'beach' ? 'locked' : 'open']));
    });

    it('sends the player to the resident that was tapped', async () => {
      const world = await openInPark();
      const { at } = catalog.residents.nilo;
      tap(world.project(at, 1.5));
      play(world, 4);

      const nilo = { kind: 'resident', id: 'nilo' };
      expect(events).toEqual([
        { type: 'tapped', target: nilo },
        { type: 'arrived', target: nilo },
      ]);
    });

    it('hides the city and draws what is in the room, and the opposite outside', async () => {
      const world = await openInPark();
      const inPark = countMeshes();
      const isCityVisible = () => scene.children.filter(({ visible }) => !visible).length === 0;
      expect(isCityVisible()).toBe(false);

      setCalm(true);
      world.leave();
      expect(isCityVisible()).toBe(true);
      expect(countMeshes()).toBeLessThan(inPark);
    });

    it('is reached from far away through its door, and the trip goes on inside', async () => {
      const world = await open();
      const { front } = world.visitables.find(({ id }) => id === 'nilo')!;
      startAt(parkFront);
      world.travelTo(front);
      play(world, 8);
      expect(distanceBetween(game.state.where, front)).toBeLessThan(0.5);
      expect(game.state.where.area).toBe('park');
      expect(arrivals()).toEqual([{ type: 'arrived', target: { kind: 'resident', id: 'nilo' } }]);

      world.travelTo(schoolDoor);
      play(world, 20);
      expect(distanceBetween(game.state.where, schoolDoor)).toBeLessThan(0.5);
      expect(arrivals()).toHaveLength(2);
    });

    it.each([
      ['on the same ground', () => ({ ...schoolDoor })],
      ['through a door', () => ({ ...parkEntry })],
    ])('says that a trip %s has ended, with the spot it was given', async (_, spotOf) => {
      const spot = spotOf();
      const world = await open();
      startAt(parkFront);
      world.travelTo(spot);
      play(world, 25);

      const ends = events.flatMap((event) => (event.type === 'travelled' ? [event.spot] : []));
      expect(ends).toHaveLength(1);
      expect(ends[0]).toBe(spot);
    });

    it('knows that a trip is on, also behind the curtain, until it ends or the player leaves it', async () => {
      const world = await open();
      startAt(parkFront);
      expect(world.status.isTravelling).toBe(false);
      world.travelTo({ ...parkEntry });
      const whenClosed: boolean[] = [];
      world.on(({ type }) => {
        if (type === 'curtain') whenClosed.push(world.status.isTravelling);
      });
      play(world, 25);
      expect(whenClosed[0]).toBe(true);
      expect(world.status.isTravelling).toBe(false);

      world.travelTo(schoolDoor);
      expect(world.status.isTravelling).toBe(true);
      world.goTo(world.status.where);
      expect(world.status.isTravelling).toBe(false);
    });

    it('says nothing of a trip that the player has left', async () => {
      const world = await open();
      startAt(parkFront);
      world.travelTo(schoolDoor);
      play(world, 0.1);
      world.goTo(parkFront);
      play(world, 25);
      world.travelTo(schoolDoor);
      play(world, 0.1);
      world.steer({ x: 1, z: 0 });
      play(world, 0.1);
      world.steer(null);
      play(world, 5);

      expect(events.some(({ type }) => type === 'travelled')).toBe(false);
    });

    it('lets a trip asked behind the curtain go on after it', async () => {
      const world = await open();
      startAt(parkFront);
      world.enter('park');
      play(world, 0.1);
      world.travelTo(schoolDoor);
      play(world, 25);

      expect(distanceBetween(game.state.where, schoolDoor)).toBeLessThan(0.5);
      expect(curtains()).toEqual([true, false, true, false]);
    });

    it.each([false, true])('lets a trip to the city start from the doormat, calm %s', async (calm) => {
      setCalm(calm);
      startAt(exitOf(park));
      const world = await open();
      world.travelTo(schoolDoor);
      play(world, 20);

      expect(distanceBetween(game.state.where, schoolDoor)).toBeLessThan(0.5);
    });

    it('is not reached any more when the player steers on the way', async () => {
      const world = await open();
      startAt({ ...parkFront, x: parkFront.x - 6 });
      world.travelTo(parkEntry);
      play(world, 0.1);
      world.steer({ x: -1, z: 0 });
      play(world, 0.1);
      world.steer(null);
      play(world, 5);

      expect(game.state.where.area).not.toBe('park');
    });

    it('lets go of the passage when the position comes from elsewhere', async () => {
      const world = await open();
      world.enter('park');
      play(world, 0.1);
      startAt(schoolDoor);
      play(world, 1);

      expect(curtains()).toEqual([true, false]);
      expect(game.state.where).toEqual(schoolDoor);
    });

    it('offers what the steps in progress need, and says so when that changes', async () => {
      playSteps(talkStep('baker'), findStep('spoon', { area: 'park', x: -5, z: 8.5 }), useStep('freezer'));
      const world = await open();
      const needed = () => world.visitables.filter(({ isNeeded }) => isNeeded).map(({ id }) => id);
      expect(needed().sort()).toEqual(['baker', 'freezer', 'spoon']);

      events.length = 0;
      game.change((state) => ({ ...state, stories: {} }));
      world.frame(FRAME);
      expect(needed()).toEqual([]);
      expect(world.visitables.some(({ id }) => id === 'baker')).toBe(false);
      expect(events).toEqual([{ type: 'changed' }]);
    });
  });

  describe('the home with a balcony', () => {
    const CLIMB = 3;
    const { home } = catalog.places;
    const homeFront = visitPlace(home).front;
    const inRoom: Spot = { area: 'home', x: 3, z: 6 };
    const { front: foot, landing: top } = passageTo('home-balcony', inRoom, catalog)!;
    const setCalm = (calm: boolean) => game.change((state) => ({ ...state, settings: { ...state.settings, calm } }));
    const startAt = (where: Spot) => game.change((state) => ({ ...state, where }));
    const curtains = () => events.flatMap((event) => (event.type === 'curtain' ? [event.isClosed] : []));
    const arrivals = () => events.filter(({ type }) => type === 'arrived');

    async function openAt(where: Spot): Promise<World> {
      startAt(where);
      return open();
    }

    async function openHalfway(): Promise<World> {
      const world = await openAt(foot);
      world.enter('home-balcony');
      play(world, 0.6);
      expect(world.status).toMatchObject({ where: foot, view: 'balcony' });
      return world;
    }

    it('is climbed without a curtain, and the spot is saved only at the top', async () => {
      const world = await openHalfway();
      play(world, CLIMB);

      expect(game.state.where).toEqual(top);
      expect(world.status).toMatchObject({ where: top, view: 'balcony' });
      world.enter('home');
      play(world, CLIMB);
      expect(game.state.where).toEqual(foot);
      expect(world.status.view).toBe('room');
      expect(curtains()).toEqual([]);
    });

    it('is climbed at once in a calm game', async () => {
      setCalm(true);
      const world = await openAt(foot);
      world.enter('home-balcony');
      expect(world.status).toMatchObject({ where: top, view: 'balcony' });
      world.enter('home');
      expect(world.status).toMatchObject({ where: foot, view: 'room' });
    });

    it('ends the climb whatever is asked meanwhile', async () => {
      const world = await openHalfway();
      world.enter('home-balcony');
      world.enter('home');
      world.leave();
      tap(world.project({ area: 'home', x: 2.9, z: -0.5 }, 2));
      world.steer({ x: -1, z: 0 });
      play(world, 0.1);
      world.steer(null);
      play(world, CLIMB);

      expect(game.state.where).toEqual(top);
      expect(events.filter(({ type }) => type !== 'changed')).toEqual([]);
    });

    it('goes on climbing when the look changes', async () => {
      const world = await openHalfway();
      game.change((state) => ({ ...state, time: 'night' }));
      play(world, CLIMB);

      expect(game.state.where).toEqual(top);
      expect(world.status.view).toBe('balcony');
    });

    it('ends the climb after a lost graphics context', async () => {
      const world = await openHalfway();
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      play(world, 0.5);
      expect(world.status.isReady).toBe(false);
      canvas.dispatchEvent(new Event('webglcontextrestored'));
      await settle();
      play(world, CLIMB);

      expect(world.status).toMatchObject({ where: top, view: 'balcony' });
    });

    it('lets go of the climb when the position comes from elsewhere', async () => {
      const world = await openHalfway();
      startAt(HOME);
      play(world, CLIMB);

      expect(world.status).toMatchObject({ where: HOME, view: 'city' });
      expect(curtains()).toEqual([]);
    });

    it('starts again on the balcony after a reload, where the player can walk', async () => {
      const world = await openAt({ area: 'home-balcony', x: 0, z: -1.2 });
      expect(world.status).toMatchObject({ where: { area: 'home-balcony', x: 0, z: -1.2 }, view: 'balcony' });
      world.steer({ x: -1, z: 0 });
      play(world, 5);

      expect(game.state.where).toEqual({ area: 'home-balcony', x: expect.closeTo(-6.6), z: expect.closeTo(-1.2) });
      expect(world.project(game.state.where, 0).top).toBeLessThan(world.project(inRoom, 0).top);
    });

    it('keeps the player on the balcony when another season brings another crown', async () => {
      let today = new Date(2026, 11, 20, 23, 59);
      game = createGame(catalog, new FakeStorage(), () => today);
      const where = { area: 'home-balcony', x: 0, z: -1.2 };
      const world = await openAt(where);
      today = new Date(2026, 11, 21);
      world.frame(FRAME);
      expect(world.status.isReady).toBe(false);
      await settle();
      world.frame(FRAME);

      expect(world.status).toMatchObject({ where, view: 'balcony', isReady: true });
      world.steer({ x: 0, z: 1 });
      play(world, 1);
      expect(game.state.where).toMatchObject({ area: 'home-balcony', z: expect.closeTo(-0.8) });
    });

    it('keeps the player between the walls of the balcony when the quality goes down', async () => {
      const world = await openAt({ area: 'home-balcony', x: 0, z: -1.2 });
      for (let count = 0; count < 3; count++) play(world, 3.3, 50);
      expect(world.status.quality.trees).toBe(30);
      world.steer({ x: 0, z: 1 });
      play(world, 1);

      expect(game.state.where).toMatchObject({ area: 'home-balcony', z: expect.closeTo(-0.8) });
      expect(world.status.view).toBe('balcony');
    });

    it('is left straight to the city from the balcony, behind the curtain', async () => {
      const world = await openAt(top);
      world.leave();
      play(world, 1);

      expect(game.state.where).toEqual(homeFront);
      expect(curtains()).toEqual([true, false]);
    });

    it('takes a tap on the stairs from either floor to the stairs of that floor', async () => {
      const world = await openAt(inRoom);
      tap(world.project({ area: 'home', x: 6.2, z: 2.4 }, 2));
      play(world, 3);
      expect(events.at(-1)).toEqual({ type: 'arrived', target: { kind: 'node', id: 'home-stairs' } });

      startAt({ area: 'home-balcony', x: 0, z: -1.2 });
      play(world, 0.1);
      tap(world.project({ area: 'home', x: 6.2, z: 2.4 }, 2));
      play(world, 3);
      expect(events.at(-1)).toEqual({ type: 'arrived', target: { kind: 'node', id: 'home-stairs-down' } });
    });

    it('goes down the stairs by itself for something of the room that was tapped from the balcony', async () => {
      const world = await openAt({ area: 'home-balcony', x: 2, z: -1.2 });
      tap(world.project({ area: 'home', x: 0.1, z: -0.4 }, 1.5));
      play(world, 9);

      expect(game.state.where.area).toBe('home');
      expect(arrivals()).toEqual([{ type: 'arrived', target: { kind: 'node', id: 'home-television' } }]);
    });

    it('reaches from the balcony a spot of the city, through the stairs and the door', async () => {
      const world = await openAt(top);
      world.travelTo(schoolDoor);
      play(world, 25);

      expect(distanceBetween(game.state.where, schoolDoor)).toBeLessThan(0.5);
      expect(events.at(-1)).toEqual({ type: 'travelled', spot: schoolDoor });
    });

    it('keeps the player of an old save in front of the door, and starts from the city with an area that is gone', async () => {
      const world = await openAt(homeFront);
      expect(world.status).toMatchObject({ where: homeFront, view: 'city' });
      startAt({ area: 'home-attic', x: 0, z: 0 });
      expect(game.state.where).toEqual(HOME);
    });
  });

  describe('a piece to unroll', () => {
    const readyCatalog = { ...catalog, pieces: { ...catalog.pieces, wood: { ...catalog.pieces.wood, opens: { cityLevel: 0 } } } };
    const nearRoll: Spot = { area: 'town', x: 46, z: 0 };
    const inWood: Spot = { area: 'wood', x: 12, z: 0 };
    const SUMMER = new Date(2027, 6, 15);
    const WINTER = new Date(2026, 11, 29);
    const flockColors = () => scene.children.flatMap((node) => (node instanceof InstancedMesh ? [(node.material as MeshBasicMaterial).color.getHexString()] : []));
    const setCalm = (calm: boolean) => game.change((state) => ({ ...state, settings: { ...state.settings, calm } }));
    const openWood = () => game.change((state) => unrollPiece(state, game.catalog, 'wood'));
    const shows = () => events.filter(({ type }) => type === 'unrolling' || type === 'unrolled').map(({ type }) => type);
    const rolls = (world: World) => world.visitables.filter(({ kind }) => kind === 'roll').map(({ id }) => id);

    beforeEach(() => {
      game = createGame(readyCatalog, new FakeStorage(), () => new Date(2026, 5, 1));
      game.change((state) => ({ ...state, where: nearRoll }));
    });

    async function openPrepared(): Promise<World> {
      const world = await open();
      let framesBefore: number;
      do {
        framesBefore = framesPassed;
        await whileRunning(new Promise((resolve) => setTimeout(resolve, 50)));
      } while (framesPassed > framesBefore);
      return world;
    }

    async function playShow(world: World) {
      await whileRunning(
        vi.waitFor(
          () => {
            play(world, 1);
            expect(shows()).toContain('unrolled');
          },
          { timeout: 10_000 },
        ),
      );
    }

    function expectWoodToBeReached(world: World) {
      world.goTo(inWood);
      play(world, 6);
      expect(world.status.where.area).toBe('wood');
      expect(distanceBetween(world.status.where, inWood)).toBeLessThan(0.5);
    }

    it('is closed at the start, and its street cannot be reached', async () => {
      const world = await open();
      expect(rolls(world)).toEqual(['beach', 'wood']);
      world.steer({ x: 1, z: 0 });
      play(world, 3);
      expect(world.status.where.area).toBe('town');
      expect(world.status.where.x).toBeLessThan(50);
    });

    it('is open from the start in a save that has it', async () => {
      openWood();
      const world = await open();
      expect(shows()).toEqual([]);
      expect(rolls(world)).toEqual(['beach']);
      expectWoodToBeReached(world);
    });

    it('comes out of its roll in front of a player who stands still, and then can be walked', async () => {
      const world = await openPrepared();
      openWood();
      world.unroll('wood');
      expect(shows()).toEqual(['unrolling']);
      expect(world.status.view).toBe('show');
      world.steer({ x: 1, z: 0 });
      play(world, 2);
      expect(world.status.where).toEqual(nearRoll);
      world.steer(null);
      expect(shows()).toEqual(['unrolling']);

      await playShow(world);
      expect(shows()).toEqual(['unrolling', 'unrolled']);
      expect(world.status.view).toBe('city');
      expect(world.status.isReady).toBe(true);
      expect(rolls(world)).toEqual(['beach']);
      expectWoodToBeReached(world);
    });

    it('waits for the piece to be drawn when the tap comes first', async () => {
      const world = await open();
      openWood();
      world.unroll('wood');
      play(world, 8);
      expect(shows()).toEqual(['unrolling']);
      await playShow(world);
      expectWoodToBeReached(world);
    });

    it('is open at once in a calm game, with the camera on the player', async () => {
      const world = await openPrepared();
      setCalm(true);
      openWood();
      world.unroll('wood');
      expect(world.status.view).toBe('city');
      world.frame(FRAME);
      expect(shows()).toEqual(['unrolling', 'unrolled']);
      expectWoodToBeReached(world);
    });

    it('keeps the quality during the show, however slow the frames are', async () => {
      const world = await openPrepared();
      const { quality } = world.status;
      openWood();
      world.unroll('wood');
      play(world, 12, 100);
      expect(shows()).toEqual(['unrolling']);
      expect(world.status.quality).toBe(quality);
    });

    it('cannot be hurried while it comes out, and then a tap ends the show with the camera on the player', async () => {
      const world = await openPrepared();
      openWood();
      world.unroll('wood');
      play(world, 3);
      world.skipShow();
      tap(world.project(nearRoll, 0));
      expect(shows()).toEqual(['unrolling']);

      play(world, 1);
      tap(world.project({ area: 'town', x: 40, z: 0 }, 0));
      expect(shows()).toEqual(['unrolling', 'unrolled']);
      expect(world.status.view).toBe('city');
      world.frame(FRAME);
      expect(camera.position.x).toBeCloseTo(nearRoll.x);
      play(world, 1);
      expect(world.status.where).toEqual(nearRoll);
      expectWoodToBeReached(world);
    });

    it('leaves in the scene only the piece, without the roll and the birds', async () => {
      const world = await openPrepared();
      openWood();
      const before = scene.children.length;
      world.unroll('wood');
      play(world, 1);
      expect(scene.children).toHaveLength(before + 2);
      await playShow(world);
      expect(scene.children).toHaveLength(before);
    });

    it.each([
      ['during the show', 1],
      ['before it starts', 0],
    ])('ends the show, with the piece complete, when the player is taken to a room %s', async (_, seconds) => {
      const world = await openPrepared();
      openWood();
      world.unroll('wood');
      play(world, seconds);
      game.change((state) => ({ ...state, where: parkEntry }));
      expect(shows()).toEqual(['unrolling', 'unrolled']);
      expect(world.status.view).toBe('room');
      world.frame(FRAME);
      await settle();
      world.steer({ x: 0, z: -1 });
      play(world, 2);
      world.steer(null);
      expect(world.status.where.z).toBeLessThan(parkEntry.z);

      setCalm(true);
      world.leave();
      expectWoodToBeReached(world);
    });

    it('follows the night that comes during the show', async () => {
      const world = await openPrepared();
      openWood();
      world.unroll('wood');
      play(world, 1);
      game.change((state) => ({ ...state, time: 'night' }));
      play(world, 1);
      expect((scene.background as Color).getHexString()).toBe('27305f');
      expect(shows()).toEqual(['unrolling']);
      await playShow(world);
      expectWoodToBeReached(world);
    });

    it('is drawn, without the show, when the graphics context is lost while it is being prepared', async () => {
      const world = await open();
      openWood();
      world.unroll('wood');
      world.frame(FRAME);
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      canvas.dispatchEvent(new Event('webglcontextrestored'));
      await settle();
      expect(shows()).toEqual(['unrolling', 'unrolled']);
      expectWoodToBeReached(world);
    });

    it('is drawn, without the show, after a lost graphics context', async () => {
      const world = await openPrepared();
      openWood();
      world.unroll('wood');
      play(world, 1);
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      expect(shows()).toEqual(['unrolling', 'unrolled']);
      canvas.dispatchEvent(new Event('webglcontextrestored'));
      await settle();
      world.frame(FRAME);
      expect(world.status.view).toBe('city');
      expectWoodToBeReached(world);
    });

    it('is drawn, without the show, when the progress of another tab has it open', async () => {
      const world = await open();
      openWood();
      expect(rolls(world)).toEqual(['beach']);
      world.frame(FRAME);
      expect(world.status.isReady).toBe(false);
      await settle();
      world.frame(FRAME);
      expect(shows()).toEqual([]);
      expectWoodToBeReached(world);
    });

    it('has no show while it is still closed', async () => {
      const world = await open();
      world.unroll('wood');
      world.unroll('moon');
      expect(shows()).toEqual([]);
    });

    it('lets the yellow birds go in the wood, in winter too', async () => {
      game = createGame(readyCatalog, new FakeStorage(), () => WINTER);
      game.change((state) => ({ ...state, where: nearRoll }));
      const world = await openPrepared();
      openWood();
      world.unroll('wood');
      play(world, 1);
      expect(flockColors()).toEqual(['ffb020']);
      await playShow(world);
      expect(flockColors()).toEqual([]);
    });

    describe('the last one, the beach', () => {
      const lastCatalog = { ...catalog, pieces: { ...catalog.pieces, beach: { ...catalog.pieces.beach, opens: { cityLevel: 0 } } } };
      const nearBeach: Spot = { area: 'town', x: -46, z: 0 };
      const onBeach: Spot = { area: 'beach', x: 12, z: 0 };
      const northOfTown: Spot = { area: 'town', x: 2, z: -26 };
      const openBeach = () => game.change((state) => unrollPiece(state, game.catalog, 'beach'));
      const nextRolls = (world: World) => world.visitables.filter(({ kind }) => kind === 'next-roll').map(({ id }) => id);
      const nextRollInScene = () => scene.children.filter(({ position }) => position.x === 2 && position.z === -33);

      function startAt(date: Date, unrolled: string[] = ['wood'], where = nearBeach) {
        game = createGame(lastCatalog, new FakeStorage(), () => date);
        game.change((state) => ({ ...state, unrolled, where }));
      }

      async function startShow(): Promise<{ world: World; added: Object3D[] }> {
        const world = await openPrepared();
        openBeach();
        const before = [...scene.children];
        world.unroll('beach');
        play(world, 1);
        return { world, added: scene.children.filter((node) => !before.includes(node)) };
      }

      it('ends its show with the wave in summer, that is freed, and then the next roll waits to the north', async () => {
        startAt(SUMMER);
        const { world, added } = await startShow();
        const [wave] = added.filter((node) => node instanceof Mesh);
        const freed = vi.fn();
        wave.geometry.addEventListener('dispose', freed);
        expect(added).toHaveLength(2);
        expect(flockColors()).toEqual([]);
        expect(nextRollInScene()).toEqual([]);

        await playShow(world);
        expect(freed).toHaveBeenCalledOnce();
        expect(scene.children).not.toContain(wave);
        expect(nextRollInScene()).toHaveLength(1);
        expect(nextRolls(world)).toEqual(['next-roll']);
        expect(rolls(world)).toEqual([]);
        world.goTo(onBeach);
        play(world, 6);
        expect(distanceBetween(world.status.where, onBeach)).toBeLessThan(0.5);
      });

      it('ends its show with the gulls in winter, that are freed also when a tap ends it', async () => {
        startAt(WINTER);
        const { world, added } = await startShow();
        const [gulls] = added.filter((node) => node instanceof InstancedMesh);
        const freed = vi.fn();
        gulls.geometry.addEventListener('dispose', freed);
        expect(flockColors()).toEqual(['7f93b2']);

        play(world, 3);
        world.skipShow();
        expect(shows()).toEqual(['unrolling', 'unrolled']);
        expect(freed).toHaveBeenCalledOnce();
        expect(flockColors()).toEqual([]);
        expect(nextRollInScene()).toHaveLength(1);
      });

      it.each([
        ['summer', SUMMER],
        ['winter', WINTER],
      ])('has neither wave nor gulls in a calm game, in %s', async (_, date) => {
        startAt(date);
        const world = await openPrepared();
        setCalm(true);
        openBeach();
        const before = [...scene.children];
        world.unroll('beach');
        world.frame(FRAME);
        const added = scene.children.filter((node) => !before.includes(node));

        expect(shows()).toEqual(['unrolling', 'unrolled']);
        expect(added.filter((node) => node instanceof Mesh)).toEqual([]);
        expect(nextRollInScene()).toHaveLength(1);
      });

      it('has the next roll from the start and after a lost graphics context, but never in a room', async () => {
        startAt(SUMMER, ['wood', 'beach'], northOfTown);
        const world = await open();
        const saved = game.state;
        expect(nextRollInScene()).toHaveLength(1);

        canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
        canvas.dispatchEvent(new Event('webglcontextrestored'));
        await settle();
        world.frame(FRAME);
        expect(nextRollInScene()).toHaveLength(1);
        expect(nextRolls(world)).toEqual(['next-roll']);
        expect(game.state.unrolled).toEqual(saved.unrolled);

        game.change((state) => ({ ...state, where: parkEntry }));
        world.frame(FRAME);
        expect(nextRollInScene().map(({ visible }) => visible)).toEqual([false]);
      });

      describe('with a finale', () => {
        const withFinale = { ...lastCatalog, stories: { finale: threeStoriesCatalog().stories.finale } };
        const watching: GameState = { ...newGame(), unrolled: ['wood', 'beach'], where: { ...northOfTown, x: 8, z: -20 }, time: 'night', followed: 'finale', stories: { finale: { done: [], step: 'watch', hint: 1, choices: {} } } };
        const cornersOfRoll = () => {
          let corners = 0;
          nextRollInScene()[0].traverse((node) => (corners += node instanceof Mesh ? node.geometry.getAttribute('position').count : 0));
          return corners;
        };
        const loseContext = async (world: World) => {
          canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
          canvas.dispatchEvent(new Event('webglcontextrestored'));
          await settle();
          world.frame(FRAME);
        };
        const startWatching = (storage = new FakeStorage()) => {
          game = createGame(withFinale, storage, () => SUMMER);
          game.change(() => watching);
          return storage;
        };

        it('puts the padlock on the next roll as soon as the finale ends, and keeps it after a lost graphics context, a room and a reload', async () => {
          const storage = startWatching();
          const world = await open();
          const plain = cornersOfRoll();
          game.story({ type: 'talk', story: 'finale', resident: 'nilo' });
          world.frame(FRAME);
          const locked = cornersOfRoll();
          expect(locked).toBeGreaterThan(plain);
          expect(nextRollInScene()).toHaveLength(1);

          await loseContext(world);
          expect(cornersOfRoll()).toBe(locked);
          game.change((state) => ({ ...state, where: parkEntry }));
          world.frame(FRAME);
          game.change((state) => ({ ...state, where: northOfTown }));
          world.frame(FRAME);
          expect(nextRollInScene().map(({ visible }) => visible)).toEqual([true]);
          expect(cornersOfRoll()).toBe(locked);

          world.dispose();
          game = createGame(withFinale, storage, () => SUMMER);
          await open();
          expect(cornersOfRoll()).toBe(locked);
        });

        it('hears a tap on the padlock that has just appeared', async () => {
          startWatching();
          const world = await open();
          game.story({ type: 'talk', story: 'finale', resident: 'nilo' });
          world.frame(FRAME);
          events.length = 0;
          tap(world.project({ area: 'town', x: 2, z: -30.1 }, 6.2));

          expect(events).toEqual([{ type: 'tapped', target: { kind: 'next-roll', id: 'next-roll' } }]);
        });

        it('has the padlock also on a roll that appears when the finale is over already', async () => {
          startAt(SUMMER);
          game = createGame(withFinale, new FakeStorage(), () => SUMMER);
          game.change((state) => ({ ...state, unrolled: ['wood'], where: nearBeach, stories: { finale: { done: ['finale-1'], step: null, hint: 1, choices: {} } } }));
          const { world } = await startShow();
          await playShow(world);
          const locked = cornersOfRoll();

          game = createGame(withFinale, new FakeStorage(), () => SUMMER);
          game.change(() => watching);
          await open();
          expect(cornersOfRoll()).toBeLessThan(locked);
        });
      });

      it('sends the player in front of the next roll that was tapped, and never into it', async () => {
        startAt(SUMMER, ['wood', 'beach'], { ...northOfTown, x: 8, z: -20 });
        const world = await open();
        tap(world.project({ area: 'town', x: 2, z: -33 }, 1));
        expect(events).toEqual([{ type: 'tapped', target: { kind: 'next-roll', id: 'next-roll' } }]);
        play(world, 4);
        expect(events[1]).toEqual({ type: 'arrived', target: { kind: 'next-roll', id: 'next-roll' } });

        world.steer({ x: 0, z: -1 });
        play(world, 2);
        expect(world.status.where.z).toBeGreaterThan(-31.96);
      });

      it('closes the umbrellas and whitens the sand when the winter comes to the open beach', async () => {
        let today = new Date(2026, 11, 20, 23, 59);
        game = createGame(lastCatalog, new FakeStorage(), () => today);
        game.change((state) => ({ ...state, unrolled: ['wood', 'beach'], where: onBeach }));
        const world = await open();
        const umbrella = catalog.pieces.beach.nodes.find(({ id }) => id === 'beach-umbrella-4')!;
        const { x, z } = toWorld(catalog.pieces.beach.anchor, umbrella);
        const canopyWidth = () => {
          const reaches = [0];
          const corner = new Vector3();
          scene.updateMatrixWorld();
          scene.traverse((node) => {
            if (!(node instanceof Mesh) || node instanceof InstancedMesh || !node.visible) return;
            const positions = node.geometry.getAttribute('position');
            for (let index = 0; index < positions.count; index += 1) {
              corner.fromBufferAttribute(positions, index).applyMatrix4(node.matrixWorld);
              const reach = Math.hypot(corner.x - x, corner.z - z);
              if (reach < 1.9 && corner.y > 2 && corner.y < 3) reaches.push(reach);
            }
          });
          return Math.max(...reaches);
        };
        const sandColor = () => {
          const colors = new Set<string>();
          scene.traverse((node) => {
            const map = node instanceof Mesh && node.material instanceof MeshToonMaterial ? (node.material.map as DataTexture | null) : null;
            if (!map?.image?.data) return;
            const start = Math.floor(slotCoordinate('beach-sand') * map.image.width) * 4;
            colors.add([...(map.image.data as Uint8ClampedArray)].slice(start, start + 3).map((value) => value.toString(16).padStart(2, '0')).join(''));
          });
          return [...colors];
        };
        expect(canopyWidth()).toBeGreaterThan(1.5);
        expect(sandColor()).toEqual([BASE_LOOK.palette['beach-sand'].slice(1)]);

        today = new Date(2026, 11, 21);
        world.frame(FRAME);
        await settle();
        world.frame(FRAME);
        expect(world.status.where).toEqual(onBeach);
        expect(canopyWidth()).toBeLessThan(0.8);
        expect(sandColor()).toEqual(['eef4f7']);
      });
    });
  });
});
