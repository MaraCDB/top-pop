import { playUntil } from '../core/playthrough';
import { unrollPiece } from '../core/rules';
import type { Catalog } from '../core/sheets';
import { newGame, type GameState } from '../core/state';
import { SAVE_KEY } from '../save/storage';

/**
 * Returns the game the measure starts from: every chapter the beach waits for is played, the wood and the beach are open and the finale can be started.
 */
export function measureState(catalog: Catalog): GameState {
  return unrollPiece(playUntil(catalog, newGame(), { story: 'ines', chapter: 'ines-3' }), catalog, 'beach');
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
