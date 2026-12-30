import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { interact, interactWithStory } from '../app/interactions';
import { distanceBetween } from '../core/geometry';
import { missionNotes } from '../core/hints';
import { describeVisit } from '../core/lines';
import { layersFor, resolveLook } from '../core/look';
import { buildCityArea, createWalker, isUncovered, openPieces, SPEEDS, stepWalker } from '../core/movement';
import { playUntil, solvingAction } from '../core/playthrough';
import { availableChapter, cityLevel, isNextRollLocked, isStoryOver, starsOf, unrollPiece } from '../core/rules';
import type { Spot } from '../core/sheets';
import { visibleSigns } from '../core/signs';
import { frontOfPerson, listActors, listVisitables, nearestVisitable, toGround, visitPlace, visitUsableNode } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { activeChanges, advanceStory, helpTarget } from '../core/story';
import { buildStreetGraph, findRoute } from '../core/streets';
import { simulateTrip } from '../core/trips';
import { loadGame, saveGame } from '../save/storage';
import { FakeStorage } from '../test/fake-storage';

const catalog = loadCatalog();
const { finale } = catalog.stories;
const { steps } = finale.chapters[0];
const { anchor, nodes } = catalog.pieces.beach;
const TIMES = ['day', 'night'] as const;
const SEASON_DAYS = [new Date(2027, 0, 15), new Date(2027, 3, 15), new Date(2027, 6, 15), new Date(2027, 9, 15)];
const FRIENDS = ['baker', 'florist', 'ines', 'newsagent', 'nilo', 'pizza-maker', 'teo'];
const LOOKS_BEFORE_STEP = {
  'cinema-ines': [undefined, undefined, undefined],
  'cinema-cloth': [undefined, undefined, undefined],
  'cinema-lead': ['hung', undefined, undefined],
  'cinema-chairs': ['hung', 'plugged', undefined],
  'cinema-snack': ['hung', 'plugged', 'rows'],
  'cinema-film': ['hung', 'plugged', 'rows'],
};

const beachOpen = unrollPiece(playUntil(catalog, newGame(), { story: 'ines', chapter: 'ines-3' }), catalog, 'beach');
const playedTo = (step?: string) => playUntil(catalog, beachOpen, { story: 'finale', chapter: 'finale-1', step });
const finished = playedTo();
const moments = steps.map((step) => ({ step, state: playedTo(step.id) }));
const everyState = [beachOpen, ...moments.map(({ state }) => state), finished];

const variantsOf = (state: GameState): Record<string, string> => Object.fromEntries(activeChanges(state, catalog).map(({ node, variant }) => [node, variant]));
const looksOf = (state: GameState) => ['beach-screen', 'beach-projector', 'beach-chairs'].map((id) => variantsOf(state)[id]);
const visitablesOf = (state: GameState) => listVisitables(catalog, state, variantsOf(state));
const peopleOf = (state: GameState) => listActors(catalog, state).filter(({ kind }) => kind === 'resident');
const onTheBeach = (state: GameState) => peopleOf(state).filter(({ at }) => at.area === 'beach');
const atNoon = new Date(2027, 6, 15, 12);

function reopen(state: GameState): GameState {
  const storage = new FakeStorage();
  saveGame(storage, state);
  return loadGame(storage).state;
}

function tripsTo(from: Spot, to: Spot, state: GameState) {
  const city = buildCityArea(catalog, state.unrolled, variantsOf(state));
  const [start, end] = [from, to].map((spot) => toGround(spot, catalog).point);
  const route = findRoute(buildStreetGraph(openPieces(catalog, state.unrolled)), start, end, city);
  return [60, 30, 20].flatMap((rate) => Object.values(SPEEDS.city).map((speed) => simulateTrip(start, route, city, speed, 1 / rate)));
}

function walksTo(from: Spot, to: Spot, state: GameState) {
  const city = buildCityArea(catalog, state.unrolled, variantsOf(state));
  const [start, end] = [from, to].map((spot) => toGround(spot, catalog).point);
  const route = findRoute(buildStreetGraph(openPieces(catalog, state.unrolled)), start, end, city);
  return [60, 30, 20].flatMap((rate) =>
    Object.values(SPEEDS.city).map((speed) => {
      const path = [start];
      let walker = { ...createWalker(start), route };
      while (walker.route.length > 0 && path.length < 60 * rate) {
        walker = stepWalker(walker, { direction: null, speed }, city, 1 / rate).walker;
        path.push(walker.at);
      }
      return path;
    }),
  );
}

const isMissed = (trips: { ended: string | null }[]) => trips.some(({ ended }) => ended !== 'arrived');

describe('the finale on the beach', () => {
  it('waits for the open beach and for nothing else', () => {
    expect(availableChapter({ ...beachOpen, unrolled: ['wood'] }, catalog, 'finale')).toBeNull();
    expect(availableChapter(beachOpen, catalog, 'finale')?.id).toBe('finale-1');
    expect(missionNotes(beachOpen, catalog)).toMatchObject([{ story: 'finale', waitsFor: null, goal: steps[0].goal }]);
  });

  it('keeps the ids that the saved games hold', () => {
    expect(finale.chapters.map(({ id }) => id)).toEqual(['finale-1']);
    expect(steps.map(({ id, kind }) => [id, kind])).toEqual([
      ['cinema-ines', 'talk'],
      ['cinema-cloth', 'use'],
      ['cinema-lead', 'find'],
      ['cinema-chairs', 'order'],
      ['cinema-snack', 'choose'],
      ['cinema-film', 'use'],
    ]);
  });

  it('changes neither the stars nor the level of the city', () => {
    const scoreOf = (state: GameState) => [cityLevel(state, catalog), ...Object.keys(catalog.residents).map((id) => starsOf(state, catalog, id))];

    expect(cityLevel(beachOpen, catalog)).toBeGreaterThan(0);
    expect(scoreOf(finished)).toEqual(scoreOf(beachOpen));
  });

  it('gives the chair of the director, ends the story and locks the next roll', () => {
    expect(finished.items).toEqual([...beachOpen.items, 'directors-chair']);
    expect(everyState.map((state) => isStoryOver(state, catalog, 'finale'))).toEqual([...moments.map(() => false), false, true]);
    expect([beachOpen, finished].map((state) => isNextRollLocked(state, catalog))).toEqual([false, true]);
    expect(missionNotes(finished, catalog)).toEqual([]);
  });

  it('ends in the same way with every snack', () => {
    const snack = steps.find((step) => step.kind === 'choose')!;
    const replies = snack.options.map(({ reply }) => reply);

    expect(snack.options).toHaveLength(3);
    expect(new Set(replies).size).toBe(3);
    for (const { id } of snack.options) {
      const answered = advanceStory(playedTo(snack.id), catalog, { type: 'choose', story: 'finale', option: id }).state;
      const end = playUntil(catalog, answered, { story: 'finale', chapter: 'finale-1' });
      expect(end.stories.finale.choices, id).toEqual({ [snack.id]: id });
      expect(end.items, id).toEqual(finished.items);
      expect(looksOf(end), id).toEqual(looksOf(finished));
    }
  });

  it('takes only the order of the sheet: the small chairs, the tall ones, the projector', () => {
    const { step, state } = moments.find((moment) => moment.step.kind === 'order')!;
    const orders = [
      ['small', 'projector', 'tall'],
      ['tall', 'small', 'projector'],
      ['tall', 'projector', 'small'],
      ['projector', 'small', 'tall'],
      ['projector', 'tall', 'small'],
    ];

    expect(solvingAction('finale', step)).toMatchObject({ pieces: ['small', 'tall', 'projector'] });
    expect(advanceStory(state, catalog, solvingAction('finale', step)).state.stories.finale.step).toBe('cinema-snack');
    for (const pieces of orders) {
      expect(advanceStory(state, catalog, { type: 'order', story: 'finale', pieces })).toEqual({ state, events: [{ type: 'wrongOrder', story: 'finale' }] });
    }
  });

  it('never tells who filmed the tape', () => {
    expect(JSON.stringify(finale)).not.toMatch(/Adele|Popville/i);
    expect(JSON.stringify(finale)).toMatch(/Chissà chi l’ha filmato/);
  });
});

describe('the start of the finale', () => {
  const starts = { panel: null, action: { type: 'start', story: 'finale' } };

  it.each(TIMES)('comes from the sign, from the cloth and from where "take me there" leads, by %s', (time) => {
    const state = { ...beachOpen, time };
    const sign = visibleSigns(state, catalog).find((candidate) => candidate.kind === 'story' && candidate.story === 'finale')!;
    const cloth = visitablesOf(state).find(({ id }) => id === 'beach-screen')!;
    const arrival = nearestVisitable(helpTarget(state, catalog, 'finale')!.spot, visitablesOf(state), catalog)!;

    expect(sign).toMatchObject({ object: 'screen', resident: 'ines', spot: finale.signAt, isFollowed: true, needs: time === 'day' ? 'night' : null });
    expect(interactWithStory('finale', state, catalog)).toEqual(starts);
    expect(interact(cloth, state, catalog)).toEqual(starts);
    expect(describeVisit(cloth, state, catalog, atNoon).label).toBe(catalog.texts['start-finale']);
    expect(interact(arrival, state, catalog)).toEqual(starts);
    expect(advanceStory(state, catalog, { type: 'start', story: 'finale' }).state).toMatchObject({ time: 'night', followed: 'finale' });
  });

  it.each(TIMES)('does not come from Ines in her shop, who says one of her usual lines, by %s', (time) => {
    const state = { ...beachOpen, time };
    const ines = visitablesOf(state).find(({ kind, id }) => kind === 'resident' && id === 'ines')!;

    expect(ines.front.area).toBe('video-shop');
    expect(interact(ines, state, catalog)).toBeNull();
    expect(catalog.residents.ines.lines.map(({ text }) => text)).toContain(describeVisit(ines, state, catalog, atNoon).line);
  });

  it('leaves the boat its own line at every moment', () => {
    const boat = visitPlace(catalog.places.boat);

    for (const state of everyState.flatMap((moment) => TIMES.map((time) => ({ ...moment, time })))) {
      expect(nearestVisitable(boat.front, visitablesOf(state), catalog)).toEqual(boat);
      expect(interact(boat, state, catalog)).toBeNull();
      expect(describeVisit(boat, state, catalog, atNoon).line).toBe(catalog.places.boat.lockedLine);
    }
  });

  it('has Ines beside the cloth and far from the boat and from the fishing rod', () => {
    const visitables = visitablesOf(beachOpen);
    const distanceFrom = (id: string) => distanceBetween(finale.signAt!, visitables.find((visitable) => visitable.id === id)!.front);

    expect(distanceFrom('beach-screen')).toBeGreaterThanOrEqual(1.5);
    expect(distanceFrom('beach-screen')).toBeLessThanOrEqual(3);
    for (const id of ['boat', 'fishing-rod']) expect(distanceFrom(id), id).toBeGreaterThanOrEqual(6);
  });
});

describe('the cinema step by step', () => {
  it('changes its look as soon as each step is over', () => {
    expect(Object.fromEntries(moments.map(({ step, state }) => [step.id, looksOf(state)]))).toEqual(LOOKS_BEFORE_STEP);
    expect(looksOf(finished)).toEqual(['lit', 'on', 'rows']);
  });

  it('keeps the screen lit after the film by day and by night, in every season', () => {
    for (const date of SEASON_DAYS) {
      for (const time of TIMES) {
        expect(resolveLook(layersFor({ ...finished, time }, catalog, date)).variants['beach-screen'], `${date.toDateString()} ${time}`).toBe('lit');
      }
    }
  });

  it('shows the same look and the same people when the game is opened again', () => {
    for (const state of everyState) {
      const opened = reopen(state);
      expect(activeChanges(opened, catalog)).toEqual(activeChanges(state, catalog));
      expect(listActors(catalog, opened)).toEqual(listActors(catalog, state));
    }
  });

  it('has the seven friends at their places on the beach, and nobody there before and after', () => {
    for (const { step, state } of moments) {
      const places = Object.fromEntries(onTheBeach(state).map(({ id, at }) => [id, at]));
      expect(Object.keys(places).sort(), step.id).toEqual(FRIENDS);
      expect(places, step.id).toEqual(Object.fromEntries(step.cast!.map(({ resident, at }) => [resident, at])));
      expect(places.ines, step.id).toEqual(finale.signAt);
    }
    for (const time of TIMES) {
      const afterwards = { ...finished, time };
      expect(onTheBeach(afterwards)).toEqual([]);
      expect(peopleOf(afterwards)).toEqual(peopleOf({ ...beachOpen, time }));
    }
  });

  it('turns the friends to the screen for the film, and never who speaks with the player', () => {
    const turnedAt = (state: GameState) => peopleOf(state).flatMap(({ id, isTurned }) => (isTurned ? [id] : [])).sort();

    expect(turnedAt(moments.at(-1)!.state)).toEqual(FRIENDS.filter((id) => id !== 'ines'));
    for (const { step, state } of moments) if ('resident' in step) expect(turnedAt(state), step.id).not.toContain(step.resident);
  });

  it('keeps everybody out of the obstacles, out of each other and off the stops of the player', () => {
    const cinemaStops = ['beach-screen', 'beach-projector', 'beach-chairs'].map((id) => visitUsableNode('beach', false, true, nodes.find((node) => node.id === id)!, anchor).front);

    for (const { step, state } of moments) {
      const city = buildCityArea(catalog, state.unrolled, variantsOf(state));
      const people = onTheBeach(state);
      const stops: Spot[] = [...cinemaStops, step.guide, ...(step.kind === 'find' ? [step.at] : []), ...visitablesOf(state).filter(({ kind, front }) => kind === 'node' && front.area === 'beach').map(({ front }) => front)];
      expect(people.filter(({ at }) => !isUncovered(city, toGround(at, catalog).point)).map(({ id }) => id), step.id).toEqual([]);
      for (const [index, { id, at }] of people.entries()) {
        for (const other of people.slice(index + 1)) expect(distanceBetween(at, other.at), `${step.id}: ${id} and ${other.id}`).toBeGreaterThan(1.4);
        for (const stop of stops) expect(distanceBetween(at, stop), `${step.id}: ${id}`).toBeGreaterThan(1.4);
      }
    }
  });
});

describe('the trips of the finale', () => {
  const fromTown: Spot = visitPlace(catalog.places['video-shop']).front;
  const spots = moments.flatMap(({ step, state }) => [step.guide, ...(step.kind === 'find' ? [step.at] : [])].map((spot) => ({ id: step.id, spot, state })));

  it('stop beside Ines where a tap on her leads', () => {
    const front = frontOfPerson(finale.signAt!, anchor);

    for (const step of steps) if ('resident' in step) expect(distanceBetween(step.guide, front), step.id).toBeLessThan(0.01);
  });

  it.each([
    ['as the beach is at that step', (state: GameState) => state],
    ['as it is after the film', () => finished],
  ])('reach every step from the town, %s', (_, look) => {
    expect(spots.filter(({ spot, state }) => !isUncovered(buildCityArea(catalog, state.unrolled, variantsOf(look(state))), toGround(spot, catalog).point)).map(({ id }) => id)).toEqual([]);
    expect(spots.filter(({ spot, state }) => isMissed(tripsTo(fromTown, spot, look(state)))).map(({ id }) => id)).toEqual([]);
  });

  it('go from each step to the next one and back', () => {
    const pairs = spots.slice(1).map((to, index) => ({ from: spots[index], to }));

    expect(pairs.filter(({ from, to }) => isMissed(tripsTo(from.spot, to.spot, to.state))).map(({ to }) => to.id)).toEqual([]);
    expect(pairs.filter(({ from, to }) => isMissed(tripsTo(to.spot, from.spot, to.state))).map(({ to }) => to.id)).toEqual([]);
  });

  it('pass beside everybody and never through them', () => {
    const met = spots.flatMap(({ id, spot, state }, index) => {
      const people = onTheBeach(state).map((person) => ({ id: person.id, point: toGround(person.at, catalog).point }));
      return [fromTown, ...(index > 0 ? [spots[index - 1].spot] : [])]
        .flatMap((from) => walksTo(from, spot, state))
        .flatMap((path) => people.filter(({ point }) => path.some((at) => distanceBetween(at, point) < 0.95)).map((person) => `${id}: ${person.id}`));
    });

    expect([...new Set(met)]).toEqual([]);
  });

  it('reach every person and every thing of the beach at every step', () => {
    const missed = everyState.flatMap((state) => {
      const visitables = visitablesOf(state);
      return visitables
        .filter(({ front }) => front.area === 'beach')
        .flatMap(({ kind, id, front }) => (isMissed(tripsTo(fromTown, front, state)) ? [`${state.stories.finale?.step}: ${kind} ${id}`] : []));
    });

    expect(missed).toEqual([]);
  });

  it('have what the step needs in sight and first in reach at the end', () => {
    const wanted = moments.map(({ step, state }) => {
      const at = step.kind === 'find' ? step.at : step.guide;
      const { id, isNeeded } = nearestVisitable(at, visitablesOf(state), catalog)!;
      return [step.id, id, isNeeded];
    });

    expect(wanted).toEqual([
      ['cinema-ines', 'ines', true],
      ['cinema-cloth', 'beach-screen', true],
      ['cinema-lead', 'extension-lead', true],
      ['cinema-chairs', 'finale', true],
      ['cinema-snack', 'ines', true],
      ['cinema-film', 'beach-projector', true],
    ]);
  });

  it('do not bring the player onto the lead, which is to be found outside the cinema', () => {
    const lead = steps.find((step) => step.kind === 'find')!;

    expect(distanceBetween(lead.guide, lead.at)).toBeGreaterThanOrEqual(3);
    expect(lead.at.z).toBeLessThan(-2.5);
  });

  it('leave the puzzle in reach from where the lead was, so that a closed one can be opened again', () => {
    const lead = steps.find((step) => step.kind === 'find')!;
    const { step, state } = moments.find((moment) => moment.step.kind === 'order')!;

    for (const spot of [lead.at, step.guide]) expect(nearestVisitable(spot, visitablesOf(state), catalog)).toMatchObject({ kind: 'order', id: 'finale' });
  });
});
