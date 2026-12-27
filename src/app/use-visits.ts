import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { listVisitables, nearestVisitable, type Visitable } from '../core/spots';
import type { World, WorldEvent } from '../scene/world';
import { useTapSettle } from '../ui/use-tap-settle';
import type { Controls } from './controls';
import type { Game } from './game';

export interface Visits {
  near: Visitable | null;
  opened: Visitable | null;
  settle: (handler: () => void) => () => void;
  openNear(): void;
  close(): void;
  stop(): void;
}

/**
 * Follows what the player can look at: `near` is the thing within reach and `opened` the one whose panel is open, only while the screen is `playing`.
 * The panel opens with `openNear`, or with a tap in the city: at once when the thing is within reach, otherwise on arrival, unless the player goes elsewhere. Opening stops the player and releases what is held down.
 * `settle` wraps the handlers of the buttons that change with the screen or with the panel, and `stop` ends a trip.
 */
export function useVisits(game: Game, world: World | null, controls: Controls, screen: string): Visits {
  const { catalog } = game;
  const visitables = useMemo(() => listVisitables(catalog, game.state.unrolled), [game, world]);
  const [near, setNear] = useState<Visitable | null>(null);
  const [chosen, setChosen] = useState<Visitable | null>(null);
  const wanted = useRef<Visitable | null>(null);
  const isPlaying = screen === 'playing';
  const opened = isPlaying ? chosen : null;
  const settle = useTapSettle(opened ? 'visiting' : screen);

  function stop(): void {
    wanted.current = null;
    world?.goTo(world.status.where);
  }

  function open(visitable: Visitable): void {
    stop();
    controls.releaseAll();
    setChosen(visitable);
  }

  function handleEvent(event: WorldEvent): void {
    if (event.type === 'failed' || !world) return;
    const { type, target } = event;
    const visitable = visitables.find(({ kind, id }) => kind === target.kind && id === target.id) ?? null;
    if (type === 'arrived') {
      if (visitable && visitable === wanted.current) open(visitable);
      return;
    }
    wanted.current = visitable;
    const isWithinReach = visitable && nearestVisitable(world.status.where, [visitable], catalog);
    if (!opened && !isWithinReach) return;
    stop();
    if (!opened && visitable) settle(() => open(visitable))();
  }

  const latestHandler = useRef(handleEvent);
  latestHandler.current = handleEvent;
  useLayoutEffect(() => world?.on((event) => latestHandler.current(event)), [world]);

  useLayoutEffect(() => {
    if (!world) return setNear(null);
    const update = () => setNear(nearestVisitable(world.status.where, visitables, catalog));
    update();
    return game.subscribe(update);
  }, [game, visitables, world]);

  useLayoutEffect(() => {
    if (!isPlaying) setChosen(null);
  }, [isPlaying]);

  return {
    near,
    opened,
    settle,
    openNear: settle(() => {
      if (near) open(near);
    }),
    close: settle(() => setChosen(null)),
    stop,
  };
}
