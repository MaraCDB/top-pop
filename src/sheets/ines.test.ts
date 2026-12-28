import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween } from '../core/geometry';
import { buildCityArea, buildRoomArea, isUncovered, SPEEDS, type RoomArea } from '../core/movement';
import { VARIANT_NAMES } from '../core/names';
import { playUntil, solvingAction } from '../core/playthrough';
import { availableChapter, isAreaOpen, starsOf } from '../core/rules';
import type { Spot, Step } from '../core/sheets';
import { visibleSigns } from '../core/signs';
import { frontOfPerson, listActors, listVisitables, nearestVisitable } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { activeChanges, advanceStory } from '../core/story';
import { buildStreetGraph, findRoute } from '../core/streets';
import { simulateTrip } from '../core/trips';

const catalog = loadCatalog();
const { ines, nilo } = catalog.stories;
const { chapters } = ines;
const shop = catalog.places['video-shop'];
const { entry, nodes } = shop.interior!;
const steps = chapters.flatMap((chapter) => chapter.steps);
const answers = steps.find((step) => step.kind === 'choose')!.options;

const variantsOf = (state: GameState): Record<string, string> => Object.fromEntries(activeChanges(state, catalog).map(({ node, variant }) => [node, variant]));
const afterNilo = playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-1' });
const playedTo = (chapter: string, step?: string, from = afterNilo) => playUntil(catalog, from, { story: 'ines', chapter, step });
const finished = playedTo('ines-2');
const signOf = (state: GameState) => visibleSigns(state, catalog).find((sign) => sign.kind === 'story' && sign.story === 'ines');

const FRAME_RATES = [60, 30, 20];
const paces = (speeds: { riding: number; walking: number }) => FRAME_RATES.flatMap((rate) => Object.values(speeds).map((speed) => ({ rate, speed })));
const spotsOf = (step: Step): Spot[] => [step.guide, ...(step.kind === 'find' ? [step.at] : [])];
const stops = steps.flatMap((step) => spotsOf(step).map((spot) => ({ id: step.id, spot })));

const town = buildCityArea(catalog, [], {});
const streets = buildStreetGraph([catalog.pieces.town]);
const ROOM_LOOKS: [string, Record<string, string>][] = [
  ['as it starts', {}],
  ['with all the changes', variantsOf(finished)],
];

function missedInTown(from: Spot, to: Spot): { rate: number; speed: number }[] {
  const route = findRoute(streets, from, to, town);
  return paces(SPEEDS.city).filter(({ rate, speed }) => simulateTrip(from, route, town, speed, 1 / rate).ended !== 'arrived');
}

const missedInShop = (from: { x: number; z: number }, to: Spot, room: RoomArea) =>
  paces(SPEEDS.room).filter(({ rate, speed }) => simulateTrip(from, [to], room, speed, 1 / rate).ended !== 'arrived');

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
    const shownIn = (state: GameState, id: string) => variantsOf(state)[id] ?? nodes.find((node) => node.id === id)!.variant;

    expect(shownIn(playedTo('ines-1', 'tape-recorder'), 'video-shop-television')).toBe('giant');
    expect(shownIn(playedTo('ines-1'), 'video-shop-television')).toBe('city-view');
    expect(shownIn(playedTo('ines-2', 'places-missing'), 'photo-wall')).toBeUndefined();
    expect(shownIn(finished, 'photo-wall')).toBe('with-photos');
    expect(VARIANT_NAMES['cinema-corner']).toContain(shownIn(finished, 'cinema-corner'));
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

  it('is not over yet and says so', () => {
    expect(ines.isUnfinished).toBe(true);
    expect(chapters.map(({ time }) => time)).toEqual([undefined, undefined]);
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
    expect(chapters.map(({ id }) => id)).toEqual(['ines-1', 'ines-2']);
    expect(steps.map(({ id }) => id)).toEqual([
      ...['tape-ines', 'tape-shelf-piece', 'tape-newsstand-piece', 'tape-roundabout-piece', 'tape-order', 'tape-recorder'],
      ...['places-ines', 'places-star', 'places-court', 'places-windmill', 'places-missing'],
    ]);
    expect(answers.map(({ id }) => id)).toEqual(['blue', 'sand', 'waves']);
  });

  it('looks for objects that no step of Nilo has', () => {
    const objectsOf = (all: Step[]) => all.flatMap((step) => (step.kind === 'find' ? [step.object] : []));
    const objects = objectsOf(steps);
    const others = objectsOf(nilo.chapters.flatMap((chapter) => chapter.steps));

    expect(objects).toEqual(['tape-piece-shelf', 'tape-piece-newsstand', 'tape-piece-roundabout']);
    expect(objects.filter((object) => others.includes(object))).toEqual([]);
  });

  it('comes to the sea with every answer, and ends in the same way', () => {
    const atTheQuestion = playedTo('ines-2', 'places-missing');

    for (const { id, reply } of answers) {
      expect(reply, id).toMatch(/il mare non c’è/);
      const end = advanceStory(atTheQuestion, catalog, { type: 'choose', story: 'ines', option: id }).state;
      expect(end.items, id).toEqual(finished.items);
      expect(variantsOf(end), id).toEqual(variantsOf(finished));
    }
  });

  it('never tells who filmed the tape, or from where', () => {
    const texts = JSON.stringify([ines, shop, catalog.residents.ines]);

    expect(texts).not.toMatch(/Adele|Teo|faro|bosco/i);
  });

  it('leaves Ines in her shop with a life of her own', () => {
    const { at, lines, onlyInStory } = catalog.residents.ines;

    expect(at.area).toBe('video-shop');
    expect(onlyInStory).toBeUndefined();
    expect(new Set(lines.flatMap(({ when }) => when?.season ?? [])).size).toBe(4);
    expect(lines.filter(({ when }) => !when).length).toBeGreaterThanOrEqual(2);
  });

  it('stops the player beside Ines, at the same place as a tap on her', () => {
    const meetings = steps.filter((step) => 'resident' in step);
    const { at } = listActors(catalog, afterNilo).find(({ id }) => id === 'ines')!;

    expect(meetings).toHaveLength(3);
    for (const { id, guide } of meetings) expect(distanceBetween(guide, frontOfPerson(at)), id).toBeLessThan(0.01);
  });

  it('asks for the order where the last piece was, so that a closed puzzle can be opened again', () => {
    const index = steps.findIndex(({ kind }) => kind === 'order');
    const before = steps[index - 1];

    expect(before.kind === 'find' && before.at).toEqual(steps[index].guide);
    expect(advanceStory(playedTo('ines-1', steps[index].id), catalog, solvingAction('ines', steps[index])).state.stories.ines.step).toBe(steps[index + 1].id);
  });
});

describe('the trips of the story of Ines', () => {
  it.each(ROOM_LOOKS)('reach every step in the shop from the way in, %s', (_, variants) => {
    const room = buildRoomArea(shop, variants);
    const inside = stops.filter(({ spot }) => spot.area === 'video-shop');

    expect(inside.length).toBeGreaterThanOrEqual(6);
    expect(inside.filter(({ spot }) => !isUncovered(room, spot))).toEqual([]);
    expect(inside.filter(({ spot }) => missedInShop(entry, spot, room).length > 0)).toEqual([]);
  });

  it.each(ROOM_LOOKS)('go from each step to the next one, %s', (_, variants) => {
    const room = buildRoomArea(shop, variants);
    const missed = stops.slice(1).filter(({ spot }, index) => {
      const from = stops[index].spot;
      if (from.area === spot.area) return (spot.area === 'town' ? missedInTown(from, spot) : missedInShop(from, spot, room)).length > 0;
      const door: Spot = { area: 'town', ...shop.door };
      return (spot.area === 'town' ? missedInTown(door, spot) : missedInTown(from, door)).length > 0;
    });

    expect(missed).toEqual([]);
  });

  it('reach every step in the city from the shop and from home, on free ground', () => {
    const outside = stops.filter(({ spot }) => spot.area === 'town');
    const doors: Spot[] = [shop, catalog.places.home].map(({ door }) => ({ area: 'town', ...door }));

    expect(outside.length).toBeGreaterThanOrEqual(7);
    expect(outside.filter(({ spot }) => !isUncovered(town, spot))).toEqual([]);
    expect(outside.filter(({ spot }) => doors.some((door) => missedInTown(door, spot).length > 0))).toEqual([]);
  });

  it('stop near enough to use what the step asks for', () => {
    const uses = chapters.flatMap((chapter) => chapter.steps.flatMap((step) => (step.kind === 'use' ? [{ chapter: chapter.id, step }] : [])));
    const missed = uses.filter(({ chapter, step }) => {
      const visitables = listVisitables(catalog, playedTo(chapter, step.id));
      const isInShop = step.guide.area === 'video-shop';
      const area = isInShop ? buildRoomArea(shop, {}) : town;
      const from = isInShop ? entry : shop.door;
      const route = isInShop ? [step.guide] : findRoute(streets, from, step.guide, town);
      return paces(isInShop ? SPEEDS.room : SPEEDS.city).some(({ rate, speed }) => {
        const { at } = simulateTrip(from, route, area, speed, 1 / rate);
        return nearestVisitable({ area: step.guide.area, ...at }, visitables, catalog)?.id !== step.node;
      });
    });

    expect(uses).toHaveLength(4);
    expect(missed.map(({ step }) => step.id)).toEqual([]);
  });

  it('come close enough to everybody and everything in the shop at every step', () => {
    const states = [...chapters.flatMap((chapter) => chapter.steps.map((step) => playedTo(chapter.id, step.id))), finished];
    const missed = states.flatMap((state) => {
      const variants = variantsOf(state);
      const room = buildRoomArea(shop, variants);
      const visitables = listVisitables(catalog, state, variants).filter(({ front }) => front.area === 'video-shop');
      return visitables.flatMap((visitable) =>
        paces(SPEEDS.room)
          .map(({ rate, speed }) => simulateTrip(entry, [visitable.front], room, speed, 1 / rate).at)
          .filter((at) => nearestVisitable({ area: 'video-shop', ...at }, [visitable], catalog) === null)
          .map(() => `${state.stories.ines?.step}: ${visitable.id}`),
      );
    });

    expect(missed).toEqual([]);
  });

  it('leave free the other side of the newsstand, for a story still to come', () => {
    const piece = steps.find(({ id }) => id === 'tape-newsstand-piece')!;

    expect(piece.kind === 'find' && piece.at.x).toBeLessThan(catalog.places.newsstand.at.x - 3);
  });
});
