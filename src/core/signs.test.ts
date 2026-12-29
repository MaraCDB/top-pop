import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { threeStoriesCatalog } from '../test/three-stories';
import { findStep, talkStep, useStep, withSteps } from '../test/with-steps';
import { playUntil } from './playthrough';
import type { Catalog, Step } from './sheets';
import { missingTime, visibleSigns } from './signs';
import { visitPlace } from './spots';
import { newGame, type GameState } from './state';
import { advanceStory } from './story';

const catalog = threeStoriesCatalog();
const overNilo = catalog.residents.nilo.at;
const reach = (story: string, chapter: string, step?: string) => playUntil(catalog, newGame(), { story, chapter, step });
const signOf = (story: string, state: GameState, source: Catalog = catalog) => visibleSigns(state, source).find((sign) => sign.kind === 'story' && sign.story === story);

describe('visibleSigns', () => {
  it('shows a new player only the story that can begin, already followed', () => {
    expect(visibleSigns(newGame(), catalog)).toEqual([{ kind: 'story', story: 'nilo', resident: 'nilo', object: 'flower', spot: overNilo, isFollowed: true, needs: null }]);
  });

  it('follows only one of two open stories, the one the player has chosen', () => {
    const two = reach('nilo', 'nilo-1');
    const followed = (state: GameState) => visibleSigns(state, catalog).flatMap((sign) => (sign.kind === 'story' && sign.isFollowed ? [sign.story] : []));
    expect(visibleSigns(two, catalog)).toHaveLength(2);

    expect(followed(two)).toEqual(['nilo']);
    expect(followed(advanceStory(two, catalog, { type: 'follow', story: 'ines' }).state)).toEqual(['ines']);
  });

  it.each([
    ['find', 'ines', 'ines-1', 'find-tape'],
    ['use', 'ines', 'ines-2', 'use-bench'],
    ['order', 'nilo', 'nilo-2', 'sort-morning'],
  ])('says nothing about the story at a step of kind "%s"', (_, story, chapter, step) => {
    expect(signOf(story, reach(story, chapter, step))).toBeUndefined();
  });

  it('has no sign for a chapter that waits for another resident', () => {
    expect(signOf('ines', reach('ines', 'ines-2'))).toBeUndefined();
  });

  it('tells the time of day to change to', () => {
    const state: GameState = { ...newGame(), time: 'night' };
    expect(missingTime(state, catalog, 'nilo')).toBe('day');
    expect(signOf('nilo', state)).toMatchObject({ needs: 'day', spot: overNilo });
  });

  it('stands at `signAt` for a chapter to begin and when the leader waits, but not for another resident', () => {
    const signAt = { area: 'town', x: 5, z: 5 };
    const marked = (steps: Step[]) => {
      const busy = withSteps(loadCatalog(), steps);
      const stories = Object.fromEntries(Object.values(busy.catalog.stories).map((story) => [story.id, { ...story, signAt }]));
      return { ...busy, catalog: { ...busy.catalog, stories } };
    };
    const leader = marked([talkStep('nilo')]);
    const other = marked([talkStep('baker')]);

    expect(signOf('story-talk-nilo', newGame(), leader.catalog)!.spot).toEqual(signAt);
    expect(signOf('story-talk-nilo', leader.state, leader.catalog)!.spot).toEqual(signAt);
    expect(signOf('story-talk-baker', other.state, other.catalog)!.spot).toEqual(visitPlace(other.catalog.places.bakery).front);
  });

  it("stands at the friend's house where the resident lives, or at the resident whom the step has moved", () => {
    const home = withSteps(loadCatalog(), [talkStep('nilo')]);
    const at = { area: 'park', x: 1, z: 6 };
    const moved = withSteps(loadCatalog(), [{ ...talkStep('nilo'), cast: [{ resident: 'nilo', at }] }]);
    const house = loadCatalog().pieces.town.nodes.find(({ id }) => id === 'house-1')!;

    const { spot } = signOf('story-talk-nilo', home.state, home.catalog)!;
    expect(spot).toMatchObject({ area: 'town', x: house.x });
    expect(spot.z).toBeGreaterThan(house.z);
    expect(signOf('story-talk-nilo', moved.state, moved.catalog)!.spot).toEqual(at);
  });

  it("stands on the side of the viewer at a friend's house of a turned piece", () => {
    const { catalog: source, state } = withSteps(loadCatalog(), [talkStep('nilo')]);
    const cabin = { id: 'cabin', shape: 'friend-house' as const, x: 12, z: 5, block: { radius: 2 }, lines: [{ text: 'Chiuso.' }] };
    const pieces = { ...source.pieces, beach: { ...source.pieces.beach, nodes: [cabin] } };
    const residents = { ...source.residents, nilo: { ...source.residents.nilo, home: 'cabin' } };

    expect(signOf('story-talk-nilo', state, { ...source, pieces, residents })!.spot).toEqual({ area: 'beach', x: 12, z: expect.closeTo(1.5) });
  });

  it('names the resident of the step, and the leader for a chapter to begin', () => {
    const { catalog: busy, state } = withSteps(loadCatalog(), [talkStep('baker')]);
    const stories = { 'story-talk-baker': { ...busy.stories['story-talk-baker'], leader: 'nilo' } };
    expect(signOf('story-talk-baker', newGame(), { ...busy, stories })).toMatchObject({ resident: 'nilo' });
    expect(signOf('story-talk-baker', state, { ...busy, stories })).toMatchObject({ resident: 'baker' });
  });

  it.each(['home', 'home-balcony'])('stands at a resident who is inside their own home, in the area "%s"', (area) => {
    const { state, catalog: source } = withSteps(loadCatalog(), [talkStep('nilo')]);
    const at = { area, x: 0, z: -1 };
    const residents = { ...source.residents, nilo: { ...source.residents.nilo, home: 'home', at, atNight: undefined } };

    expect(signOf('story-talk-nilo', state, { ...source, residents })!.spot).toEqual(at);
  });

  it('has a sign in front of a roll that is ready, in the coordinates of the city, until it is open', () => {
    const ready = reach('nilo', 'nilo-3');
    expect(visibleSigns(ready, catalog).filter(({ kind }) => kind === 'roll')).toEqual([
      { kind: 'roll', piece: 'wood', object: 'roll', spot: { area: 'town', x: 17, z: 0 }, isFollowed: false, needs: null },
    ]);
    expect(visibleSigns({ ...ready, unrolled: ['wood'] }, catalog).some(({ kind }) => kind === 'roll')).toBe(false);
  });

  it('follows one ready roll when no story has something to play now', () => {
    const ready = reach('nilo', 'nilo-3');
    const { nilo } = catalog.stories;
    const { wood, beach } = catalog.pieces;
    const rolls = (source: Catalog) => visibleSigns(ready, source).flatMap((sign) => (sign.kind === 'roll' ? [[sign.piece, sign.isFollowed]] : []));
    const onlyNilo = { ...catalog, stories: { nilo } };
    expect(visibleSigns(ready, catalog).filter(({ isFollowed }) => isFollowed)).toMatchObject([{ kind: 'story' }]);
    expect(rolls(onlyNilo)).toEqual([['wood', true]]);
    expect(rolls({ ...onlyNilo, pieces: { ...catalog.pieces, beach: { ...beach, opens: wood.opens } } })).toEqual([
      ['wood', true],
      ['beach', false],
    ]);
  });

  it('never tells where something to find or to use is, for any mix of steps', () => {
    const { catalog: busy, state } = withSteps(loadCatalog(), [findStep('spoon', { area: 'park', x: -4, z: 8 }), useStep('freezer')]);
    expect(visibleSigns(state, busy).filter((sign) => sign.kind === 'story' && sign.story.startsWith('story-'))).toEqual([]);
  });
});
