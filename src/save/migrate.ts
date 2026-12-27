import type { GameState } from '../core/state';
import { isCount, isRecord, validateState, type RawRecord } from './validate';

const UPGRADES: readonly ((save: RawRecord) => RawRecord)[] = [];

/**
 * Reads an untrusted value as a saved game of any version from 1 on, or returns `null` when it is broken or newer than this game.
 */
export function readState(value: unknown): GameState | null {
  if (!isRecord(value) || !isCount(value.version) || value.version < 1) return null;
  const save = UPGRADES.slice(value.version - 1).reduce((older, upgrade) => upgrade(older), value);
  return validateState(save);
}
