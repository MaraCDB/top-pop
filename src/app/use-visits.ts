import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { findZone } from '../core/areas';
import { describeVisit } from '../core/lines';
import type { RoomPanel } from '../core/names';
import type { GuestName } from '../core/sheets';
import { nearestVisitable, toGround, type Visitable } from '../core/spots';
import type { World, WorldEvent } from '../scene/world';
import { useTapSettle } from '../ui/use-tap-settle';
import type { Controls } from './controls';
import type { Game } from './game';
import { areaBehind, interact, type Interaction } from './interactions';
import { useGameValue } from './use-game-value';

export type PierPanel = 'fishing' | 'catches';

export interface Visits {
  near: Visitable | null;
  opened: Visitable | null;
  place: string | null;
  isCovered: boolean;
  settle: (handler: () => void) => () => void;
  openNear(): void;
  close(): void;
  leave(): void;
  stop(): void;
}

/**
 * Follows what the player can look at: `near` is the thing within reach and `opened` the one whose panel is open, only while the screen is `playing`.
 * The panel opens with `openNear`, or with a tap in the city: at once when the thing is within reach, otherwise on arrival, unless the player goes elsewhere. Opening stops the player and releases what is held down.
 * When a story needs the thing, `onStory` receives what the story does and no panel opens here. `onWardrobe` is called for the wardrobe that changes the look and `onRoomPanel` receives the panel that a thing of a room opens. Otherwise `onGame` receives the guest game that the thing opens, a place that can be entered, a door and the stairs open no panel, because the player goes through, `onPier` receives the panel of the fishing rod or of the board of the catches, and the other things show their sentence.
 * `place` is the one the player is in, in its room or on its balcony, or null in the city, and `leave` goes back to the city. While the curtain is closed `isCovered` is true and nothing is near.
 * `settle` wraps the handlers of the buttons that change with the screen or with the panel, and `stop` ends a trip.
 */
export function useVisits(
  game: Game,
  world: World | null,
  controls: Controls,
  screen: string,
  onStory: (interaction: Interaction) => void,
  onGame: (name: GuestName) => void,
  onPier: (panel: PierPanel) => void,
  onWardrobe: () => void,
  onRoomPanel: (panel: RoomPanel) => void,
): Visits {
  const { catalog } = game;
  const [near, setNear] = useState<Visitable | null>(null);
  const [chosen, setChosen] = useState<Visitable | null>(null);
  const [isCovered, setIsCovered] = useState(false);
  const ground = useGameValue(game, ({ state }) => toGround(state.where, catalog).ground);
  const wanted = useRef<Visitable | null>(null);
  const isPlaying = screen === 'playing';
  const opened = isPlaying ? chosen : null;
  const settle = useTapSettle(`${opened ? 'visiting' : screen} ${ground}`);

  function stop(): void {
    wanted.current = null;
    world?.goTo(world.status.where);
  }

  function open(visitable: Visitable): void {
    stop();
    controls.releaseAll();
    const interaction = interact(visitable, game.state, catalog);
    const area = areaBehind(visitable, game.state, catalog);
    if (interaction) onStory(interaction);
    else if (visitable.changesLook) onWardrobe();
    else if (visitable.opensPanel) onRoomPanel(visitable.opensPanel);
    else if (visitable.playsGame) onGame(visitable.playsGame);
    else if (area) world?.enter(area);
    else if (visitable.kind === 'fishing' || visitable.kind === 'catches') onPier(visitable.kind);
    else if (describeVisit(visitable, game.state, catalog, game.now()).line) setChosen(visitable);
  }

  function updateNear(): void {
    setNear(world && nearestVisitable(world.status.where, world.visitables, catalog));
  }

  function handleEvent(event: WorldEvent): void {
    if (event.type === 'curtain') setIsCovered(event.isClosed);
    if (event.type === 'changed') updateNear();
    if (!world || !('target' in event)) return;
    const { type, target } = event;
    const visitable = world.visitables.find(({ kind, id }) => kind === target.kind && id === target.id) ?? null;
    if (type === 'arrived') {
      if (visitable && visitable.kind === wanted.current?.kind && visitable.id === wanted.current.id) open(visitable);
      return;
    }
    wanted.current = visitable;
    const isWithinReach = visitable && nearestVisitable(world.status.where, [visitable], catalog);
    const isFree = isPlaying && !opened;
    if (isFree && !isWithinReach) return;
    stop();
    if (isFree && visitable) settle(() => open(visitable))();
  }

  const latestHandler = useRef(handleEvent);
  latestHandler.current = handleEvent;
  useLayoutEffect(() => world?.on((event) => latestHandler.current(event)), [world]);

  useLayoutEffect(() => {
    updateNear();
    setIsCovered(false);
    return game.subscribe(updateNear);
  }, [game, world]);

  useLayoutEffect(() => {
    if (isPlaying) return;
    wanted.current = null;
    setChosen(null);
  }, [isPlaying]);

  return {
    near: isCovered ? null : near,
    opened,
    place: findZone(ground, catalog)?.place.id ?? null,
    isCovered,
    settle,
    openNear: settle(() => {
      if (near && !isCovered) open(near);
    }),
    close: settle(() => setChosen(null)),
    leave: settle(() => {
      controls.releaseAll();
      world?.leave();
    }),
    stop,
  };
}
