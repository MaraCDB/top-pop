import type { GameState } from '../core/state';
import { isCount, isRecord, validateState, type RawRecord } from './validate';

const UPGRADES: readonly ((save: RawRecord) => RawRecord)[] = [];
const CURRENT_VERSION = UPGRADES.length + 1;

/**
 * Reads an untrusted value as a saved game of any version from 1 on, or returns `null` when it is broken or newer than this game.
 * `calm` is the initial value of the calm setting, used when the saved one is broken.
 */
export function readState(value: unknown, calm = false): GameState | null {
  if (!isRecord(value) || !isCount(value.version) || value.version < 1 || value.version > CURRENT_VERSION) return null;
  const save = UPGRADES.slice(value.version - 1).reduce((older, upgrade) => upgrade(older), value);
  return validateState(save, calm);
}
