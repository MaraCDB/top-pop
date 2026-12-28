import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween } from '../core/geometry';
import { pickLine } from '../core/lines';
import { buildCityArea, buildRoomArea, isUncovered, SPEEDS } from '../core/movement';
import { playUntil, solvingAction } from '../core/playthrough';
import { availableChapter, isAreaOpen, isStoryOver, starsOf, unrollPiece } from '../core/rules';
import type { Spot, Step } from '../core/sheets';
import { visibleSigns } from '../core/signs';
import { frontOfPerson, listActors, listVisitables, nearestVisitable, toGround } from '../core/spots';
import { newGame, type GameState } from '../core/state';
import { activeChanges, advanceStory, helpTarget } from '../core/story';
import { buildStreetGraph, findRoute } from '../core/streets';
import { simulateTrip } from '../core/trips';

const catalog = loadCatalog();
const { teo } = catalog.stories;
const { chapters } = teo;
const { tower } = catalog.places;
const { entry, nodes } = tower.interior!;
const steps = chapters.flatMap((chapter) => chapter.steps);
const answers = steps.find((step) => step.kind === 'choose')!.options;
const outdoorNodes = Object.values(catalog.pieces).flatMap((piece) => piece.nodes);

const variantsOf = (state: GameState): Record<string, string> => Object.fromEntries(activeChanges(state, catalog).map(({ node, variant }) => [node, variant]));
const shownIn = (state: GameState, id: string) => variantsOf(state)[id] ?? [...outdoorNodes, ...nodes].find((node) => node.id === id)!.variant;
const afterNilo = playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-3' });
const inWood = unrollPiece(afterNilo, catalog, 'wood');
const playedTo = (chapter: string, step?: string, from = inWood) => playUntil(catalog, from, { story: 'teo', chapter, step });
const finished = playedTo('teo-3');
const signOf = (state: GameState) => visibleSigns(state, catalog).find((sign) => sign.kind === 'story' && sign.story === 'teo');
const isTeoAround = (state: GameState) => listActors(catalog, state).some(({ id }) => id === 'teo');

const FRAME_RATES = [60, 30, 20];
const paces = (speeds: { riding: number; walking: number }) => FRAME_RATES.flatMap((rate) => Object.values(speeds).map((speed) => ({ rate, speed })));
const spotsOf = (step: Step): Spot[] => [step.guide, ...(step.kind === 'find' ? [step.at] : [])];
const stops = chapters.flatMap((chapter) => chapter.steps.flatMap((step) => spotsOf(step).map((spot) => ({ chapter: chapter.id, id: step.id, spot }))));
const isInTower = ({ area }: Spot) => area === 'tower';
const towerDoor: Spot = { area: tower.at.area, ...tower.door };
const homeDoor: Spot = { area: 'town', ...catalog.places.home.door };

const streets = buildStreetGraph([catalog.pieces.town, catalog.pieces.wood]);
const cityIn = (state: GameState) => buildCityArea(catalog, ['wood'], variantsOf(state));

function tripsOutside(from: Spot, to: Spot, state: GameState) {
  const city = cityIn(state);
  const [start, end] = [from, to].map((spot) => toGround(spot, catalog).point);
  const route = findRoute(streets, start, end, city);
  return paces(SPEEDS.city).map(({ rate, speed }) => simulateTrip(start, route, city, speed, 1 / rate));
}

function tripsInTower(from: { x: number; z: number }, to: Spot, state: GameState) {
  const room = buildRoomArea(tower, variantsOf(state));
  return paces(SPEEDS.room).map(({ rate, speed }) => simulateTrip(from, [to], room, speed, 1 / rate));
}

const isMissed = (trips: { ended: string | null }[]) => trips.some(({ ended }) => ended !== 'arrived');

describe('the story of Teo', () => {
  it('waits for the wood, and then goes on whatever the other stories do', () => {
    expect(availableChapter(afterNilo, catalog, 'teo')).toBeNull();
    expect(signOf(afterNilo)).toBeUndefined();
    expect(availableChapter(inWood, catalog, 'teo')?.id).toBe('teo-1');
    expect(starsOf(finished, catalog, 'ines')).toBe(0);
  });

  it('gives three stars and three prizes, always by night', () => {
    expect(starsOf(finished, catalog, 'teo')).toBe(3);
    expect(isStoryOver(finished, catalog, 'teo')).toBe(true);
    expect(finished.items).toEqual([...afterNilo.items, 'leaf-rug', 'small-lantern', 'tower-model']);
    expect(finished.time).toBe('night');
    expect(chapters.map(({ time }) => time)).toEqual(['night', 'night', 'night']);
  });

  it('keeps the ids that the saved games hold', () => {
    expect(chapters.map(({ id }) => id)).toEqual(['teo-1', 'teo-2', 'teo-3']);
    expect(steps.map(({ id }) => id)).toEqual([
      ...['light-teo', 'light-trace-first', 'light-trace-second', 'light-trace-third', 'light-glass', 'light-glass-back'],
      ...['lantern-teo', 'lantern-handle', 'lantern-battery', 'lantern-order', 'lantern-on'],
      ...['lamp-teo', 'lamp-switch', 'lamp-color', 'lamp-telescope', 'lamp-teo-goodbye'],
    ]);
    expect(answers.map(({ id }) => id)).toEqual(['yellow', 'light-blue', 'white']);
  });

  it('has no Teo by day: the sign shows the moon where he will be, and the way to him brings the night', () => {
    const byDay: GameState = { ...inWood, time: 'day' };
    const byNight: GameState = { ...inWood, time: 'night' };

    expect(isTeoAround(byDay)).toBe(false);
    expect(signOf(byDay)).toMatchObject({ needs: 'night', spot: catalog.residents.teo.at });
    expect(helpTarget(byDay, catalog, 'teo')).toEqual({ time: 'night', spot: steps[0].guide });
    expect(isTeoAround(byNight)).toBe(true);
    expect(signOf(byNight)).toMatchObject({ needs: null });
  });

  it('is found in the saves made before it existed, wherever the other stories are', () => {
    const saves = [
      playUntil(catalog, inWood, { story: 'ines', chapter: 'ines-1', step: 'tape-order' }),
      playUntil(catalog, inWood, { story: 'ines', chapter: 'ines-2' }),
      playUntil(catalog, playUntil(catalog, newGame(), { story: 'nilo', chapter: 'nilo-2', step: 'taste-order' }), { story: 'ines', chapter: 'ines-2' }),
    ];

    for (const save of saves) {
      const end = playedTo('teo-3', undefined, save);
      expect(end.stories.ines).toEqual(save.stories.ines);
      expect(end.items).toEqual(expect.arrayContaining([...save.items, 'leaf-rug', 'small-lantern', 'tower-model']));
    }
  });

  it('turns the traces into signposts at the end of the first chapter', () => {
    const traces = ['wood-trace-1', 'wood-trace-2', 'wood-trace-3'];
    const signposts = ['wood-signpost-1', 'wood-signpost-2'];
    const before = playedTo('teo-1', 'light-glass-back');
    const after = playedTo('teo-1');

    expect(traces.map((id) => shownIn(before, id))).toEqual([undefined, undefined, undefined]);
    expect(signposts.map((id) => shownIn(before, id))).toEqual(['hidden', 'hidden']);
    expect(traces.map((id) => shownIn(after, id))).toEqual(['hidden', 'hidden', 'hidden']);
    expect(signposts.map((id) => shownIn(after, id))).not.toContain('hidden');
  });

  it('repairs the lantern and opens the tower at the end of the second chapter', () => {
    const before = playedTo('teo-2', 'lantern-on');
    const after = playedTo('teo-2');

    expect([shownIn(before, 'wood-lantern'), shownIn(after, 'wood-lantern')]).toEqual(['broken', 'lit']);
    expect([isAreaOpen(before, catalog, 'tower'), isAreaOpen(after, catalog, 'tower')]).toEqual([false, true]);
  });

  it('lights the lamp on the roof and the one in the room in the chosen colour, at once', () => {
    const atTheQuestion = playedTo('teo-3', 'lamp-color');

    expect([shownIn(atTheQuestion, 'tower-lamp'), shownIn(atTheQuestion, 'tower-lamp-inside')]).toEqual([undefined, undefined]);
    for (const { id } of answers) {
      const { state } = advanceStory(atTheQuestion, catalog, { type: 'choose', story: 'teo', option: id });
      expect([shownIn(state, 'tower-lamp'), shownIn(state, 'tower-lamp-inside')], id).toEqual([id, id]);
      expect(playedTo('teo-3', undefined, state).items, id).toEqual(finished.items);
    }
  });

  it('leaves at the end a house where somebody lives and an empty case with an "A"', () => {
    const almost = playedTo('teo-3', 'lamp-teo-goodbye');
    const teoCase = nodes.find(({ id }) => id === 'tower-case')!;

    expect([shownIn(almost, 'house-3'), shownIn(finished, 'house-3')]).toEqual(['closed', 'lived-in']);
    expect([shownIn(almost, 'tower-case'), shownIn(finished, 'tower-case')]).toEqual(['hidden', 'standing']);
    expect(teoCase.lines!.some(({ text, when }) => !when && /\bA\b/.test(text))).toBe(true);
    expect(listVisitables(catalog, almost, variantsOf(almost)).map(({ id }) => id)).not.toContain('tower-case');
    expect(listVisitables(catalog, finished, variantsOf(finished)).map(({ id }) => id)).toContain('tower-case');
    expect(outdoorNodes.find(({ id }) => id === 'house-3')).toMatchObject({ label: 'Teo', lines: [{}, { when: { storyDone: 'teo', time: 'day' } }] });
  });

  it('never speaks of an empty house once Teo lives there, nor of Teo or the wood before', () => {
    const lines = outdoorNodes.find(({ id }) => id === 'house-3')!.lines!;
    const saidIn = (state: GameState) => Array.from({ length: 14 }, (_, day) => pickLine(lines, state, catalog, new Date(2026, 11, 28 + day, 12)));
    const before = [newGame(), afterNilo, inWood, playedTo('teo-3', 'lamp-teo-goodbye')].flatMap(saidIn);
    const after = saidIn({ ...finished, time: 'day' });
    const atNight = saidIn({ ...finished, time: 'night' });

    expect(new Set(after)).toEqual(new Set(lines.map(({ text }) => text)));
    expect(new Set(atNight)).toEqual(new Set([lines[0].text]));
    expect(after.filter((text) => /chius|vuot|chissà|verrà|arriverà|nessuno/i.test(text))).toEqual([]);
    expect(new Set(before)).toEqual(new Set([lines[0].text]));
    expect(before.filter((text) => /Teo|bosco/i.test(text))).toEqual([]);
  });

  it('shows the bird on its branch only between the second and the third chapter, and never speaks of it', () => {
    const before = playedTo('teo-2', 'lantern-on');
    const between = [playedTo('teo-2'), playedTo('teo-3', 'lamp-teo-goodbye')];

    expect(shownIn(before, 'wood-parrot')).toBe('hidden');
    expect(between.map((state) => shownIn(state, 'wood-parrot'))).toEqual(['perched', 'perched']);
    expect(shownIn(finished, 'wood-parrot')).toBe('hidden');
    expect(JSON.stringify(catalog)).not.toMatch(/pappagall/i);
    for (const state of [before, ...between, finished]) {
      expect(listVisitables(catalog, state, variantsOf(state)).map(({ id }) => id)).not.toContain('wood-parrot');
    }
  });

  it('never tells whose the case is, and does not name who comes in other stories', () => {
    expect(JSON.stringify([teo, tower, catalog.residents.teo])).not.toMatch(/[Cc]assetta|\bInes\b|Adele/);
  });

  it('leaves Teo at night in the wood with a life of his own', () => {
    const { at, lines, home, presence } = catalog.residents.teo;

    expect([at.area, home, presence]).toEqual(['wood', null, 'night']);
    expect(isTeoAround({ ...finished, time: 'day' })).toBe(false);
    expect(isTeoAround(finished)).toBe(true);
    expect(signOf(finished)).toBeUndefined();
    expect(new Set(lines.flatMap(({ when }) => when?.season ?? [])).size).toBe(4);
    expect(lines.filter(({ when }) => !when).length).toBeGreaterThanOrEqual(2);
    expect(lines.filter(({ when }) => when?.storyDone === 'teo').length).toBeGreaterThanOrEqual(2);
  });

  it('stops the player beside Teo, at the same place as a tap on him', () => {
    const meetings = chapters.flatMap((chapter) => chapter.steps.flatMap((step) => ('resident' in step ? [{ step, state: playedTo(chapter.id, step.id) }] : [])));

    expect(meetings).toHaveLength(6);
    for (const { step, state } of meetings) {
      const front = frontOfPerson(listActors(catalog, state).find(({ id }) => id === 'teo')!.at);
      expect(step.guide.area, step.id).toBe(front.area);
      expect(distanceBetween(step.guide, front), step.id).toBeLessThan(0.01);
    }
  });

  it('asks for the order where the last piece was, so that a closed puzzle can be opened again', () => {
    const index = steps.findIndex(({ kind }) => kind === 'order');
    const before = steps[index - 1];

    expect(before.kind === 'find' && before.at).toEqual(steps[index].guide);
    expect(advanceStory(playedTo('teo-2', steps[index].id), catalog, solvingAction('teo', steps[index])).state.stories.teo.step).toBe(steps[index + 1].id);
  });
});

describe('the trips of the story of Teo', () => {
  it('reach every step from home or from the way into the tower, on free ground', () => {
    const missed = stops.filter(({ chapter, id, spot }) => {
      const state = playedTo(chapter, id);
      const area = isInTower(spot) ? buildRoomArea(tower, variantsOf(state)) : cityIn(state);
      return !isUncovered(area, toGround(spot, catalog).point) || isMissed(isInTower(spot) ? tripsInTower(entry, spot, state) : tripsOutside(homeDoor, spot, state));
    });

    expect(stops.filter(({ spot }) => isInTower(spot))).toHaveLength(4);
    expect(missed).toEqual([]);
  });

  it('go from each step to the next one', () => {
    const missed = stops.slice(1).filter(({ chapter, id, spot }, index) => {
      const from = stops[index].spot;
      const state = playedTo(chapter, id);
      if (isInTower(from) && isInTower(spot)) return isMissed(tripsInTower(from, spot, state));
      return isMissed(tripsOutside(from, isInTower(spot) ? towerDoor : spot, state));
    });

    expect(missed).toEqual([]);
  });

  it('stop near enough to use what the step asks for', () => {
    const uses = chapters.flatMap((chapter) => chapter.steps.flatMap((step) => (step.kind === 'use' ? [{ chapter: chapter.id, step }] : [])));
    const missed = uses.filter(({ chapter, step }) => {
      const state = playedTo(chapter, step.id);
      const { area } = step.guide;
      const visitables = listVisitables(catalog, state, variantsOf(state));
      const trips = isInTower(step.guide) ? tripsInTower(entry, step.guide, state) : tripsOutside(homeDoor, step.guide, state);
      const { x, z } = area === 'wood' ? catalog.pieces.wood.anchor : { x: 0, z: 0 };
      return trips.some(({ at }) => nearestVisitable({ area, x: at.x - x, z: at.z - z }, visitables, catalog)?.id !== step.node);
    });

    expect(uses).toHaveLength(6);
    expect(missed.map(({ step }) => step.id)).toEqual([]);
  });

  it('come close enough to everybody and everything in the tower, before and after the end', () => {
    const states = [...chapters[2].steps.map(({ id }) => playedTo('teo-3', id)), finished];
    const missed = states.flatMap((state) =>
      listVisitables(catalog, state, variantsOf(state))
        .filter(({ front }) => isInTower(front))
        .filter((visitable) => tripsInTower(entry, visitable.front, state).some(({ at }) => nearestVisitable({ area: 'tower', ...at }, [visitable], catalog) === null))
        .map(({ id }) => `${state.stories.teo.step}: ${id}`),
    );

    expect(missed).toEqual([]);
  });

  it('leave the battery on the other side of the newsstand, away from the piece of tape of Ines', () => {
    const spotOf = (story: string, id: string) => {
      const step = catalog.stories[story].chapters.flatMap((chapter) => chapter.steps).find((candidate) => candidate.id === id)!;
      return step.kind === 'find' ? step.at : step.guide;
    };

    expect(distanceBetween(spotOf('teo', 'lantern-battery'), spotOf('ines', 'tape-newsstand-piece'))).toBeGreaterThanOrEqual(4);
  });
});
