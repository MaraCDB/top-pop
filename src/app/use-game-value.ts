import { useLayoutEffect, useState } from 'preact/hooks';
import type { Game } from './game';

/**
 * Returns the part of the game that `select` reads, a plain value, and draws the component again only when that part changes, not at every step of the player.
 */
export function useGameValue<Value extends string | number | boolean>(game: Game, select: (game: Game) => Value): Value {
  const [value, setValue] = useState(() => select(game));
  useLayoutEffect(() => {
    const update = () => setValue(() => select(game));
    update();
    return game.subscribe(update);
  }, [game]);
  return value;
}
