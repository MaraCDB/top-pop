import { Scene, Vector3, type Ray } from 'three';
import type { Game } from '../app/game';
import { findZone, listZones, roomSize, type Zone } from '../core/areas';
import { chooseShow, dayKey, seasonOf } from '../core/calendar';
import { distanceBetween, isInside, toLocal, toWorld } from '../core/geometry';
import { layersFor, resolveLook } from '../core/look';
import { buildCityArea, buildRoomArea, createWalker, NEXT_ROLL, openPieces, SPEEDS, stepWalker, type CityArea } from '../core/movement';
import { isNextRollLocked, isNextRollVisible, rollStatus } from '../core/rules';
import { canEnter, EXIT_REACH, exitOf, findSafeSpot, listActors, listVisitables, passageTo, toGround, visitPlace, wayTo, type Actor, type Visitable } from '../core/spots';
import type { PictureName } from '../core/names';
import type { AvatarLook, Look, PieceSheet, PlaceSheet, Point, Spot, UnrollShow as ShowSheet } from '../core/sheets';
import { buildStreetGraph, findRoute, sampleStreet } from '../core/streets';
import { CITY_AVATAR_SCALE, createAvatar, DEFAULT_LOOK, ROOM_AVATAR_SCALE, type Avatar } from './avatar';
import { runInSlices, type BuildStep } from './build-steps';
import { createFollowCamera, type View } from './camera';
import { createCast, type Cast } from './cast';
import { createCity, listHiddenPlants, type City } from './city';
import { poseOnStairs, type Climb } from './climb';
import { addLights, type Lights } from './lights';
import { lookoutPieces } from './lookout';
import { createPalette, updateOutlineWidth, type Palette } from './palette';
import { createFlock } from './particles';
import { distanceTo, findGround, findTarget, listenForTaps, rayThrough, type ScreenPoint, type Target } from './pick';
import { createPlaceView, type PlaceView } from './place-view';
import { createSlownessDetector, lowerQuality, type Quality } from './quality';
import { createRoll, type Roll } from './roll';
import { createWave } from './sea';
import { createStage, emptyScene } from './stage';
import { BALCONY_HEIGHT } from './toy-style';
import { createTraffic, LANE_SPACING, type Traffic } from './traffic';
import { createUnrollShow, type Finale, type UnrollShow } from './unroll-show';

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
  isTravelling: boolean;
  calls: number;
  triangles: number;
}

export interface World {
  readonly status: WorldStatus;
  readonly visitables: Visitable[];
  goTo(spot: Spot): void;
  travelTo(spot: Spot): void;
  enter(area: string): void;
  leave(): void;
  unroll(piece: string): void;
  skipShow(): void;
  steer(direction: Point | null): void;
  setView(view: View): void;
  applyLook(look: Look): void;
  previewPlayer(look: AvatarLook | null): void;
  turnPreview(angle: number): void;
  holdCast(isHeld: boolean): void;
  project(spot: Spot, height: number): { left: number; top: number; visible: boolean };
  frame(ms: number): void;
  resize(): void;
  dispose(): void;
  on(listener: (event: WorldEvent) => void): () => void;
}

interface Actors {
  cities: City[];
  rolls: Map<string, Roll>;
  nextRoll: Roll | null;
  prepared: Map<string, PreparedCity>;
  lights: Lights;
  avatar: Avatar;
  traffic: Traffic[];
  cast: Cast;
  palette: Palette;
  room: { place: PlaceSheet; view: PlaceView; picture: PictureName } | null;
}

interface PreparedCity {
  city: City;
  isComplete: boolean;
}

interface PassageInProgress {
  to: Spot;
  seconds: number;
  climb: Climb | null;
}

interface Show {
  piece: PieceSheet;
  roll: Roll;
  unrolling: UnrollShow | null;
}

const MAX_FRAME_SECONDS = 0.05;
const HIDDEN = 'hidden';
const RING = 'ring';
const SAME_SPOT = 0.01;
const COVER_SECONDS = 0.35;
const FLOCK_STARTS = { birds: 0.45, gulls: 0.6 };
const GULL_COLOR = '#7f93b2';
const SLAB = { halfWidth: 7.2, back: -3.5, front: 0 };
const SHOW_AIM = { start: 5.5, share: 0.38 };

const isSameSpot = (first: Spot, second: Spot) => first.area === second.area && distanceBetween(first, second) < SAME_SPOT;

/**
 * Builds the city on a canvas, a slice per frame, and resolves after its first complete drawing. It rejects when the device has no WebGL.
 * `onProgress` reaches the total only when a complete drawing is on the screen; after a lost graphics context it starts again from 0.
 * When that second building fails, the listeners get `failed` and the world can only be disposed of.
 * `movesOnRoadTap` tells whether a tap on the ground moves the player, as on a PC; a tap on a building always does.
 * The look follows the stories, the time and the date of the game by itself; `applyLook` puts another one until the next of these changes. A new crown of the plants builds the city again, from the loading screen.
 * `tapped` arrives when the trip to the building has already begun, so that a listener can stop it.
 * `goTo` walks on the ground where the player is, the city, a room or a balcony; `travelTo` also goes through the doors and up and down the stairs, waits for a curtain already closed, and ends when the player steers. `travelled` tells that such a trip has reached its spot, the same object given to `travelTo`; it never comes for a trip that ended earlier. `enter` takes the first passage on the way to an area, and `leave` goes from any part of a place back to the city. Both close a curtain with the `curtain` event, change the ground and open it again; the stairs between a room and its balcony have no curtain, because the player is seen climbing, and the spot changes only at their end. With the calm setting every passage is immediate. Walking on the doormat of a room leaves it.
 * `unroll` plays the show of a piece that the game has just opened: `unrolling` tells that it starts and `unrolled` that it is over, also when something interrupts it. Nobody moves meanwhile. With the calm setting the piece is open at once. `skipShow`, or a tap, ends the show at once, with the camera back on the player, but only when the contents of the piece are already up; before that it does nothing.
 * When every piece is open the roll of the next one waits to the north of the town: it appears at the end of the last show.
 * `previewPlayer` shows the player standing in a close-up, with the look it is given, until it is called with `null`: then the view, the pose and the look of the game come back. Meanwhile nobody walks and taps do nothing, and the city stays drawn behind. Calls with other looks only redraw the body of the player. The look of `game.state.player` is followed by the world: when it changes, the player is redrawn at the next frame. So is `game.state.picture`: the inside of the place is built again with it, and the player stays where it is. `turnPreview` turns the previewed player to an angle in radians (0 = facing the camera) and does nothing when no preview is on.
 * `holdCast` keeps the residents and the objects of this moment in the scene while the stories go on, until it is called with false. They are only drawn: `visitables` follows the stories, and nothing is saved.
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
  let where = findSafeSpot(game.state.where, game.state, catalog, cityArea, look.variants);
  let zone = findZone(where.area, catalog);
  let area = areaAround();
  let passage: PassageInProgress | null = null;
  let previewedLook: AvatarLook | null = null;
  let shownPlayerLook = playerLookOfGame();
  let view = viewAround();
  let visitables = listVisitables(catalog, game.state, look.variants);
  let savedWhere = where;
  let walker = createWalker(pointOf(where));
  let steering: Point | null = null;
  let destination: Target | null = null;
  let journey: Spot | null = null;
  let decorationTime = 0;
  let actors: Actors | null = null;
  let show: Show | null = null;
  let standing: Actor[] = [];
  let isCastHeld = false;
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

  function playerLookOfGame(): AvatarLook {
    return game.state.player?.look ?? DEFAULT_LOOK;
  }

  function pointOf(spot: Spot): Point {
    return toGround(spot, catalog).point;
  }

  function isOnSameGround(first: Spot, second: Spot): boolean {
    return toGround(first, catalog).ground === toGround(second, catalog).ground;
  }

  function placeAround(): PlaceSheet | null {
    return zone?.place ?? null;
  }

  function areaAround() {
    return zone ? buildRoomArea(zone.place, look.variants, zone.isBalcony) : cityArea;
  }

  function viewAround(): View {
    if (previewedLook) return 'creator';
    const next = passage?.climb ? findZone(passage.to.area, catalog) : zone;
    if (!next) return 'city';
    return next.isBalcony ? 'balcony' : 'room';
  }

  function floorHeight(floor: Zone | undefined): number {
    return floor?.isBalcony ? BALCONY_HEIGHT : 0;
  }

  function spotAt(point: Point): Spot {
    if (zone) return { area: zone.id, ...point };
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
    saveWhere(findSafeSpot(where, game.state, catalog, cityArea, look.variants));
    if (hasNewCrown && !work.signal.aborted) {
      rebuild();
      return;
    }
    if (actors) {
      updateLight(actors);
      if (actors.room) {
        actors.room.view.setLook(look);
        stage.refreshShadows();
      }
      const hasNewDrawings = actors.cities.map((city) => city.applyLook(look)).includes(true);
      if (hasNewDrawings) applyQuality();
    }
    refreshVisitables();
  }

  function updateLight({ lights, room }: Actors): void {
    lights.setLight(room?.view.lightFor(look) ?? look.light);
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
    if (!isCastHeld) standing = listActors(catalog, game.state);
    if (!actors) return;
    const placed = standing.flatMap((actor) => {
      const floor = findZone(actor.at.area, catalog);
      return floor?.place === zone?.place ? [{ ...actor, point: pointOf(actor.at), height: floorHeight(floor) }] : [];
    });
    if (actors.cast.show(placed, actors.room ? ROOM_AVATAR_SCALE : CITY_AVATAR_SCALE)) stage.refreshShadows();
  }

  function holdCast(isHeld: boolean): void {
    if (isHeld === isCastHeld) return;
    isCastHeld = isHeld;
    showCast();
  }

  function updateRolls(): void {
    if (!actors) return;
    for (const [id, roll] of actors.rolls) {
      const status = rollStatus(game.state, catalog, id);
      if (status === 'open') continue;
      roll.setStatus(status);
      if (status === 'ready') void prepareCity(catalog.pieces[id], actors);
    }
    if (isNextRollLocked(game.state, catalog)) actors.nextRoll?.setStatus('locked');
  }

  async function prepareCity(piece: PieceSheet, { prepared, palette }: Actors): Promise<void> {
    if (!isReady || prepared.has(piece.id)) return;
    const { signal } = work;
    try {
      const city = createCity(catalog, [piece], palette, look, signal);
      const preparing: PreparedCity = { city, isComplete: false };
      prepared.set(piece.id, preparing);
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
    if (!actors || !roll || show || zone || rollStatus(game.state, catalog, id) !== 'open') return;
    const piece = catalog.pieces[id];
    roll.setStatus('ready');
    void prepareCity(piece, actors);
    walker = createWalker(walker.at);
    destination = journey = null;
    show = { piece, roll, unrolling: null };
    if (!game.isCalm) setView('show');
    emit({ type: 'unrolling', piece: id });
  }

  function endShow(): void {
    if (!show) return;
    const { piece, unrolling } = show;
    show = null;
    if (unrolling) {
      unrolling.finish();
      actors?.rolls.delete(piece.id);
    }
    showNextRoll();
    setView(viewAround());
    stage.refreshShadows();
    slowness.reset();
    emit({ type: 'unrolled', piece: piece.id });
  }

  function showNextRoll(): void {
    if (!actors || actors.nextRoll || !isNextRollVisible(game.state, catalog)) return;
    actors.nextRoll = createRoll(NEXT_ROLL, actors.palette, isNextRollLocked(game.state, catalog) ? 'locked' : 'plain');
    actors.nextRoll.root.visible = !zone;
    scene.add(actors.nextRoll.root);
  }

  function skipShow(): void {
    if (!show?.unrolling?.hasContentsUp) return;
    endShow();
    follower.jump();
  }

  function createFinale(piece: PieceSheet, finish: ShowSheet['finish'] | undefined, length: number, palette: Palette): Finale | null {
    if (game.isCalm || !finish) return null;
    if (finish === 'wave') return createWave(piece, palette);
    const start = toWorld(piece.anchor, { x: length * FLOCK_STARTS[finish], z: 0 });
    return finish === 'gulls' ? createFlock(start, GULL_COLOR) : createFlock(start);
  }

  function startUnrolling({ piece, roll }: Show): UnrollShow | null {
    const ready = actors?.prepared.get(piece.id);
    if (!actors || !ready?.isComplete) return null;
    const { city } = ready;
    const length = Math.max(...piece.outline.map(([x]) => x));
    actors.prepared.delete(piece.id);
    actors.cities.push(city);
    scene.add(city.root);
    city.applyLook(look);
    city.showPlants(quality);
    const { pop = [], finish } = chooseShow(piece, seasonOf(game.now())) ?? {};
    const finale = createFinale(piece, finish, length, actors.palette);
    if (finale) scene.add(finale.mesh);
    return createUnrollShow(length, roll, city.reveal(pop), finale);
  }

  function continueShow(seconds: number): void {
    if (!show) return;
    show.unrolling ??= startUnrolling(show);
    const { unrolling } = show;
    if (!unrolling) return;
    if (unrolling.advance(game.isCalm ? Infinity : seconds)) stage.refreshShadows();
    if (unrolling.isOver) endShow();
  }

  function pointToWatch(): Point {
    if (!show || view !== 'show') return walker.at;
    return toWorld(show.piece.anchor, { x: SHOW_AIM.start + (show.unrolling?.front ?? 0) * SHOW_AIM.share, z: 0 });
  }

  const listRolls = ({ rolls, nextRoll }: Actors) => [...rolls.values(), ...(nextRoll ? [nextRoll] : [])];

  function buildRoom(place: PlaceSheet, palette: Palette): NonNullable<Actors['room']> {
    const { picture } = game.state;
    const roomView = createPlaceView(place, palette, lookoutPieces(game.state, catalog), picture);
    roomView.setLook(look);
    scene.add(roomView.root);
    return { place, view: roomView, picture };
  }

  function followPicture(): void {
    const room = actors?.room;
    if (!actors || !room || room.picture === game.state.picture) return;
    room.view.close();
    actors.room = buildRoom(room.place, actors.palette);
    stage.refreshShadows();
  }

  function showGround(): void {
    if (!actors) return;
    const place = placeAround();
    const isSamePlace = place !== null && actors.room?.place === place;
    if (actors.room && !isSamePlace) {
      actors.room.view.close();
      actors.room = null;
    }
    if (place && !actors.room) actors.room = buildRoom(place, actors.palette);
    for (const { root } of [...actors.cities, ...listRolls(actors), ...actors.traffic]) root.visible = !place;
    actors.avatar.setScale(place || previewedLook ? ROOM_AVATAR_SCALE : CITY_AVATAR_SCALE);
    updateLight(actors);
    setView(viewAround());
    if (!isSamePlace) follower.jump();
    showCast();
    stage.refreshShadows();
  }

  function setView(next: View): void {
    view = next;
    follower.setView(next, zone && roomSize(zone.place), floorHeight(zone));
  }

  function previewPlayer(preview: AvatarLook | null): void {
    if (!preview && !previewedLook) return;
    previewedLook = preview;
    setView(viewAround());
    if (!actors) return;
    const { avatar } = actors;
    const wanted = preview ?? playerLookOfGame();
    avatar.setStill(preview !== null);
    avatar.setScale(preview || zone ? ROOM_AVATAR_SCALE : CITY_AVATAR_SCALE);
    if (wanted !== shownPlayerLook) {
      avatar.setLook(wanted);
      shownPlayerLook = wanted;
      stage.refreshShadows();
    }
  }

  function turnPreview(angle: number): void {
    if (previewedLook) actors?.avatar.setFacing(angle);
  }

  function followPlayerLook(): void {
    const wanted = playerLookOfGame();
    if (!actors || previewedLook || wanted === shownPlayerLook) return;
    actors.avatar.setLook(wanted);
    shownPlayerLook = wanted;
  }

  function placePlayer(spot: Spot): void {
    const hasNewGround = !isOnSameGround(spot, where);
    where = spot;
    zone = findZone(where.area, catalog);
    area = areaAround();
    walker = createWalker(pointOf(where));
    destination = null;
    endShow();
    if (hasNewGround) {
      showGround();
      return;
    }
    setView(viewAround());
    follower.jump();
  }

  function crossTo(spot: Spot): void {
    const placeBefore = placeAround();
    savedWhere = spot;
    placePlayer(spot);
    if (placeAround() !== placeBefore) {
      actors?.room?.view.open();
      if (game.isCalm) actors?.room?.view.animate(Infinity);
    }
    slowness.reset();
    game.change((state) => ({ ...state, where: spot }));
    const next = journey;
    journey = null;
    if (next) travelTo(next);
  }

  function climbTo(spot: Spot): Climb | null {
    const end = findZone(spot.area, catalog);
    if (!zone || !end || end.place !== zone.place) return null;
    return { path: [walker.at, wayTo(spot, where, catalog), spot], isUp: end.isBalcony };
  }

  function pass(spot: Spot): void {
    if (passage) return;
    const climb = climbTo(spot);
    walker = createWalker(walker.at);
    destination = null;
    if (game.isCalm) {
      crossTo(spot);
      return;
    }
    passage = { to: spot, seconds: 0, climb };
    if (climb) setView(viewAround());
    else emit({ type: 'curtain', isClosed: true });
  }

  function continuePassage(seconds: number): void {
    if (!passage) return;
    passage.seconds += seconds;
    const { to, climb } = passage;
    if (climb) {
      const pose = poseOnStairs(climb, passage.seconds);
      if (pose) {
        walker = createWalker(pose.at);
        return;
      }
    } else if (passage.seconds < COVER_SECONDS) return;
    passage = null;
    crossTo(to);
    if (!climb) emit({ type: 'curtain', isClosed: false });
  }

  function enter(target: string): void {
    if (!Object.hasOwn(catalog.pieces, target) && !canEnter(game.state, catalog, target)) return;
    const next = passageTo(target, where, catalog);
    if (next) pass(next.landing);
  }

  function leave(): void {
    if (zone) pass(visitPlace(zone.place).front);
  }

  function followLook(): void {
    const sources = lookSources();
    if (sources.every((source, index) => source === dressedFor[index])) return;
    dressedFor = sources;
    applyLook(lookOfGame());
  }

  function updateScene(seconds: number, heading: Point | null): void {
    if (!actors) return;
    const pose = passage?.climb ? poseOnStairs(passage.climb, passage.seconds) : null;
    const { isCalm } = game;
    const { cities, rolls, avatar, traffic, room, cast } = actors;
    decorationTime = isCalm ? 0 : decorationTime + seconds;
    if (room?.view.animate(seconds)) stage.refreshShadows();
    avatar.root.visible = cast.root.visible = !room || room.view.isOpen;
    if (!room) {
      cities.forEach((city) => city.animate(decorationTime));
      rolls.forEach((roll) => roll.animate(decorationTime));
      continueShow(seconds);
    }
    cities.forEach((city) => city.showOutlines(quality.outlines, walker.at));
    if (!room) for (const { update } of traffic) update(seconds, walker.at);
    avatar.root.position.y = pose?.height ?? floorHeight(zone);
    avatar.update({ at: walker.at, heading: pose?.heading ?? heading, riding: game.state.riding && !pose }, seconds);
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
      shownPlayerLook = previewedLook ?? playerLookOfGame();
      const avatar = createAvatar(shownPlayerLook);
      avatar.setStill(previewedLook !== null);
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
      actors = { cities: [city], rolls, nextRoll: null, prepared: new Map(), lights, avatar, traffic, cast, palette, room: null };
      showNextRoll();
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
    if (!isOnSameGround(spot, where) && !zone && !canEnter(game.state, catalog, spot.area)) return;
    journey = spot;
    walkTo(wayTo(spot, where, catalog));
  }

  function moveTo(spot: Spot): void {
    if (isOnSameGround(spot, where)) goTo(spot);
    else travelTo(spot);
  }

  function isWaiting(): boolean {
    return show !== null || passage !== null || previewedLook !== null || actors?.room?.view.isOpen === false;
  }

  function withoutWayBack(tapped: Visitable): Visitable {
    if (tapped.leadsTo !== where.area) return tapped;
    return visitables.find(({ front, leadsTo }) => front.area === where.area && leadsTo === tapped.front.area) ?? tapped;
  }

  function spotUnder(ray: Ray): Spot | null {
    const slab = zone && listZones(zone.place).find(({ isBalcony }) => isBalcony);
    const above = slab ? findGround(ray, BALCONY_HEIGHT) : null;
    if (slab && above && Math.abs(above.x) < SLAB.halfWidth && above.z > SLAB.back && above.z < SLAB.front) return { area: slab.id, ...above };
    const ground = findGround(ray);
    if (!ground) return null;
    return zone ? { area: zone.place.id, ...ground } : spotAt(ground);
  }

  function handleTap(point: ScreenPoint): void {
    if (show) {
      skipShow();
      return;
    }
    if (!isReady || !actors || isWaiting()) return;
    const { cities, room, cast } = actors;
    const ray = rayThrough(follower.camera, point, { width: canvas.clientWidth, height: canvas.clientHeight });
    const scenery = room ? room.view.bodies : [...cities.flatMap(({ bodies }) => bodies), ...listRolls(actors).map(({ body }) => body)];
    const targets = visitables.flatMap((visitable) => {
      const { kind, id, front } = withoutWayBack(visitable);
      const bodies = visitable.kind === 'resident' || visitable.kind === 'object' ? cast.bodies : scenery;
      const body = bodies.find((candidate) => candidate.id === visitable.id);
      return body ? [{ target: { kind, id }, mesh: body.mesh, front }] : [];
    });
    const tapped = findTarget(ray, targets);
    if (tapped) {
      moveTo(tapped.front);
      emit({ type: 'tapped', target: tapped.target });
      return;
    }
    if (room && distanceTo(ray, room.view.exit.mesh) !== null) {
      moveTo(exitOf(room.place));
      return;
    }
    const spot = movesOnRoadTap ? spotUnder(ray) : null;
    if (spot) moveTo(spot);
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
        enter(trip.area);
      } else {
        journey = null;
        if (reached) emit({ type: 'arrived', target: reached });
        if (trip) emit({ type: 'travelled', spot: trip });
      }
    }
    if (zone && !zone.isBalcony && step.moved > 0 && distanceBetween(walker.at, exitOf(zone.place)) < EXIT_REACH) {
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
    savedWhere = findSafeSpot(game.state.where, game.state, catalog, cityArea, look.variants);
    if (passage && !passage.climb) emit({ type: 'curtain', isClosed: false });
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
      return { where, view, quality, isReady, isTravelling: journey !== null, ...stage.cost };
    },
    get visitables() {
      return visitables;
    },
    goTo,
    travelTo,
    enter,
    leave,
    unroll,
    skipShow,
    steer(direction) {
      steering = direction && (direction.x !== 0 || direction.z !== 0) ? direction : null;
    },
    setView,
    applyLook,
    previewPlayer,
    turnPreview,
    holdCast,
    project(spot, height) {
      const { x, z } = pointOf(spot);
      const point = new Vector3(x, height + floorHeight(findZone(spot.area, catalog)), z).project(follower.camera);
      const side = point.z > 1 ? -1 : 1;
      return {
        left: (point.x * side * 0.5 + 0.5) * canvas.clientWidth,
        top: (0.5 - point.y * side * 0.5) * canvas.clientHeight,
        visible: isOnSameGround(spot, where) && Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1,
      };
    },
    frame(ms) {
      followLook();
      followPlayerLook();
      followPicture();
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
