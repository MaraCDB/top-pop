import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween } from '../core/geometry';
import { buildCityArea, buildRoomArea, isUncovered, SPEEDS } from '../core/movement';
import { VARIANT_NAMES } from '../core/names';
import { playUntil, solvingAction } from '../core/playthrough';
import { availableChapter, cityLevel, rollStatus, starsOf } from '../core/rules';
import type { Spot, Step } from '../core/sheets';
import { frontOfPerson, listActors, listVisitables, nearestVisitable } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { activeChanges, advanceStory } from '../core/story';
import { buildStreetGraph, findRoute } from '../core/streets';
import { simulateTrip } from '../core/trips';

const catalog = loadCatalog();
const { chapters } = catalog.stories.nilo;
const { park } = catalog.places;
const { entry, nodes } = park.interior!;
const steps = chapters.flatMap((chapter) => chapter.steps);
const nameChoice = steps.find((step) => step.kind === 'choose')!;
const optionIds = nameChoice.options.map(({ id }) => id);

const variantsOf = (state: GameState): Record<string, string> => Object.fromEntries(activeChanges(state, catalog).map(({ node, variant }) => [node, variant]));
const playedTo = (chapter: string, step?: string) => playUntil(catalog, newGame(), { story: 'nilo', chapter, step });

function finishedWith(option: string): GameState {
  const chosen = advanceStory(playedTo('nilo-2', nameChoice.id), catalog, { type: 'choose', story: 'nilo', option });
  return playUntil(catalog, chosen.state, { story: 'nilo', chapter: 'nilo-3' });
}

const finished = finishedWith(optionIds[0]);

const NARROW_HALF_WIDTH = 5.6;
const HEAD_WIDTH = 1.9;
const FRAME_RATES = [60, 30, 20];
const paces = (speeds: { riding: number; walking: number }) => FRAME_RATES.flatMap((rate) => Object.values(speeds).map((speed) => ({ rate, speed })));

function spotsOf(step: Step): Spot[] {
  return [step.guide, ...(step.kind === 'find' ? [step.at] : [])];
}

describe('the story of Nilo', () => {
  it('ends with three stars, three prizes and the ribbon of the wood', () => {
    expect(starsOf(finished, catalog, 'nilo')).toBe(3);
    expect(finished.items).toEqual(['ice-cream-lamp', 'flavour-poster', 'mini-kiosk']);
    expect(rollStatus(finished, catalog, 'wood')).toBe('ready');
    expect(availableChapter(finished, catalog, 'nilo')).toBeNull();
  });

  it('keeps the wood rolled up until the last chapter is over', () => {
    expect(rollStatus(playedTo('nilo-3', 'party-together'), catalog, 'wood')).toBe('locked');
  });

  it('starts each chapter as soon as the one before is over, always by day', () => {
    expect(availableChapter(newGame(), catalog, 'nilo')?.id).toBe('nilo-1');
    expect(cityLevel(playedTo('nilo-1'), catalog)).toBe(1);
    expect(availableChapter(playedTo('nilo-1'), catalog, 'nilo')?.id).toBe('nilo-2');
    expect(availableChapter(playedTo('nilo-2'), catalog, 'nilo')?.id).toBe('nilo-3');
    expect(chapters.map(({ time }) => time)).toEqual(['day', 'day', 'day']);
  });

  it('keeps the ids that the saved games hold', () => {
    expect(chapters.map(({ id }) => id)).toEqual(['nilo-1', 'nilo-2', 'nilo-3']);
    expect(steps.map(({ id }) => id)).toEqual([
      ...['jar-nilo', 'jar-freezer', 'jar-spoon', 'jar-newsagent', 'jar-found', 'jar-back'],
      ...['taste-nilo', 'taste-baker', 'taste-pizza-maker', 'taste-newsagent', 'taste-order', 'taste-name'],
      ...['party-nilo', 'party-box', 'party-bunting', 'party-cone', 'party-florist', 'party-together'],
    ]);
    expect(optionIds).toEqual(['pyjamas', 'sofa', 'saturday']);
  });

  it('changes the park and the house of Nilo one chapter at a time', () => {
    const house = catalog.pieces.town.nodes.find(({ id }) => id === 'house-1')!;
    const houseIn = (state: GameState) => variantsOf(state)['house-1'] ?? house.variant;

    expect(variantsOf(playedTo('nilo-1'))).toEqual({ kiosk: 'with-jar' });
    expect(houseIn(playedTo('nilo-3', 'party-together'))).toBe('closed');
    expect(houseIn(finished)).toBe('lived-in');
    expect(variantsOf(finished).kiosk).toBe('festive');
  });

  it('shows one blackboard at a time, a different one for each name', () => {
    const boards = nodes.filter(({ shape }) => shape === 'blackboard');
    const shownIn = (state: GameState) =>
      boards.map((node) => ({ ...node, variant: variantsOf(state)[node.id] ?? node.variant })).filter(({ variant }) => variant !== 'hidden');
    const chosen = optionIds.map((id) => shownIn(finishedWith(id)));

    expect(shownIn(newGame()).map(({ id }) => id)).toEqual(['blackboard']);
    expect(chosen.map((shown) => shown.length)).toEqual([1, 1, 1]);
    expect(chosen.flat().map(({ label }) => label)).toEqual(['Pigiama', 'Divano', 'Sabato']);
    expect(chosen.flat().map(({ variant }) => variant)).toEqual(VARIANT_NAMES.blackboard);
    expect(new Set(boards.map(({ x, z, scale }) => `${x} ${z} ${scale}`)).size).toBe(1);
  });

  it('asks in each step of the second chapter only for the shop of that step', () => {
    const shops = { 'taste-baker': /forno/i, 'taste-pizza-maker': /pizzeria/i, 'taste-newsagent': /edicola/i };

    for (const [id, shop] of Object.entries(shops)) {
      const { goal, hints } = steps.find((step) => step.id === id)!;
      const others = Object.values(shops).filter((other) => other !== shop);
      expect([goal, ...hints].join(' ')).toMatch(shop);
      expect(others.filter((other) => other.test([goal, ...hints].join(' '))), id).toEqual([]);
    }
  });

  it('gathers Nilo and the four shopkeepers at the party, each with room around', () => {
    const { cast = [] } = steps.at(-1)!;

    expect(cast.map(({ resident }) => resident).sort()).toEqual(['baker', 'florist', 'newsagent', 'nilo', 'pizza-maker']);
    expect(cast.every(({ at }) => at.area === 'park')).toBe(true);
    const distances = cast.flatMap((one, index) => cast.slice(index + 1).map((other) => distanceBetween(one.at, other.at)));
    expect(Math.min(...distances)).toBeGreaterThanOrEqual(1.4);
  });

  it('shows the player, Nilo and all the guests side by side on a narrow screen, with no face behind another head', () => {
    const { cast = [], guide } = steps.at(-1)!;
    const columns = [guide, ...cast.map(({ at }) => at)].map(({ x }) => x).sort((first, second) => first - second);

    expect(columns[0]).toBeGreaterThanOrEqual(guide.x - NARROW_HALF_WIDTH + HEAD_WIDTH / 2);
    expect(columns.at(-1)).toBeLessThanOrEqual(guide.x + NARROW_HALF_WIDTH - HEAD_WIDTH / 2);
    expect(Math.min(...columns.slice(1).map((x, index) => x - columns[index]))).toBeGreaterThanOrEqual(1.4);
  });

  it('stops the player beside whoever talks, at the same place as a tap on them', () => {
    const meetings = chapters.flatMap((chapter) =>
      chapter.steps.flatMap((step) => {
        if (!('resident' in step)) return [];
        const actor = listActors(catalog, playedTo(chapter.id, step.id)).find(({ id }) => id === step.resident)!;
        return [{ id: step.id, guide: step.guide, front: frontOfPerson(actor.at) }];
      }),
    );

    expect(meetings).toHaveLength(11);
    for (const { id, guide, front } of meetings) {
      expect(guide.area, id).toBe(front.area);
      expect(distanceBetween(guide, front), id).toBeLessThan(0.01);
    }
  });

  it('sends the player to the end of the road and leaves Nilo with a life of his own', () => {
    const last = steps.at(-1)!;
    const { lines } = catalog.residents.nilo;

    expect(last.kind === 'talk' && last.lines.at(-1)).toMatch(/In fondo alla strada, a est/);
    expect(lines.length).toBeGreaterThanOrEqual(6);
    expect(new Set(lines.flatMap(({ when }) => when?.season ?? [])).size).toBe(4);
    expect(lines.filter(({ when }) => !when).length).toBeGreaterThanOrEqual(2);
    expect(lines.filter(({ text }) => /Teo|Ines/.test(text))).toEqual([]);
  });

  it('goes on in the same way after every answer', () => {
    for (const option of optionIds) expect(finishedWith(option).items, option).toEqual(finished.items);
    expect(advanceStory(playedTo('nilo-1', steps[0].id), catalog, solvingAction('nilo', steps[0])).state.stories.nilo.step).toBe(steps[1].id);
  });
});

describe('the trips of the story of Nilo', () => {
  const parkSpots = steps.flatMap(spotsOf).filter(({ area }) => area === 'park');
  const parkStates: [string, Record<string, string>][] = [
    ['as it starts', {}],
    ...optionIds.map((id): [string, Record<string, string>] => [`with all the changes and the name ${id}`, variantsOf(finishedWith(id))]),
  ];

  it.each(parkStates)('reach every step in the park from the way in, %s', (_, variants) => {
    const room = buildRoomArea(park, variants);
    const missed = paces(SPEEDS.room).flatMap(({ rate, speed }) =>
      parkSpots.filter((spot) => simulateTrip(entry, [spot], room, speed, 1 / rate).ended !== 'arrived').map((spot) => ({ spot, rate, speed })),
    );

    expect(parkSpots.length).toBeGreaterThan(6);
    expect(parkSpots.filter((spot) => !isUncovered(room, spot))).toEqual([]);
    expect(missed).toEqual([]);
  });

  it('come close enough to everybody and everything in the park at every step', () => {
    const states = [...chapters.flatMap((chapter) => chapter.steps.map((step) => playedTo(chapter.id, step.id))), ...optionIds.map(finishedWith)];
    const missed = states.flatMap((state) => {
      const variants = variantsOf(state);
      const room = buildRoomArea(park, variants);
      const visitables = listVisitables(catalog, state, variants).filter(({ front }) => front.area === 'park');
      return visitables.flatMap((visitable) =>
        paces(SPEEDS.room)
          .map(({ rate, speed }) => simulateTrip(entry, [visitable.front], room, speed, 1 / rate).at)
          .filter((at) => nearestVisitable({ area: 'park', ...at }, [visitable], catalog) === null)
          .map(() => `${state.stories.nilo.step}: ${visitable.id}`),
      );
    });

    expect(states).toHaveLength(steps.length + optionIds.length);
    expect(missed).toEqual([]);
  });

  it.each(parkStates)('go from each step in the park to the next one, %s', (_, variants) => {
    const room = buildRoomArea(park, variants);
    const stops = steps.flatMap((step) => spotsOf(step).map((spot) => ({ id: step.id, spot })));
    const legs = stops.slice(1).flatMap(({ id, spot }, index) => (spot.area === 'park' && stops[index].spot.area === 'park' ? [{ id, from: stops[index].spot, to: spot }] : []));
    const missed = paces(SPEEDS.room).flatMap(({ rate, speed }) =>
      legs.filter(({ from, to }) => simulateTrip(from, [to], room, speed, 1 / rate).ended !== 'arrived').map(({ id }) => ({ id, rate, speed })),
    );

    expect(legs.length).toBeGreaterThan(3);
    expect(missed).toEqual([]);
  });

  it('stop beside the box of the party, which is in full view, near enough to pick it up', () => {
    const area = buildCityArea(catalog, [], {});
    const graph = buildStreetGraph([catalog.pieces.town]);
    const { guide } = steps.find(({ id }) => id === 'party-box')!;
    const visitables = listVisitables(catalog, playedTo('nilo-3', 'party-box'));
    const missed = [park.door, catalog.places.home.door].flatMap((from) =>
      paces(SPEEDS.city)
        .map(({ rate, speed }) => simulateTrip(from, findRoute(graph, from, guide, area), area, speed, 1 / rate).at)
        .filter((at) => nearestVisitable({ area: 'town', ...at }, visitables, catalog)?.id !== 'bunting-box'),
    );

    expect(missed).toEqual([]);
  });

  it('reach from the park the spoon, the box and the shops of the story', () => {
    const area = buildCityArea(catalog, [], {});
    const graph = buildStreetGraph([catalog.pieces.town]);
    const targets = steps.flatMap(spotsOf).filter(({ area: ground }) => ground === 'town');
    const missed = targets.flatMap((target) => {
      const route = findRoute(graph, park.door, target, area);
      return paces(SPEEDS.city).filter(({ rate, speed }) => simulateTrip(park.door, route, area, speed, 1 / rate).ended !== 'arrived').map((pace) => ({ target, ...pace }));
    });

    expect(targets.length).toBeGreaterThanOrEqual(8);
    expect(targets.filter((target) => !isUncovered(area, target))).toEqual([]);
    expect(missed).toEqual([]);
  });
});
