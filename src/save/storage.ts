import { NEW_FLOWER_SHOP, repairFlowerShop, type FlowerShopSave } from '../core/flower-shop';
import { newGame, type GameState } from '../core/state';
import { readState } from './migrate';
import { isCount, isRecord } from './validate';

export const SAVE_KEY = 'top-pop:save';
export const FLOWER_SHOP_KEY = 'top-pop:flower-shop';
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

function readFlowerShopCopy(storage: Storage | null): FlowerShopSave {
  try {
    return repairFlowerShop(parseJson(storage?.getItem(FLOWER_SHOP_KEY) ?? ''));
  } catch {
    return NEW_FLOWER_SHOP;
  }
}

/**
 * Writes the second copy of the flower shop as it is, also when it is empty, so that what it held before cannot come back from it. An error while writing is ignored.
 */
export function replaceFlowerShopCopy(storage: Storage, flowerShop: FlowerShopSave): void {
  try {
    storage.setItem(FLOWER_SHOP_KEY, JSON.stringify(flowerShop));
  } catch {
    return;
  }
}

function keepFlowerShopCopy(storage: Storage, flowerShop: FlowerShopSave): void {
  if (flowerShop.state === null && flowerShop.seeds.length === 0) return;
  replaceFlowerShopCopy(storage, flowerShop);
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
 * When the save has no flower shop, or cannot be used at all, the flower shop comes from its second copy.
 * `canOverwrite` is false when the save could not be read or copied, so writing over it would lose it.
 */
export function loadGame(storage: Storage | null): LoadResult {
  const beginAgain = (): GameState => ({ ...newGame(), flowerShop: readFlowerShopCopy(storage) });
  let text: string | null;
  try {
    text = storage?.getItem(SAVE_KEY) ?? null;
  } catch {
    return { status: 'unreadable', state: beginAgain(), canOverwrite: false };
  }
  if (storage === null || text === null) return { status: 'empty', state: beginAgain(), canOverwrite: true };
  const save = parseJson(text);
  const state = readState(save);
  if (state !== null) {
    const hasFlowerShop = isRecord(save) && save.flowerShop !== undefined;
    return { status: 'ok', state: hasFlowerShop ? state : { ...state, flowerShop: readFlowerShopCopy(storage) }, canOverwrite: true };
  }
  return { status: 'unreadable', state: { ...beginAgain(), revision: revisionOf(save) }, canOverwrite: keepBrokenCopy(storage, text) };
}

/**
 * Writes the state with the next revision. Nothing is written when the device holds a higher revision than the state (`stale`),
 * or when the state could not be read back, the storage refuses it, or an unreadable save cannot be copied aside (`failed`).
 * After a successful save, a flower shop that is not empty is also written in its second copy; an error there does not change the result.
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
    keepFlowerShopCopy(storage, nextSave.flowerShop);
    return 'saved';
  } catch {
    return 'failed';
  }
}
