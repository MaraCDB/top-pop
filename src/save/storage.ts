import { newGame, type GameState } from '../core/state';
import { readState } from './migrate';
import { isCount, isRecord } from './validate';

export const SAVE_KEY = 'top-pop:save';
export const BROKEN_KEY_PREFIX = 'top-pop:broken-';

export type SaveStatus = 'saved' | 'stale' | 'failed';

export interface LoadResult {
  status: 'empty' | 'ok' | 'unreadable';
  state: GameState;
  canOverwrite: boolean;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function revisionOf(save: unknown): number {
  return isRecord(save) && isCount(save.revision) ? save.revision : 0;
}

function keepBrokenCopy(storage: Storage, text: string): boolean {
  try {
    const isAlreadyKept = Array.from({ length: storage.length }, (_, index) => storage.key(index)).some(
      (key) => key?.startsWith(BROKEN_KEY_PREFIX) && storage.getItem(key) === text,
    );
    if (isAlreadyKept) return true;
    let stamp = Date.now();
    while (storage.getItem(`${BROKEN_KEY_PREFIX}${stamp}`) !== null) stamp += 1;
    storage.setItem(`${BROKEN_KEY_PREFIX}${stamp}`, text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Returns the browser local storage, or `null` when the browser denies access to it.
 */
export function openStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Loads the saved game. A save that cannot be used is copied aside and reported as `unreadable`, with a new game that keeps its revision.
 * `canOverwrite` is false when the save could not be read or copied, so writing over it would lose it.
 * `calm` is the initial value of the calm setting.
 */
export function loadGame(storage: Storage | null, calm = false): LoadResult {
  let text: string | null;
  try {
    text = storage?.getItem(SAVE_KEY) ?? null;
  } catch {
    return { status: 'unreadable', state: newGame(calm), canOverwrite: false };
  }
  if (storage === null || text === null) return { status: 'empty', state: newGame(calm), canOverwrite: true };
  const save = parseJson(text);
  const state = readState(save, calm);
  if (state !== null) return { status: 'ok', state, canOverwrite: true };
  return { status: 'unreadable', state: { ...newGame(calm), revision: revisionOf(save) }, canOverwrite: keepBrokenCopy(storage, text) };
}

/**
 * Writes the state with the next revision. Nothing is written when the device holds a higher revision than the state (`stale`),
 * or when the state could not be read back, the storage refuses it, or an unreadable save cannot be copied aside (`failed`).
 */
export function saveGame(storage: Storage | null, state: GameState): SaveStatus {
  const nextSave = { ...state, revision: state.revision + 1 };
  if (storage === null || readState(nextSave) === null) return 'failed';
  try {
    const savedText = storage.getItem(SAVE_KEY);
    if (savedText !== null) {
      const saved = parseJson(savedText);
      if (revisionOf(saved) > state.revision) return 'stale';
      if (readState(saved) === null && !keepBrokenCopy(storage, savedText)) return 'failed';
    }
    storage.setItem(SAVE_KEY, JSON.stringify(nextSave));
    return 'saved';
  } catch {
    return 'failed';
  }
}
