import { describe, expect, it } from 'vitest';
import { playUntil } from '../core/playthrough';
import { unrollPiece } from '../core/rules';
import { newGame, type GameState } from '../core/state';
import { threeStoriesCatalog } from '../test/three-stories';
import { lookoutPieces } from './lookout';

describe('lookoutPieces', () => {
  it('tells for each piece of the city if it is locked, ready to unroll or open', () => {
    const catalog = threeStoriesCatalog();
    const beachIn = (state: GameState) => lookoutPieces(state, catalog).find(({ piece }) => piece === 'beach')?.status;
    const inesDone = playUntil(catalog, newGame(), { story: 'ines', chapter: 'ines-3' });

    expect(lookoutPieces(newGame(), catalog).map(({ piece }) => piece)).toEqual(Object.keys(catalog.pieces));
    expect(beachIn(newGame())).toBe('locked');
    expect(beachIn(inesDone)).toBe('ready');
    expect(beachIn(unrollPiece(inesDone, catalog, 'beach'))).toBe('open');
  });
});
