import { DEFAULT_BOTTOM_SHAPE, DEFAULT_TOP_SHAPE } from '../core/names';
import { playUntil } from '../core/playthrough';
import { unrollPiece } from '../core/rules';
import type { Catalog } from '../core/sheets';
import { newGame, type GameState } from '../core/state';
import { SAVE_KEY } from '../save/storage';
import { DEFAULT_LOOK } from '../scene/avatar';

const MEASURE_PLAYER: NonNullable<GameState['player']> = { name: 'Pop', look: { ...DEFAULT_LOOK, topShape: DEFAULT_TOP_SHAPE, bottomShape: DEFAULT_BOTTOM_SHAPE } };

/**
 * Returns the game the measure starts from: every chapter the beach waits for is played, the wood and the beach are open, the finale can be started and the character is already made.
 */
export function measureState(catalog: Catalog): GameState {
  return unrollPiece(playUntil(catalog, { ...newGame(), player: MEASURE_PLAYER }, { story: 'ines', chapter: 'ines-3' }), catalog, 'beach');
}

/**
 * Returns a storage that lives only in the memory of the page and holds the save of `measureState`: a game on it never reads or writes the real progress.
 */
export function measureStorage(catalog: Catalog): Storage {
  const entries = new Map([[SAVE_KEY, JSON.stringify(measureState(catalog))]]);
  return {
    get length() {
      return entries.size;
    },
    key: (index) => [...entries.keys()][index] ?? null,
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => void entries.set(key, value),
    removeItem: (key) => void entries.delete(key),
    clear: () => entries.clear(),
  };
}
