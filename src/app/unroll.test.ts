import { describe, expect, it } from 'vitest';
import { distanceBetween, toWorld } from '../core/geometry';
import { buildCityArea, openPieces, SPEEDS } from '../core/movement';
import { rollStatus, unrollPiece } from '../core/rules';
import { newGame } from '../core/state';
import { buildStreetGraph, findRoute } from '../core/streets';
import { simulateTrip } from '../core/trips';
import { FakeStorage } from '../test/fake-storage';
import { loadCatalog } from './catalog';
import { createGame } from './game';

const catalog = loadCatalog();
const readyCatalog = { ...catalog, pieces: { ...catalog.pieces, wood: { ...catalog.pieces.wood, opens: { cityLevel: 0 } } } };

describe('the wood to unroll', () => {
  it('stays closed while Nilo has not three stars', () => {
    const state = newGame();

    expect(rollStatus(state, catalog, 'wood')).toBe('locked');
    expect(unrollPiece(state, catalog, 'wood')).toBe(state);
  });

  it('is open in the save right after the tap, and the streets reach it', () => {
    const storage = new FakeStorage();
    const game = createGame(readyCatalog, storage, () => new Date());
    expect(rollStatus(game.state, readyCatalog, 'wood')).toBe('ready');
    game.change((state) => unrollPiece(state, readyCatalog, 'wood'));

    const { state } = createGame(readyCatalog, storage, () => new Date());
    expect(state.unrolled).toEqual(['wood']);

    const area = buildCityArea(readyCatalog, state.unrolled, {});
    const from = { x: 40, z: 0 };
    const to = toWorld(readyCatalog.pieces.wood.anchor, { x: 24.6, z: 4.6 });
    const route = findRoute(buildStreetGraph(openPieces(readyCatalog, state.unrolled)), from, to, area);
    const trip = simulateTrip(from, route, area, SPEEDS.city.walking, 1 / 60);
    expect(route.at(-1)!.x).toBeGreaterThan(50);
    expect(trip.ended).toBe('arrived');
    expect(distanceBetween(trip.at, to)).toBeLessThan(0.5);
  });
});
