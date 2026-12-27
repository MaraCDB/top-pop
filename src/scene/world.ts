import { Scene, Vector3 } from 'three';
import type { Game } from '../app/game';
import { dayKey } from '../core/calendar';
import { distanceBetween, isInside, toLocal, toWorld } from '../core/geometry';
import { layersFor, resolveLook } from '../core/look';
import { buildCityArea, createWalker, openPieces, SPEEDS, stepWalker } from '../core/movement';
import { findSafeSpot } from '../core/spots';
import type { Look, Point, Spot } from '../core/sheets';
import { buildStreetGraph, findRoute, sampleStreet } from '../core/streets';
import { createAvatar, DEFAULT_LOOK, type Avatar } from './avatar';
import { runInSlices, type BuildStep } from './build-steps';
import { createFollowCamera, type View } from './camera';
import { createCity, listPlants, type City } from './city';
import { addLights, type Lights } from './lights';
import { createPalette, updateOutlineWidth } from './palette';
import { findGround, findTarget, listenForTaps, rayThrough, type ScreenPoint, type Target } from './pick';
import { createSlownessDetector, lowerQuality, type Quality } from './quality';
import { createStage, emptyScene } from './stage';
import { createTraffic, LANE_SPACING, type Traffic } from './traffic';

export type { Target, View };
export type WorldEvent = { type: 'arrived' | 'tapped'; target: Target } | { type: 'failed' };

export interface WorldStatus {
  where: Spot;
  view: View;
  quality: Quality;
  isReady: boolean;
  calls: number;
  triangles: number;
}

export interface World {
  readonly status: WorldStatus;
  goTo(spot: Spot): void;
  steer(direction: Point | null): void;
  setView(view: View): void;
  applyLook(look: Look): void;
  project(spot: Spot, height: number): { left: number; top: number; visible: boolean };
  frame(ms: number): void;
  resize(): void;
  dispose(): void;
  on(listener: (event: WorldEvent) => void): () => void;
}

interface Actors {
  city: City;
  lights: Lights;
  avatar: Avatar;
  traffic: Traffic[];
}

const MAX_FRAME_SECONDS = 0.05;
const HIDDEN = 'hidden';
const RING = 'ring';
const SAME_SPOT = 0.01;

const isSameSpot = (first: Spot, second: Spot) => first.area === second.area && distanceBetween(first, second) < SAME_SPOT;

/**
 * Builds the city on a canvas, a slice per frame, and resolves after its first complete drawing. It rejects when the device has no WebGL.
 * `onProgress` reaches the total only when a complete drawing is on the screen; after a lost graphics context it starts again from 0.
 * When that second building fails, the listeners get `failed` and the world can only be disposed of.
 * `movesOnRoadTap` tells whether a tap on the ground moves the player, as on a PC; a tap on a building always does.
 * The look follows the stories, the time and the date of the game by itself; `applyLook` puts another one until the next of these changes. A new crown of the plants builds the city again, from the loading screen.
 * `tapped` arrives when the trip to the building has already begun, so that a listener can stop it.
 */
export async function createWorld(
  canvas: HTMLCanvasElement,
  game: Game,
  startingQuality: Quality,
  onProgress: (done: number, total: number) => void,
  movesOnRoadTap: boolean,
): Promise<World> {
  const { catalog } = game;
  const { unrolled } = game.state;
  const pieces = openPieces(catalog, unrolled);
  const plants = listPlants(pieces);
  const graph = buildStreetGraph(pieces);
  const buildArea = () =>
    buildCityArea(catalog, unrolled, { ...look.variants, ...Object.fromEntries(plants.slice(quality.trees).map((id) => [id, HIDDEN])) });

  const stage = createStage(canvas);
  const scene = new Scene();
  const follower = createFollowCamera();
  const slowness = createSlownessDetector();
  const listeners = new Set<(event: WorldEvent) => void>();
  const page = new AbortController();

  let quality = startingQuality;
  let dressedFor = lookSources();
  let look = lookOfGame();
  let area = buildArea();
  let view: View = 'city';
  let where = findSafeSpot(game.state.where, catalog, unrolled, area);
  let savedWhere = game.state.where;
  let walker = createWalker(inCity(where));
  let steering: Point | null = null;
  let destination: Target | null = null;
  let decorationTime = 0;
  let actors: Actors | null = null;
  let isReady = false;
  let work = new AbortController();
  let startBuilding = () => {};

  function lookSources() {
    const { stories, time, albumDay } = game.state;
    return [stories, time, albumDay, dayKey(game.now())];
  }

  function lookOfGame(): Look {
    return resolveLook(layersFor(game.state, catalog, game.now()));
  }

  function inCity(spot: Spot): Point {
    return toWorld(catalog.pieces[spot.area].anchor, spot);
  }

  function spotAt(point: Point): Spot {
    const index = area.pieces.findIndex(({ anchor, outline }) => isInside(outline, toLocal(anchor, point)));
    const { id, anchor } = pieces[index] ?? catalog.pieces[where.area];
    return { area: id, ...toLocal(anchor, point) };
  }

  function emit(event: WorldEvent): void {
    listeners.forEach((listener) => listener(event));
  }

  function resize(): void {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    stage.resize(clientWidth, clientHeight, quality.pixelRatio);
    follower.resize(clientWidth / clientHeight);
  }

  function applyQuality(): void {
    actors?.lights.useShadows(quality.shadows === 'static');
    actors?.city.showPlants(quality.trees);
    stage.refreshShadows();
    resize();
  }

  function applyLook(next: Look): void {
    const hasNewCrown = next.crown !== look.crown;
    look = next;
    area = buildArea();
    const free = findSafeSpot(where, catalog, unrolled, area);
    if (free !== where) game.change((state) => ({ ...state, where: free }));
    if (hasNewCrown && !work.signal.aborted) {
      clear();
      onProgress(0, 1);
      startBuilding();
      return;
    }
    if (!actors) return;
    actors.lights.setLight(look.light);
    if (actors.city.applyLook(look)) applyQuality();
  }

  function followLook(): void {
    const sources = lookSources();
    if (sources.every((source, index) => source === dressedFor[index])) return;
    dressedFor = sources;
    applyLook(lookOfGame());
  }

  function updateScene(seconds: number, heading: Point | null): void {
    if (!actors) return;
    const { isCalm } = game;
    const { city, avatar, traffic } = actors;
    if (!isCalm) decorationTime += seconds;
    city.animate(decorationTime);
    city.showOutlines(quality.outlines, walker.at);
    for (const { update } of traffic) update(seconds, walker.at);
    avatar.update({ at: walker.at, heading, riding: game.state.riding }, seconds);
    follower.follow(walker.at, seconds, isCalm);
    updateOutlineWidth(follower.distance);
  }

  async function build(signal: AbortSignal): Promise<boolean> {
    const palette = createPalette();
    const city = createCity(catalog, unrolled, palette, look, signal);
    const addActors: BuildStep = () => {
      const lights = addLights(scene, look.light);
      const avatar = createAvatar(game.state.player?.look ?? DEFAULT_LOOK);
      const traffic = pieces.flatMap(({ anchor, streets }) =>
        streets
          .filter(({ id }) => id === RING)
          .map((street) => {
            const lane = sampleStreet(street, LANE_SPACING).slice(0, -1);
            const { root, update } = createTraffic(lane, palette);
            root.position.set(anchor.x, 0, anchor.z);
            root.rotation.y = (anchor.angle * Math.PI) / 180;
            scene.add(root);
            return { root, update: (seconds: number, player: Point) => update(seconds, toLocal(anchor, player)) };
          }),
      );
      scene.add(city.root, avatar.root);
      actors = { city, lights, avatar, traffic };
    };
    const drawFirstTime: BuildStep = async () => {
      city.applyLook(look);
      applyQuality();
      follower.jump();
      updateScene(0, null);
      await stage.prepare(scene, follower.camera);
    };
    const isComplete = await runInSlices([...city.groups, [addActors], [drawFirstTime]], onProgress, signal);
    if (isComplete) {
      slowness.reset();
      isReady = true;
    }
    return isComplete;
  }

  function clear(): void {
    work.abort();
    isReady = false;
    actors = null;
    emptyScene(scene);
  }

  function goTo(spot: Spot): void {
    walker = { ...createWalker(walker.at), route: findRoute(graph, walker.at, inCity(spot), area) };
    destination = actors?.city.targets.find(({ front }) => isSameSpot(front, spot))?.target ?? null;
  }

  function handleTap(point: ScreenPoint): void {
    if (!isReady || !actors) return;
    const ray = rayThrough(follower.camera, point, { width: canvas.clientWidth, height: canvas.clientHeight });
    const tapped = findTarget(ray, actors.city.targets);
    if (tapped) {
      goTo(tapped.front);
      emit({ type: 'tapped', target: tapped.target });
      return;
    }
    const ground = movesOnRoadTap ? findGround(ray) : null;
    if (ground) goTo(spotAt(ground));
  }

  function walk(seconds: number): Point | null {
    const { at } = walker;
    if (steering) destination = null;
    const step = stepWalker(walker, { direction: steering, speed: SPEEDS.city[game.state.riding ? 'riding' : 'walking'] }, area, seconds);
    walker = step.walker;
    if (step.moved > 0) {
      where = spotAt(walker.at);
      savedWhere = where;
      game.change((state) => ({ ...state, where }));
    }
    if (step.ended) {
      const reached = destination;
      destination = null;
      if (reached && step.ended === 'arrived') emit({ type: 'arrived', target: reached });
    }
    return steering ?? (step.moved > 0 ? { x: walker.at.x - at.x, z: walker.at.z - at.z } : null);
  }

  const stopWatchingGame = game.subscribe(() => {
    if (game.state.where === savedWhere) return;
    savedWhere = game.state.where;
    where = findSafeSpot(savedWhere, catalog, unrolled, area);
    walker = createWalker(inCity(where));
    destination = null;
    follower.jump();
  });

  function dispose(): void {
    page.abort();
    stopWatchingGame();
    stopTaps();
    listeners.clear();
    clear();
    stage.dispose();
  }

  const stopTaps = listenForTaps(canvas, handleTap);
  canvas.addEventListener(
    'webglcontextlost',
    (event) => {
      event.preventDefault();
      clear();
      onProgress(0, 1);
    },
    { signal: page.signal },
  );
  const firstDrawing = new Promise<void>((resolve, reject) => {
    startBuilding = () => {
      work = new AbortController();
      const { signal } = work;
      build(signal).then(
        (isComplete) => {
          if (isComplete) resolve();
        },
        (error: unknown) => {
          if (signal.aborted) return;
          console.error(error);
          reject(error);
          emit({ type: 'failed' });
        },
      );
    };
    canvas.addEventListener('webglcontextrestored', startBuilding, { signal: page.signal });
    startBuilding();
  });

  try {
    await firstDrawing;
  } catch (error) {
    dispose();
    throw error;
  }

  return {
    get status() {
      return { where, view, quality, isReady, ...stage.cost };
    },
    goTo,
    steer(direction) {
      steering = direction && (direction.x !== 0 || direction.z !== 0) ? direction : null;
    },
    setView(next) {
      view = next;
      follower.setView(next);
    },
    applyLook,
    project(spot, height) {
      const { x, z } = inCity(spot);
      const point = new Vector3(x, height, z).project(follower.camera);
      return {
        left: (point.x * 0.5 + 0.5) * canvas.clientWidth,
        top: (0.5 - point.y * 0.5) * canvas.clientHeight,
        visible: Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1,
      };
    },
    frame(ms) {
      followLook();
      if (!isReady) return;
      const lowered = slowness.addFrame(ms) ? lowerQuality(quality) : quality;
      if (lowered !== quality) {
        const hasFewerTrees = lowered.trees !== quality.trees;
        quality = lowered;
        if (hasFewerTrees) area = buildArea();
        applyQuality();
      }
      const seconds = Math.min(ms / 1000, MAX_FRAME_SECONDS);
      updateScene(seconds, walk(seconds));
      stage.draw(scene, follower.camera);
    },
    resize,
    dispose,
    on(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
