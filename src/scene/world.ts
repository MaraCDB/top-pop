import { MathUtils, Scene, Vector3 } from 'three';
import type { Game } from '../app/game';
import { dayKey } from '../core/calendar';
import { distanceBetween, isInside, toLocal, toWorld } from '../core/geometry';
import { layersFor, resolveLook } from '../core/look';
import { buildCityArea, buildRoomArea, createWalker, openPieces, SPEEDS, stepWalker, type CityArea } from '../core/movement';
import { rollStatus } from '../core/rules';
import { canEnter, exitOf, findSafeSpot, listActors, listVisitables, toGround, visitPlace, wayTo, type Visitable } from '../core/spots';
import type { Look, PieceSheet, PlaceSheet, Point, Spot } from '../core/sheets';
import { buildStreetGraph, findRoute, sampleStreet } from '../core/streets';
import { CITY_AVATAR_SCALE, createAvatar, DEFAULT_LOOK, ROOM_AVATAR_SCALE, type Avatar } from './avatar';
import { runInSlices, type BuildStep } from './build-steps';
import { createFollowCamera, type View } from './camera';
import { createCast, type Cast } from './cast';
import { createCity, listHiddenPlants, type City } from './city';
import { addLights, type Lights } from './lights';
import { createPalette, updateOutlineWidth, type Palette } from './palette';
import { createFlock, type Flock } from './particles';
import { distanceTo, findGround, findTarget, listenForTaps, rayThrough, type ScreenPoint, type Target } from './pick';
import { createPlaceView, type PlaceView } from './place-view';
import { createSlownessDetector, lowerQuality, type Quality } from './quality';
import type { Reveal } from './reveal';
import { createRoll, rollPose, type Roll } from './roll';
import { createStage, emptyScene } from './stage';
import { createTraffic, LANE_SPACING, type Traffic } from './traffic';

export type { Target, View };
export type WorldEvent =
  | { type: 'arrived' | 'tapped'; target: Target }
  | { type: 'travelled'; spot: Spot }
  | { type: 'unrolling' | 'unrolled'; piece: string }
  | { type: 'curtain'; isClosed: boolean }
  | { type: 'changed' }
  | { type: 'failed' };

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
  readonly visitables: Visitable[];
  goTo(spot: Spot): void;
  travelTo(spot: Spot): void;
  enter(place: string): void;
  leave(): void;
  unroll(piece: string): void;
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
  cities: City[];
  rolls: Map<string, Roll>;
  prepared: Map<string, PreparedCity>;
  lights: Lights;
  avatar: Avatar;
  traffic: Traffic[];
  cast: Cast;
  palette: Palette;
  room: { place: PlaceSheet; view: PlaceView } | null;
}

interface PreparedCity {
  city: City;
  isComplete: boolean;
}

interface Show {
  piece: PieceSheet;
  roll: Roll;
  length: number;
  front: number;
  seconds: number;
  shadowAge: number;
  reveal: Reveal | null;
  flock: Flock | null;
}

const MAX_FRAME_SECONDS = 0.05;
const HIDDEN = 'hidden';
const RING = 'ring';
const SAME_SPOT = 0.01;
const COVER_SECONDS = 0.35;
const EXIT_REACH = 0.9;
const UNTIE_SECONDS = 0.7;
const UNROLL_SECONDS = 3;
const FLIGHT_SECONDS = 2.6;
const SHADOW_SECONDS = 1 / 15;
const FLOCK_START = 0.45;
const SHOW_AIM = { start: 5.5, share: 0.38 };

const isSameSpot = (first: Spot, second: Spot) => first.area === second.area && distanceBetween(first, second) < SAME_SPOT;

/**
 * Builds the city on a canvas, a slice per frame, and resolves after its first complete drawing. It rejects when the device has no WebGL.
 * `onProgress` reaches the total only when a complete drawing is on the screen; after a lost graphics context it starts again from 0.
 * When that second building fails, the listeners get `failed` and the world can only be disposed of.
 * `movesOnRoadTap` tells whether a tap on the ground moves the player, as on a PC; a tap on a building always does.
 * The look follows the stories, the time and the date of the game by itself; `applyLook` puts another one until the next of these changes. A new crown of the plants builds the city again, from the loading screen.
 * `tapped` arrives when the trip to the building has already begun, so that a listener can stop it.
 * `goTo` walks on the ground where the player is, the city or a room; `travelTo` also goes through the doors, waits for a curtain already closed, and ends when the player steers. `travelled` tells that such a trip has reached its spot, the same object given to `travelTo`; it never comes for a trip that ended earlier. `enter` and `leave` close a curtain with the `curtain` event, change the ground and open it again; with the calm setting they are immediate. Walking on the doormat of a room leaves it.
 * `unroll` plays the show of a piece that the game has just opened: `unrolling` tells that it starts and `unrolled` that it is over, also when something interrupts it. Nobody moves meanwhile. With the calm setting the piece is open at once.
 * `project` gives the point of the screen where a spot is seen at a height; for a spot behind the camera the point is on the side where the spot is, but not at its true distance.
 * `visitables` is what the player can visit now, with the look in force: `changed` tells that it is a new list.
 */
export async function createWorld(
  canvas: HTMLCanvasElement,
  game: Game,
  startingQuality: Quality,
  onProgress: (done: number, total: number) => void,
  movesOnRoadTap: boolean,
): Promise<World> {
  const { catalog } = game;

  const stage = createStage(canvas);
  const scene = new Scene();
  const follower = createFollowCamera();
  const slowness = createSlownessDetector();
  const listeners = new Set<(event: WorldEvent) => void>();
  const page = new AbortController();

  let quality = startingQuality;
  let dressedFor = lookSources();
  let look = lookOfGame();
  let loadedFor = game.state.unrolled;
  let pieces = openPieces(catalog, game.state.unrolled);
  let graph = buildStreetGraph(pieces);
  let cityArea = buildWalkableCity();
  let where = findSafeSpot(game.state.where, game.state, catalog, cityArea);
  let area = areaAround();
  let view: View = roomAround() ? 'room' : 'city';
  let visitables = listVisitables(catalog, game.state, look.variants);
  let savedWhere = where;
  let walker = createWalker(pointOf(where));
  let steering: Point | null = null;
  let destination: Target | null = null;
  let journey: Spot | null = null;
  let passage: { to: Spot; seconds: number } | null = null;
  let decorationTime = 0;
  let actors: Actors | null = null;
  let show: Show | null = null;
  let isReady = false;
  let work = new AbortController();
  let startBuilding = () => {};

  function buildWalkableCity(): CityArea {
    const hiddenPlants = listHiddenPlants(pieces, quality).map((id) => [id, HIDDEN]);
    return buildCityArea(catalog, game.state.unrolled, { ...look.variants, ...Object.fromEntries(hiddenPlants) });
  }

  function loadPieces(): void {
    pieces = openPieces(catalog, game.state.unrolled);
    graph = buildStreetGraph(pieces);
    cityArea = buildWalkableCity();
  }

  function lookSources() {
    const { stories, followed, time, albumDay } = game.state;
    return [stories, followed, time, albumDay, dayKey(game.now())];
  }

  function lookOfGame(): Look {
    return resolveLook(layersFor(game.state, catalog, game.now()));
  }

  function pointOf(spot: Spot): Point {
    return toGround(spot, catalog).point;
  }

  function isOnSameGround(first: Spot, second: Spot): boolean {
    return toGround(first, catalog).ground === toGround(second, catalog).ground;
  }

  function roomAround(): PlaceSheet | null {
    return Object.hasOwn(catalog.pieces, where.area) ? null : catalog.places[where.area];
  }

  function areaAround() {
    const place = roomAround();
    return place ? buildRoomArea(place, look.variants) : cityArea;
  }

  function spotAt(point: Point): Spot {
    if (roomAround()) return { area: where.area, ...point };
    const index = cityArea.pieces.findIndex(({ anchor, outline }) => isInside(outline, toLocal(anchor, point)));
    const { id, anchor } = pieces[index] ?? catalog.pieces[where.area];
    return { area: id, ...toLocal(anchor, point) };
  }

  function saveWhere(spot: Spot): void {
    if (spot !== game.state.where) game.change((state) => ({ ...state, where: spot }));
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
    actors?.cities.forEach((city) => city.showPlants(quality));
    stage.refreshShadows();
    resize();
  }

  function applyLook(next: Look): void {
    const hasNewCrown = next.crown !== look.crown;
    look = next;
    cityArea = buildWalkableCity();
    area = areaAround();
    saveWhere(findSafeSpot(where, game.state, catalog, cityArea));
    if (hasNewCrown && !work.signal.aborted) {
      rebuild();
      return;
    }
    if (actors) {
      actors.lights.setLight(look.light);
      if (actors.room) {
        actors.room.view.setLook(look);
        stage.refreshShadows();
      }
      const hasNewDrawings = actors.cities.map((city) => city.applyLook(look)).includes(true);
      if (hasNewDrawings) applyQuality();
    }
    refreshVisitables();
  }

  function rebuild(): void {
    clear();
    refreshVisitables();
    onProgress(0, 1);
    startBuilding();
  }

  function refreshVisitables(): void {
    visitables = listVisitables(catalog, game.state, look.variants);
    showCast();
    updateRolls();
    emit({ type: 'changed' });
  }

  function showCast(): void {
    if (!actors) return;
    const present = listActors(catalog, game.state).filter(({ at }) => isOnSameGround(at, where));
    const placed = present.map((actor) => ({ ...actor, point: pointOf(actor.at) }));
    if (actors.cast.show(placed, actors.room ? ROOM_AVATAR_SCALE : CITY_AVATAR_SCALE)) stage.refreshShadows();
  }

  function updateRolls(): void {
    if (!actors) return;
    for (const [id, roll] of actors.rolls) {
      const status = rollStatus(game.state, catalog, id);
      if (status === 'open') continue;
      roll.setStatus(status);
      if (status === 'ready') void prepareCity(catalog.pieces[id], actors);
    }
  }

  async function prepareCity(piece: PieceSheet, { prepared, palette }: Actors): Promise<void> {
    if (!isReady || prepared.has(piece.id)) return;
    const { signal } = work;
    const city = createCity(catalog, [piece], palette, look, signal);
    const preparing: PreparedCity = { city, isComplete: false };
    prepared.set(piece.id, preparing);
    try {
      preparing.isComplete = await runInSlices(city.groups, () => {}, signal);
      slowness.reset();
    } catch (error) {
      if (signal.aborted) return;
      console.error(error);
      clear();
      emit({ type: 'failed' });
    }
  }

  function unroll(id: string): void {
    const roll = actors?.rolls.get(id);
    if (!actors || !roll || show || rollStatus(game.state, catalog, id) !== 'open') return;
    const piece = catalog.pieces[id];
    const length = Math.max(...piece.outline.map(([x]) => x));
    roll.setStatus('ready');
    void prepareCity(piece, actors);
    walker = createWalker(walker.at);
    destination = journey = null;
    show = { piece, roll, length, front: 0, seconds: 0, shadowAge: 0, reveal: null, flock: null };
    if (!game.isCalm) setView('show');
    emit({ type: 'unrolling', piece: id });
  }

  function endShow(): void {
    if (!show) return;
    const { piece, flock } = show;
    show = null;
    if (flock) flock.mesh.visible = false;
    setView(roomAround() ? 'room' : 'city');
    stage.refreshShadows();
    slowness.reset();
    emit({ type: 'unrolled', piece: piece.id });
  }

  function takePreparedCity(current: Show): Reveal | null {
    const ready = actors?.prepared.get(current.piece.id);
    if (!actors || !ready?.isComplete) return null;
    const { city } = ready;
    const { piece, length } = current;
    actors.prepared.delete(piece.id);
    actors.cities.push(city);
    scene.add(city.root);
    city.applyLook(look);
    city.showPlants(quality);
    if (piece.show?.finish === 'birds' && !game.isCalm) {
      current.flock = createFlock(toWorld(piece.anchor, { x: length * FLOCK_START, z: 0 }));
      scene.add(current.flock.mesh);
    }
    return city.reveal();
  }

  function continueShow(seconds: number): void {
    if (!show) return;
    show.reveal ??= takePreparedCity(show);
    const { roll, length, reveal, flock } = show;
    if (!reveal) return;
    show.seconds = game.isCalm ? Infinity : show.seconds + seconds;
    const rolling = show.seconds - UNTIE_SECONDS;
    const { front, rise, ...pose } = rollPose(MathUtils.clamp(rolling / UNROLL_SECONDS, 0, 1), length);
    show.front = front;
    roll.untie(Math.min(1, show.seconds / UNTIE_SECONDS));
    roll.setPose({ front, rise, ...pose });
    reveal.setFront(rise > 0 ? Infinity : front);
    reveal.setRise(rise);
    const flight = flock ? MathUtils.clamp((rolling - UNROLL_SECONDS) / FLIGHT_SECONDS, 0, 1) : 1;
    flock?.fly(flight);
    show.shadowAge += seconds;
    if (rise < 1 && show.shadowAge >= SHADOW_SECONDS) {
      show.shadowAge = 0;
      stage.refreshShadows();
    }
    if (rise === 1 && flight === 1) endShow();
  }

  function pointToWatch(): Point {
    if (!show || view !== 'show') return walker.at;
    return toWorld(show.piece.anchor, { x: SHOW_AIM.start + show.front * SHOW_AIM.share, z: 0 });
  }

  function showGround(): void {
    if (!actors) return;
    const place = roomAround();
    if (actors.room && actors.room.place !== place) {
      actors.room.view.close();
      actors.room = null;
    }
    if (place && !actors.room) {
      const roomView = createPlaceView(place, actors.palette);
      roomView.setLook(look);
      scene.add(roomView.root);
      actors.room = { place, view: roomView };
    }
    for (const { root } of [...actors.cities, ...actors.rolls.values(), ...actors.traffic]) root.visible = !place;
    actors.avatar.setScale(place ? ROOM_AVATAR_SCALE : CITY_AVATAR_SCALE);
    setView(place ? 'room' : 'city');
    follower.jump();
    showCast();
    stage.refreshShadows();
  }

  function setView(next: View): void {
    view = next;
    follower.setView(next);
  }

  function placePlayer(spot: Spot): void {
    const hasNewGround = !isOnSameGround(spot, where);
    where = spot;
    area = areaAround();
    walker = createWalker(pointOf(where));
    destination = null;
    if (hasNewGround) showGround();
    else follower.jump();
  }

  function crossTo(spot: Spot): void {
    savedWhere = spot;
    placePlayer(spot);
    actors?.room?.view.open();
    if (game.isCalm) actors?.room?.view.animate(Infinity);
    slowness.reset();
    game.change((state) => ({ ...state, where: spot }));
    const next = journey;
    journey = null;
    if (next) travelTo(next);
  }

  function pass(spot: Spot): void {
    if (passage) return;
    walker = createWalker(walker.at);
    destination = null;
    if (game.isCalm) {
      crossTo(spot);
      return;
    }
    passage = { to: spot, seconds: 0 };
    emit({ type: 'curtain', isClosed: true });
  }

  function continuePassage(seconds: number): void {
    if (!passage) return;
    passage.seconds += seconds;
    if (passage.seconds < COVER_SECONDS) return;
    const { to } = passage;
    passage = null;
    crossTo(to);
    emit({ type: 'curtain', isClosed: false });
  }

  function enter(place: string): void {
    if (where.area === place || !canEnter(game.state, catalog, place)) return;
    pass({ area: place, ...catalog.places[place].interior!.entry });
  }

  function leave(): void {
    const place = roomAround();
    if (place) pass(visitPlace(place).front);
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
    const { cities, rolls, avatar, traffic, room, cast } = actors;
    if (!isCalm) decorationTime += seconds;
    if (room?.view.animate(seconds)) stage.refreshShadows();
    avatar.root.visible = cast.root.visible = !room || room.view.isOpen;
    if (!room) {
      cities.forEach((city) => city.animate(decorationTime));
      rolls.forEach((roll) => roll.animate(decorationTime));
      continueShow(seconds);
    }
    cities.forEach((city) => city.showOutlines(quality.outlines, walker.at));
    if (!room) for (const { update } of traffic) update(seconds, walker.at);
    avatar.update({ at: walker.at, heading, riding: game.state.riding }, seconds);
    follower.follow(pointToWatch(), seconds, isCalm);
    updateOutlineWidth(follower.distance);
  }

  async function build(signal: AbortSignal): Promise<boolean> {
    const palette = createPalette();
    loadPieces();
    area = areaAround();
    const city = createCity(catalog, pieces, palette, look, signal);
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
      const cast = createCast(catalog, palette, look.crown);
      const closed = Object.values(catalog.pieces).filter((piece) => !pieces.includes(piece));
      const rolls = new Map(closed.map((piece) => [piece.id, createRoll(piece, palette, rollStatus(game.state, catalog, piece.id) === 'ready' ? 'ready' : 'locked')]));
      scene.add(city.root, avatar.root, cast.root, ...[...rolls.values()].map(({ root }) => root));
      actors = { cities: [city], rolls, prepared: new Map(), lights, avatar, traffic, cast, palette, room: null };
    };
    const drawFirstTime: BuildStep = async () => {
      city.applyLook(look);
      showGround();
      applyQuality();
      updateScene(0, null);
      await stage.prepare(scene, follower.camera);
    };
    const isComplete = await runInSlices([...city.groups, [addActors], [drawFirstTime]], onProgress, signal);
    if (isComplete) {
      slowness.reset();
      isReady = true;
      updateRolls();
    }
    return isComplete;
  }

  function clear(): void {
    work.abort();
    isReady = false;
    actors = null;
    emptyScene(scene);
    endShow();
  }

  function walkTo(spot: Spot): void {
    const point = pointOf(spot);
    walker = { ...createWalker(walker.at), route: area.kind === 'city' ? findRoute(graph, walker.at, point, area) : [point] };
    const visitable = visitables.find(({ front }) => isSameSpot(front, spot));
    destination = visitable ? { kind: visitable.kind, id: visitable.id } : null;
  }

  function goTo(spot: Spot): void {
    journey = null;
    if (isOnSameGround(spot, where)) walkTo(spot);
  }

  function travelTo(spot: Spot): void {
    if (passage) {
      journey = spot;
      return;
    }
    if (!isOnSameGround(spot, where) && !roomAround() && !canEnter(game.state, catalog, spot.area)) return;
    journey = spot;
    walkTo(wayTo(spot, where, catalog));
  }

  function isWaiting(): boolean {
    return show !== null || passage !== null || actors?.room?.view.isOpen === false;
  }

  function handleTap(point: ScreenPoint): void {
    if (!isReady || !actors || isWaiting()) return;
    const { cities, rolls, room, cast } = actors;
    const ray = rayThrough(follower.camera, point, { width: canvas.clientWidth, height: canvas.clientHeight });
    const scenery = room ? room.view.bodies : [...cities.flatMap(({ bodies }) => bodies), ...Array.from(rolls.values(), ({ body }) => body)];
    const targets = visitables.flatMap(({ kind, id, front }) => {
      const bodies = kind === 'resident' || kind === 'object' ? cast.bodies : scenery;
      const body = bodies.find((candidate) => candidate.id === id);
      return body ? [{ target: { kind, id }, mesh: body.mesh, front }] : [];
    });
    const tapped = findTarget(ray, targets);
    if (tapped) {
      goTo(tapped.front);
      emit({ type: 'tapped', target: tapped.target });
      return;
    }
    if (room && distanceTo(ray, room.view.exit.mesh) !== null) {
      goTo(exitOf(room.place));
      return;
    }
    const ground = movesOnRoadTap ? findGround(ray) : null;
    if (ground) goTo(spotAt(ground));
  }

  function walk(seconds: number): Point | null {
    if (isWaiting()) return null;
    const { at } = walker;
    if (steering) destination = journey = null;
    const step = stepWalker(walker, { direction: steering, speed: SPEEDS[area.kind][game.state.riding ? 'riding' : 'walking'] }, area, seconds);
    walker = step.walker;
    if (step.moved > 0) {
      where = spotAt(walker.at);
      savedWhere = where;
      game.change((state) => ({ ...state, where }));
    }
    if (step.ended) {
      const reached = destination;
      const trip = journey;
      destination = null;
      if (step.ended === 'stalled') journey = null;
      else if (trip && !isOnSameGround(trip, where)) {
        if (roomAround()) leave();
        else enter(trip.area);
      } else {
        journey = null;
        if (reached) emit({ type: 'arrived', target: reached });
        if (trip) emit({ type: 'travelled', spot: trip });
      }
    }
    const place = roomAround();
    if (place && step.moved > 0 && distanceBetween(walker.at, exitOf(place)) < EXIT_REACH) {
      if (journey && isOnSameGround(journey, where)) journey = null;
      leave();
    }
    return steering ?? (step.moved > 0 ? { x: walker.at.x - at.x, z: walker.at.z - at.z } : null);
  }

  function followPieces(): void {
    if (game.state.unrolled === loadedFor) return;
    loadedFor = game.state.unrolled;
    const open = openPieces(catalog, loadedFor);
    if (open.length === pieces.length && open.every((piece) => pieces.includes(piece))) return;
    loadPieces();
    area = areaAround();
    refreshVisitables();
  }

  const isEveryPieceDrawn = ({ cities }: Actors) => {
    const drawn = cities.flatMap((city) => city.pieces);
    return drawn.length === pieces.length && pieces.every((piece) => drawn.includes(piece));
  };

  const isPreparing = ({ prepared }: Actors) => [...prepared.values()].some(({ isComplete }) => !isComplete);

  const stopWatchingGame = game.subscribe(() => {
    followPieces();
    if (game.state.where === savedWhere) return;
    savedWhere = findSafeSpot(game.state.where, game.state, catalog, cityArea);
    if (passage) emit({ type: 'curtain', isClosed: false });
    journey = passage = null;
    placePlayer(savedWhere);
    saveWhere(savedWhere);
  });
  saveWhere(where);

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
    get visitables() {
      return visitables;
    },
    goTo,
    travelTo,
    enter,
    leave,
    unroll,
    steer(direction) {
      steering = direction && (direction.x !== 0 || direction.z !== 0) ? direction : null;
    },
    setView,
    applyLook,
    project(spot, height) {
      const { x, z } = pointOf(spot);
      const point = new Vector3(x, height, z).project(follower.camera);
      const side = point.z > 1 ? -1 : 1;
      return {
        left: (point.x * side * 0.5 + 0.5) * canvas.clientWidth,
        top: (0.5 - point.y * side * 0.5) * canvas.clientHeight,
        visible: isOnSameGround(spot, where) && Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1,
      };
    },
    frame(ms) {
      followLook();
      if (!isReady || !actors) return;
      if (!show && !isEveryPieceDrawn(actors)) {
        rebuild();
        return;
      }
      const isBusy = show !== null || isPreparing(actors);
      const lowered = !isBusy && slowness.addFrame(ms) ? lowerQuality(quality) : quality;
      if (lowered !== quality) {
        const hasFewerTrees = lowered.trees !== quality.trees;
        quality = lowered;
        if (hasFewerTrees) {
          cityArea = buildWalkableCity();
          area = areaAround();
        }
        applyQuality();
      }
      const seconds = Math.min(ms / 1000, MAX_FRAME_SECONDS);
      continuePassage(seconds);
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
