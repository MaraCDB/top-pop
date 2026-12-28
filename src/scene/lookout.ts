import { rollStatus } from '../core/rules';
import type { Catalog } from '../core/sheets';
import type { GameState } from '../core/state';

export interface LookoutPiece {
  piece: string;
  status: ReturnType<typeof rollStatus>;
}

/**
 * Returns how each piece of the city looks from the top of the tower: still rolled up, ready for the player to unroll, or open.
 */
export function lookoutPieces(state: GameState, catalog: Catalog): LookoutPiece[] {
  return Object.keys(catalog.pieces).map((piece) => ({ piece, status: rollStatus(state, catalog, piece) }));
}
