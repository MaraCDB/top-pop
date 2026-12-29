import { describe, expect, it } from 'vitest';
import { areaBehind, interact } from '../app/interactions';
import { loadCatalog } from '../app/catalog';
import { describeVisit } from '../core/lines';
import { buildRoomArea, createWalker, SPEEDS, stepWalker } from '../core/movement';
import { findBlockedSteps, playUntil } from '../core/playthrough';
import type { Point, Spot, Time } from '../core/sheets';
import { visibleSigns } from '../core/signs';
import { canEnter, exitOf, frontOfPerson, listActors, listVisitables, nearestVisitable } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { simulateTrip } from '../core/trips';

const catalog = loadCatalog();
const shop = catalog.places['flower-shop'];
const { florist } = catalog.residents;
const { entry, nodes } = shop.interior!;
const room = buildRoomArea(shop);
const door: Spot = { area: shop.at.area, ...shop.door };
const besideFlorist = frontOfPerson(florist.at);
const summerDay = new Date(2026, 5, 1);

const at = (time: Time, state: GameState): GameState => ({ ...state, time });
const awaited = playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-3', step: 'party-florist' });
const moments: [string, GameState][] = [
  ['by day', at('day', newGame())],
  ['at night', at('night', newGame())],
  ['by day with a story that looks for Fiorenza', at('day', awaited)],
  ['at night with a story that looks for Fiorenza', at('night', awaited)],
];

const nearestFrom = (spot: Spot, state: GameState) => nearestVisitable(spot, listVisitables(catalog, state), catalog);
const visitableInside = (id: string) => listVisitables(catalog, newGame()).find((visitable) => visitable.front.area === shop.id && visitable.id === id)!;
const floristIn = (state: GameState) => listActors(catalog, state).find(({ id }) => id === florist.id);

describe('the door of the flower shop', () => {
  it.each(moments)('is what the player finds in front of it and lets them in, %s', (_, state) => {
    const nearest = nearestFrom(door, state)!;

    expect(nearest).toMatchObject({ kind: 'place', id: shop.id });
    expect(canEnter(state, catalog, shop.id)).toBe(true);
    expect(interact(nearest, state, catalog)).toBeNull();
    expect(areaBehind(nearest, state, catalog)).toBe(shop.id);
    expect(describeVisit(nearest, state, catalog, summerDay).label).toBe('Entra: Fioraio');
  });
});

describe('Fiorenza', () => {
  it('is outside the shop by day, with her sentence, and away at night', () => {
    const day = at('day', newGame());
    const nearest = nearestFrom(besideFlorist, day)!;

    expect(nearest).toMatchObject({ kind: 'resident', id: florist.id });
    expect(describeVisit(nearest, day, catalog, summerDay)).toEqual({
      label: 'Parla con Fiorenza',
      title: 'Fiorenza',
      line: 'Parla piano, per favore: le violette stanno facendo il riposino.',
    });
    expect(floristIn(at('night', newGame()))).toBeUndefined();
    expect(floristIn(at('night', awaited))).toBeUndefined();
  });

  it.each<[Time, Time | null]>([
    ['day', null],
    ['night', 'day'],
  ])('has the sign of the story that looks for her at her place, not over the door: by %s it asks for %s', (time, needs) => {
    const signs = visibleSigns(at(time, awaited), catalog).filter((candidate) => candidate.kind === 'story' && candidate.resident === florist.id);

    expect(signs).toEqual([expect.objectContaining({ spot: florist.at, needs })]);
  });

  it('is needed by the story that looks for her', () => {
    expect(nearestFrom(besideFlorist, at('day', awaited))).toMatchObject({ kind: 'resident', id: florist.id, isNeeded: true });
  });

  it('blocks no story', () => {
    expect(findBlockedSteps(catalog)).toEqual([]);
  });
});

describe('the room of the flower shop', () => {
  const bench = visitableInside('flower-bench');
  const shelf = visitableInside('flower-shelf');
  const paces = [60, 30, 20].flatMap((rate) => Object.values(SPEEDS.room).map((speed) => ({ rate, speed })));

  it('opens the flower game from the bench of Vasco', () => {
    expect(bench.playsGame).toBe('flower-shop');
    expect(nearestVisitable(bench.front, listVisitables(catalog, newGame()), catalog)).toEqual(bench);
    expect(describeVisit(bench, newGame(), catalog, summerDay).label).toBe('Gioca con Vasco');
  });

  it('keeps on its shelf the six sentences that the shop had at the door', () => {
    expect(shop.lines).toEqual([]);
    expect(nodes.find(({ id }) => id === shelf.id)!.lines).toEqual([
      { text: 'Le margherite si girano sempre verso la pala eolica. Chissà che cosa vedono.' },
      { text: 'Un cactus ha vinto la gara di abbracci. Nessuno ha voluto arrivare secondo.' },
      { text: 'Di notte i girasoli chiudono gli occhi. Domani ricominciano a cercare il sole.', when: { time: 'night' } },
      { text: 'È primavera: i tulipani sono arrivati tutti insieme e adesso litigano per la vetrina.', when: { season: 'spring' } },
      { text: 'Qualcuno ha ordinato un mazzo di margherite per il chiosco dei gelati.', when: { stars: { resident: 'nilo', atLeast: 1 } } },
      { text: 'La fioraia ha dedicato un vaso a Nilo. La pianta cresce solo se le racconti una barzelletta.', when: { stars: { resident: 'nilo', atLeast: 3 } } },
    ]);
    expect(describeVisit(shelf, newGame(), catalog, summerDay).label).toBe('Guarda: Mensola dei vasi');
  });

  it('lets the player walk from the entry to the bench, to the shelf and back to the exit', () => {
    const legs: [string, Point, Point][] = [
      ['entry to bench', entry, bench.front],
      ['bench to shelf', bench.front, shelf.front],
      ['shelf to exit', shelf.front, exitOf(shop)],
    ];
    const missed = legs.flatMap(([leg, from, to]) =>
      paces.filter(({ rate, speed }) => simulateTrip(from, [to], room, speed, 1 / rate).ended !== 'arrived').map((pace) => ({ leg, ...pace })),
    );

    expect(missed).toEqual([]);
  });

  it.each(Object.entries(SPEEDS.room))('keeps Vasco within reach of whoever walks straight up from the entry and goes on pushing against the bench, %s', (_, speed) => {
    let walker = createWalker(entry);
    for (let frame = 0; frame < 180; frame++) walker = stepWalker(walker, { direction: { x: 0, z: -1 }, speed }, room, 1 / 60).walker;

    expect(nearestVisitable({ area: shop.id, ...walker.at }, listVisitables(catalog, newGame()), catalog)?.id).toBe('flower-bench');
  });
});
