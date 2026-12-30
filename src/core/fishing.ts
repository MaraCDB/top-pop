import type { Catalog, CatchSheet } from './sheets';
import type { GameState } from './state';

export interface Fishing {
  phase: 'idle' | 'waiting' | 'bite' | 'caught' | 'missed';
  left: number;
  catchId: string | null;
}

const WAIT_SECONDS = { min: 2, max: 5 };
const BITE_SECONDS = { usual: 1.2, calm: 2.4 };
const MISSED_SECONDS = 0.4;
const NEW_CATCH_CHANCE = 0.6;

/**
 * The fishing before the first throw.
 */
export const NOT_FISHING: Fishing = { phase: 'idle', left: 0, catchId: null };

/**
 * Throws the line: the bite comes after 2 to 5 seconds. `random` gives numbers from 0 to 1, as in `pull`.
 */
export function castLine(random: () => number): Fishing {
  return { phase: 'waiting', left: WAIT_SECONDS.min + random() * (WAIT_SECONDS.max - WAIT_SECONDS.min), catchId: null };
}

/**
 * Lets `dt` seconds pass: after the wait comes the bite, whole however long the step was, and after the bite the catch has escaped. The bite lasts 1.2 seconds, or 2.4 with `isCalm`. After an escape `left` runs down from 0.4 to 0 and the phase stays: until 0 it is too early for a new throw. When nothing is left to run down nothing changes.
 */
export function tickFishing(fishing: Fishing, dt: number, isCalm: boolean): Fishing {
  if (fishing.left === 0) return fishing;
  const left = Math.max(0, fishing.left - dt);
  if (left > 0 || fishing.phase === 'missed') return { ...fishing, left };
  return fishing.phase === 'waiting'
    ? { phase: 'bite', left: isCalm ? BITE_SECONDS.calm : BITE_SECONDS.usual, catchId: null }
    : { phase: 'missed', left: MISSED_SECONDS, catchId: null };
}

/**
 * Pulls the line: during the bite something is caught, and more often than not it is a thing never caught before. In every other phase nothing changes.
 */
export function pull(fishing: Fishing, { album }: GameState, { catches }: Catalog, random: () => number): Fishing {
  if (fishing.phase !== 'bite') return fishing;
  const ids = Object.keys(catches);
  const known = ids.filter((id) => album.catches.includes(id));
  const unknown = ids.filter((id) => !album.catches.includes(id));
  const isNew = known.length === 0 || (unknown.length > 0 && random() < NEW_CATCH_CHANCE);
  const group = isNew ? unknown : known;
  return { phase: 'caught', left: 0, catchId: group[Math.floor(random() * group.length)] };
}

/**
 * Puts a catch in the album. One that is already there leaves the state as it is.
 */
export function addCatch(state: GameState, id: string): GameState {
  const { album } = state;
  return album.catches.includes(id) ? state : { ...state, album: { ...album, catches: [...album.catches, id] } };
}

/**
 * Returns every catch of the game in the order of its number, and tells which ones are in the album.
 */
export function listCatches({ album }: GameState, { catches }: Catalog): { sheet: CatchSheet; isCaught: boolean }[] {
  return Object.values(catches)
    .sort((first, second) => first.number - second.number)
    .map((sheet) => ({ sheet, isCaught: album.catches.includes(sheet.id) }));
}

/**
 * Writes how many catches of the game are in the album: `text` has the places `{count}` and `{total}`.
 */
export function countCatches(text: string, state: GameState, catalog: Catalog): string {
  const catches = listCatches(state, catalog);
  return text.replace('{count}', String(catches.filter(({ isCaught }) => isCaught).length)).replace('{total}', String(catches.length));
}
