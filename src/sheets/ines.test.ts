import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween } from '../core/geometry';
import { missionNotes } from '../core/hints';
import { describeVisit, pickLine } from '../core/lines';
import { buildCityArea, buildRoomArea, isUncovered, openPieces, SPEEDS } from '../core/movement';
import { VARIANT_NAMES } from '../core/names';
import { playUntil, solvingAction } from '../core/playthrough';
import { availableChapter, isAreaOpen, isStoryOver, rollStatus, starsOf, unrollPiece } from '../core/rules';
import type { Line, Spot, Step } from '../core/sheets';
import { visibleSigns } from '../core/signs';
import { frontOfPerson, listActors, listVisitables, nearestVisitable, toGround } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { activeChanges, advanceStory, helpTarget } from '../core/story';
import { buildStreetGraph, findRoute } from '../core/streets';
import { simulateTrip } from '../core/trips';

const catalog = loadCatalog();
const { ines } = catalog.stories;
const { chapters } = ines;
const { home, tower, 'video-shop': shop } = catalog.places;
const rooms = { home, tower, 'video-shop': shop };
const nodes = [catalog.pieces.town, ...Object.values(rooms).map(({ interior }) => interior!)].flatMap((area) => area.nodes);
const steps = chapters.flatMap((chapter) => chapter.steps);
const answers = steps.find((step) => step.kind === 'choose')!.options;

const variantsOf = (state: GameState): Record<string, string> => Object.fromEntries(activeChanges(state, catalog).map(({ node, variant }) => [node, variant]));
const afterNilo = playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-1' });
const playedTo = (chapter: string, step?: string, from = afterNilo) => playUntil(catalog, from, { story: 'ines', chapter, step });
const twoStars = playedTo('ines-2');
const teoOver = playUntil(catalog, twoStars, { story: 'teo', chapter: 'teo-3' });
const atTheTelevision = playedTo('ines-3', 'sea-television', teoOver);
const finished = playedTo('ines-3', undefined, teoOver);
const moments = chapters.flatMap((chapter) => chapter.steps.map((step) => ({ step, state: playedTo(chapter.id, step.id, chapter.id === 'ines-3' ? teoOver : afterNilo) })));
const shownIn = (state: GameState, id: string) => variantsOf(state)[id] ?? nodes.find((node) => node.id === id)!.variant;
const inesIn = (state: GameState) => listActors(catalog, state).find(({ id }) => id === 'ines')!.at;
const saidIn = (lines: Line[], state: GameState) => new Set(Array.from({ length: 14 }, (_, day) => pickLine(lines, state, catalog, new Date(2026, 11, 28 + day, 12))));
const signOf = (state: GameState) => visibleSigns(state, catalog).find((sign) => sign.kind === 'story' && sign.story === 'ines');

const FRAME_RATES = [60, 30, 20];
const paces = (speeds: { riding: number; walking: number }) => FRAME_RATES.flatMap((rate) => Object.values(speeds).map((speed) => ({ rate, speed })));
const spotsOf = (step: Step): Spot[] => [step.guide, ...(step.kind === 'find' ? [step.at] : [])];
const stops = moments.flatMap(({ step, state }) => spotsOf(step).map((spot) => ({ id: step.id, spot, state })));

type Point = Pick<Spot, 'x' | 'z'>;
type Look = (state: GameState) => GameState;

const LOOKS: [string, Look][] = [
  ['as the city is at that step', (state) => state],
  ['with all the changes', () => finished],
];

const roomOf = ({ area }: Spot) => (area in rooms ? rooms[area as keyof typeof rooms] : undefined);

function doorstepOf(spot: Spot): Spot {
  const room = roomOf(spot);
  return room ? { area: room.at.area, ...room.door } : spot;
}

const areaOf = (spot: Spot, state: GameState) => {
  const room = roomOf(spot);
  return room ? buildRoomArea(room, variantsOf(state)) : buildCityArea(catalog, state.unrolled, variantsOf(state));
};

function tripsOutside(from: Spot, to: Spot, state: GameState) {
  const city = buildCityArea(catalog, state.unrolled, variantsOf(state));
  const [start, end] = [from, to].map((spot) => toGround(doorstepOf(spot), catalog).point);
  const route = findRoute(buildStreetGraph(openPieces(catalog, state.unrolled)), start, end, city);
  return paces(SPEEDS.city).map(({ rate, speed }) => simulateTrip(start, route, city, speed, 1 / rate));
}

function tripsInside(from: Point, to: Spot, state: GameState) {
  const room = areaOf(to, state);
  return paces(SPEEDS.room).map(({ rate, speed }) => simulateTrip(from, [to], room, speed, 1 / rate));
}

const isMissed = (trips: { ended: string | null }[]) => trips.some(({ ended }) => ended !== 'arrived');

describe('the video shop', () => {
  it('is closed, with no sign of Ines, until the first chapter of Nilo is over', () => {
    const almost = playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-1', step: 'jar-back' });

    for (const state of [newGame(), almost]) {
      expect(isAreaOpen(state, catalog, 'video-shop')).toBe(false);
      expect(signOf(state)).toBeUndefined();
    }
    expect(shop.lockedLine).toMatch(/cassetta/);
  });

  it('opens after it, by day and by night, and Ines has her sign inside it', () => {
    for (const time of ['day', 'night'] as const) {
      const state = { ...afterNilo, time };
      expect(isAreaOpen(state, catalog, 'video-shop')).toBe(true);
      expect(signOf(state)).toMatchObject({ resident: 'ines', object: 'videotape', isFollowed: false, spot: catalog.residents.ines.at });
    }
  });

  it('shows the city from above and then the photos, one chapter at a time', () => {
    expect(shownIn(playedTo('ines-1', 'tape-recorder'), 'video-shop-television')).toBe('giant');
    expect(shownIn(playedTo('ines-1'), 'video-shop-television')).toBe('city-view');
    expect(shownIn(playedTo('ines-2', 'places-missing'), 'photo-wall')).toBeUndefined();
    expect(shownIn(twoStars, 'photo-wall')).toBe('with-photos');
  });

  it('opens its cinema at the end of the story, when the home television shows the city and Ines gets her house', () => {
    const looksIn = (state: GameState) => ['cinema-corner', 'home-television', 'house-2'].map((id) => shownIn(state, id));

    for (const state of [newGame(), twoStars, atTheTelevision]) expect(looksIn(state)).toEqual(['covered', undefined, 'closed']);
    expect(looksIn(finished)).toEqual(['open', 'home-city-view', 'lived-in']);
    expect(VARIANT_NAMES['cinema-corner']).toEqual(expect.arrayContaining(['covered', 'open']));
    expect(VARIANT_NAMES['tv-set']).toContain('home-city-view');
    expect(VARIANT_NAMES['friend-house']).toEqual(expect.arrayContaining(['closed', 'lived-in']));
  });
});

describe('the story of Ines', () => {
  it.each(['day', 'night'] as const)('gives two stars and two prizes with Nilo stopped at one star, by %s', (time) => {
    const end = playedTo('ines-2', undefined, { ...afterNilo, time });

    expect(end.time).toBe(time);
    expect(starsOf(end, catalog, 'ines')).toBe(2);
    expect(starsOf(end, catalog, 'nilo')).toBe(1);
    expect(end.items).toEqual(['ice-cream-lamp', 'tape-stack', 'city-poster']);
    expect(availableChapter(end, catalog, 'ines')).toBeNull();
  });

  it.each(['day', 'night'] as const)('gives three stars and three prizes when it is played to the end, by %s', (time) => {
    const end = playedTo('ines-3', undefined, { ...teoOver, time });

    expect(chapters.map((chapter) => chapter.time)).toEqual([undefined, undefined, undefined]);
    expect(end.time).toBe(time);
    expect(starsOf(end, catalog, 'ines')).toBe(3);
    expect(isStoryOver(teoOver, catalog, 'ines')).toBe(false);
    expect(isStoryOver(end, catalog, 'ines')).toBe(true);
    expect(end.items).toEqual([...teoOver.items, 'video-recorder']);
    expect(end.items).toEqual(expect.arrayContaining(['tape-stack', 'city-poster']));
  });

  it('waits for the story of Teo before its last chapter, and the note says whom to help', () => {
    const niloOver = playUntil(catalog, twoStars, { story: 'nilo', chapter: 'nilo-3' });
    const inWood = unrollPiece(niloOver, catalog, 'wood');
    const teoHalfway = playUntil(catalog, inWood, { story: 'teo', chapter: 'teo-2', step: 'lantern-handle' });
    const noteOf = (state: GameState) => missionNotes(state, catalog).find((note) => note.kind === 'story' && note.story === 'ines');
    const waits = [
      { state: twoStars, waitsFor: { resident: 'nilo' } },
      { state: niloOver, waitsFor: { roll: 'wood' } },
      { state: inWood, waitsFor: { resident: 'teo' } },
      { state: teoHalfway, waitsFor: { resident: 'teo' } },
    ];

    for (const { state, waitsFor } of waits) {
      expect(signOf(state)).toBeUndefined();
      expect(helpTarget(state, catalog, 'ines')).toBeNull();
      expect(noteOf(state)).toMatchObject({ waitsFor, goal: '' });
    }
    expect(availableChapter(teoOver, catalog, 'ines')?.id).toBe('ines-3');
    expect(signOf(teoOver)).toMatchObject({ resident: 'ines', needs: null, spot: catalog.residents.ines.at });
    expect(noteOf(teoOver)).toMatchObject({ waitsFor: null, goal: steps.find(({ id }) => id === 'sea-ines')!.goal });
  });

  it('gets the beach ready to unroll at its very end, and then only the finale is left', () => {
    const onTheBeach = unrollPiece(finished, catalog, 'beach');

    expect([twoStars, teoOver, atTheTelevision, finished].map((state) => rollStatus(state, catalog, 'beach'))).toEqual(['locked', 'locked', 'locked', 'ready']);
    expect(missionNotes(finished, catalog)).toEqual([{ kind: 'roll', piece: 'beach' }]);
    expect(rollStatus(onTheBeach, catalog, 'beach')).toBe('open');
    expect(missionNotes(onTheBeach, catalog)).toMatchObject([{ kind: 'story', story: 'finale', waitsFor: null }]);
  });

  it('is the last of the three: three houses are lived in and the other four stay closed', () => {
    const houses = catalog.pieces.town.nodes.filter(({ shape }) => shape === 'friend-house').map(({ id }) => [id, shownIn(finished, id)]);

    expect(Object.fromEntries(houses)).toEqual({
      'house-1': 'lived-in',
      'house-2': 'lived-in',
      'house-3': 'lived-in',
      'house-4': 'closed',
      'house-5': 'closed',
      'house-6': 'closed',
      'house-7': 'closed',
    });
  });

  it('keeps its place while the story of Nilo goes on, and the other way round', () => {
    const inesHalfway = playedTo('ines-1', 'tape-newsstand-piece');
    const niloHalfway = playUntil(catalog, inesHalfway, { story: 'nilo', chapter: 'nilo-2', step: 'taste-order' });
    const inesDone = playedTo('ines-2', undefined, niloHalfway);
    const bothDone = playUntil(catalog, inesDone, { story: 'nilo', chapter: 'nilo-3' });

    expect(niloHalfway.stories.ines).toEqual(inesHalfway.stories.ines);
    expect(inesDone.stories.nilo).toEqual(niloHalfway.stories.nilo);
    expect(starsOf(bothDone, catalog, 'nilo')).toBe(3);
    expect(starsOf(bothDone, catalog, 'ines')).toBe(2);
    expect(variantsOf(bothDone)).toMatchObject({ kiosk: 'festive', 'photo-wall': 'with-photos', 'video-shop-television': 'city-view' });
  });

  it('keeps the ids that the saved games hold', () => {
    expect(chapters.map(({ id }) => id)).toEqual(['ines-1', 'ines-2', 'ines-3']);
    expect(steps.map(({ id }) => id)).toEqual([
      ...['tape-ines', 'tape-shelf-piece', 'tape-newsstand-piece', 'tape-roundabout-piece', 'tape-order', 'tape-recorder'],
      ...['places-ines', 'places-star', 'places-court', 'places-windmill', 'places-missing'],
      ...['sea-ines', 'sea-case', 'sea-telescope', 'sea-ines-tower', 'sea-television'],
    ]);
    expect(answers.map(({ id }) => id)).toEqual(['blue', 'sand', 'waves']);
  });

  it('comes to the sea with every answer, and ends in the same way', () => {
    const atTheQuestion = playedTo('ines-2', 'places-missing');

    for (const { id, reply } of answers) {
      expect(reply, id).toMatch(/il mare non c’è/);
      const end = advanceStory(atTheQuestion, catalog, { type: 'choose', story: 'ines', option: id }).state;
      expect(end.items, id).toEqual(twoStars.items);
      expect(variantsOf(end), id).toEqual(variantsOf(twoStars));
    }
  });

  it('names Teo and the wood only in the last chapter, and never tells who filmed the tape', () => {
    const { lines, ...resident } = catalog.residents.ines;
    const beforeTheSea = JSON.stringify([chapters.slice(0, 2), shop, resident, lines.filter(({ when }) => !when?.storyDone)]);

    expect(beforeTheSea).not.toMatch(/Teo|faro|bosco/i);
    expect(JSON.stringify(catalog)).not.toMatch(/Adele/i);
  });

  it('says of the house, of the corner, of the television and of Ines only what is true before and after the end', () => {
    const cases = [
      ...['house-2', 'cinema-corner', 'home-television'].map((id) => ({ id, lines: nodes.find((node) => node.id === id)!.lines! })),
      { id: 'ines', lines: catalog.residents.ines.lines },
      { id: 'baker', lines: catalog.residents.baker.lines },
    ];

    for (const { id, lines } of cases) {
      const onlyAfter = lines.filter(({ when }) => when?.storyDone === 'ines' || when?.stars?.atLeast === 3).map(({ text }) => text);
      const before = [twoStars, atTheTelevision].flatMap((state) => (['day', 'night'] as const).flatMap((time) => [...saidIn(lines, { ...state, time })]));
      const after = [...saidIn(lines, { ...finished, time: 'day' })];

      expect(onlyAfter.length, id).toBeGreaterThan(0);
      expect(before.filter((text) => onlyAfter.includes(text)), id).toEqual([]);
      expect(before.filter((text) => /abit|mare|è aperto/i.test(text)), id).toEqual([]);
      expect(after, id).toEqual(expect.arrayContaining(onlyAfter));
      expect(after.filter((text) => /chius|telo|puntini|non è ancora|chissà|verrà/i.test(text)), id).toEqual([]);
    }
  });

  it('calls the corner by a name that is good when it is covered and when it is open', () => {
    for (const state of [twoStars, finished]) {
      const corner = listVisitables(catalog, state, variantsOf(state)).find(({ id }) => id === 'cinema-corner')!;
      expect(describeVisit(corner, state, catalog, new Date(2026, 11, 28)).title).toBe('Angolo di Ines');
    }
  });

  it('takes Ines to the tower and to the home of the player only while she is needed there', () => {
    const areas = chapters[2].steps.map(({ id }) => inesIn(moments.find(({ step }) => step.id === id)!.state).area);

    expect(areas).toEqual(['video-shop', 'tower', 'tower', 'tower', 'home']);
    for (const { step, state } of moments) expect(inesIn(state), step.id).toEqual(step.cast?.[0].at ?? catalog.residents.ines.at);
    expect(inesIn(finished)).toEqual(catalog.residents.ines.at);
  });

  it('leaves Ines in her shop with a life of her own', () => {
    const { at, lines, onlyInStory } = catalog.residents.ines;

    expect(at.area).toBe('video-shop');
    expect(onlyInStory).toBeUndefined();
    expect(new Set(lines.flatMap(({ when }) => when?.season ?? [])).size).toBe(4);
    expect(lines.filter(({ when }) => !when).length).toBeGreaterThanOrEqual(2);
  });

  it('stops the player beside Ines, at the same place as a tap on her', () => {
    const meetings = moments.filter(({ step }) => 'resident' in step);

    expect(meetings).toHaveLength(5);
    for (const { step, state } of meetings) {
      const front = frontOfPerson(inesIn(state));
      expect(step.guide.area, step.id).toBe(front.area);
      expect(distanceBetween(step.guide, front), step.id).toBeLessThan(0.01);
    }
  });

  it('asks for the order where the last piece was, so that a closed puzzle can be opened again', () => {
    const index = steps.findIndex(({ kind }) => kind === 'order');
    const before = steps[index - 1];

    expect(before.kind === 'find' && before.at).toEqual(steps[index].guide);
    expect(advanceStory(playedTo('ines-1', steps[index].id), catalog, solvingAction('ines', steps[index])).state.stories.ines.step).toBe(steps[index + 1].id);
  });
});

describe('the trips of the story of Ines', () => {
  it.each(LOOKS)('reach every step in a room from its way in, %s', (_, look) => {
    const inside = stops.flatMap(({ id, spot, state }) => {
      const room = roomOf(spot);
      return room ? [{ id, spot, state: look(state), entry: room.interior!.entry }] : [];
    });

    expect(new Set(inside.map(({ spot }) => spot.area))).toEqual(new Set(Object.keys(rooms)));
    expect(inside.length).toBeGreaterThanOrEqual(11);
    expect(inside.filter(({ spot, state }) => !isUncovered(areaOf(spot, state), spot)).map(({ id }) => id)).toEqual([]);
    expect(inside.filter(({ entry, spot, state }) => isMissed(tripsInside(entry, spot, state))).map(({ id }) => id)).toEqual([]);
  });

  it.each(LOOKS)('go from each step to the next one, %s', (_, look) => {
    const missed = stops.slice(1).filter(({ spot, state }, index) => {
      const from = stops[index].spot;
      const isSameRoom = roomOf(spot) !== undefined && from.area === spot.area;
      return isMissed(isSameRoom ? tripsInside(from, spot, look(state)) : tripsOutside(from, spot, look(state)));
    });

    expect(missed.map(({ id }) => id)).toEqual([]);
  });

  it('reach every step in the city, and the door of every room, from the shop and from home', () => {
    const doors: Spot[] = [shop, home].map(({ at, door }) => ({ area: at.area, ...door }));
    const isFar = ({ spot }: { spot: Spot }, door: Spot) => distanceBetween(doorstepOf(spot), door) > 0;

    expect(stops.filter(({ spot }) => spot.area === 'town').length).toBeGreaterThanOrEqual(7);
    expect(stops.filter(({ spot, state }) => !isUncovered(areaOf(doorstepOf(spot), state), toGround(doorstepOf(spot), catalog).point)).map(({ id }) => id)).toEqual([]);
    expect(stops.filter((stop) => doors.some((door) => isFar(stop, door) && isMissed(tripsOutside(door, stop.spot, stop.state)))).map(({ id }) => id)).toEqual([]);
  });

  it('stop near enough to use what the step asks for', () => {
    const uses = moments.flatMap(({ step, state }) => (step.kind === 'use' ? [{ step, state }] : []));
    const missed = uses.filter(({ step, state }) => {
      const { guide } = step;
      const room = roomOf(guide);
      const visitables = listVisitables(catalog, state, variantsOf(state));
      const trips = room ? tripsInside(room.interior!.entry, guide, state) : tripsOutside({ area: 'town', ...shop.door }, guide, state);
      return trips.some(({ at }) => nearestVisitable({ area: guide.area, ...at }, visitables, catalog)?.id !== step.node);
    });

    expect(uses).toHaveLength(7);
    expect(missed.map(({ step }) => step.id)).toEqual([]);
  });

  it('come close enough to everybody and everything in the rooms at every step', () => {
    const missed = [...moments.map(({ state }) => state), finished].flatMap((state) =>
      listVisitables(catalog, state, variantsOf(state)).flatMap((visitable) => {
        const { front, id } = visitable;
        const entry = roomOf(front)?.interior!.entry;
        const isTooFar = entry && tripsInside(entry, front, state).some(({ at }) => nearestVisitable({ area: front.area, ...at }, [visitable], catalog) === null);
        return isTooFar ? [`${state.stories.ines?.step}: ${id}`] : [];
      }),
    );

    expect(missed).toEqual([]);
  });

  it('leave free the other side of the newsstand, for a story still to come', () => {
    const piece = steps.find(({ id }) => id === 'tape-newsstand-piece')!;

    expect(piece.kind === 'find' && piece.at.x).toBeLessThan(catalog.places.newsstand.at.x - 3);
  });
});
