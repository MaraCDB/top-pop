import { describe, expect, it } from 'vitest';
import { threeStoriesCatalog } from '../test/three-stories';
import { playUntil } from './playthrough';
import { availableChapter, cityLevel, isAreaOpen, isMet, isNextRollLocked, isNextRollVisible, isStoryOver, nextHelp, rollStatus, starsOf, unrollPiece } from './rules';
import { newGame } from './state';

const catalog = threeStoriesCatalog();
const start = newGame();
const after = (story: string, chapter: string) => playUntil(catalog, start, { story, chapter });
const niloDone = after('nilo', 'nilo-3');
const woodOpen = unrollPiece(niloDone, catalog, 'wood');
const inesDone = after('ines', 'ines-3');
const beforeFinale = unrollPiece(inesDone, catalog, 'beach');
const finaleDone = playUntil(catalog, beforeFinale, { story: 'finale', chapter: 'finale-1' });

describe('stars and city level', () => {
  it('count the finished chapters of the residents', () => {
    expect(starsOf(start, catalog, 'nilo')).toBe(0);
    expect(cityLevel(start, catalog)).toBe(0);
    expect(starsOf(niloDone, catalog, 'nilo')).toBe(3);
    expect(starsOf(niloDone, catalog, 'ines')).toBe(0);
    expect(cityLevel(niloDone, catalog)).toBe(3);
    expect(cityLevel(beforeFinale, catalog)).toBe(9);
  });

  it('leave out the finale, even for the resident who leads it', () => {
    expect(finaleDone.stories.finale.done).toEqual(['finale-1']);
    expect(cityLevel(finaleDone, catalog)).toBe(cityLevel(beforeFinale, catalog));
    expect(starsOf({ ...start, stories: { finale: finaleDone.stories.finale } }, catalog, 'ines')).toBe(0);
  });

  it('ignore chapters that are no longer in the sheet', () => {
    const stories = { nilo: { done: ['nilo-1', 'nilo-old'], step: null, hint: 1 as const, choices: {} } };
    expect(starsOf({ ...start, stories }, catalog, 'nilo')).toBe(1);
    expect(cityLevel({ ...start, stories }, catalog)).toBe(1);
  });
});

describe('isMet', () => {
  it('wants every part of the condition', () => {
    expect(isMet(start, catalog, {})).toBe(true);
    expect(isMet(niloDone, catalog, { cityLevel: 3, stars: { nilo: 3 } })).toBe(true);
    expect(isMet(niloDone, catalog, { cityLevel: 4, stars: { nilo: 3 } })).toBe(false);
    expect(isMet(niloDone, catalog, { cityLevel: 3, stars: { nilo: 3, ines: 1 } })).toBe(false);
  });

  it('takes a piece without a condition as unrolled, and a ready one as still rolled up', () => {
    expect(isMet(start, catalog, { unrolled: 'town' })).toBe(true);
    expect(isMet(niloDone, catalog, { unrolled: 'wood' })).toBe(false);
    expect(isMet(woodOpen, catalog, { unrolled: 'wood' })).toBe(true);
  });
});

describe('availableChapter', () => {
  it('gives the next chapter when its condition is met, and none after the last', () => {
    expect(availableChapter(start, catalog, 'nilo')?.id).toBe('nilo-1');
    expect(availableChapter(start, catalog, 'ines')).toBeNull();
    expect(availableChapter(after('nilo', 'nilo-1'), catalog, 'ines')?.id).toBe('ines-1');
    expect(availableChapter(niloDone, catalog, 'nilo')).toBeNull();
    expect(availableChapter(start, catalog, 'unknown')).toBeNull();
  });

  it('keeps a chapter in progress even when its condition is no longer met', () => {
    const stories = { ines: { done: [], step: 'find-tape', hint: 1 as const, choices: {} } };
    expect(availableChapter({ ...start, stories }, catalog, 'ines')?.id).toBe('ines-1');
  });
});

describe('isStoryOver', () => {
  it('waits for the last chapter, and is never true for a story that does not exist', () => {
    expect(isStoryOver(after('nilo', 'nilo-2'), catalog, 'nilo')).toBe(false);
    expect(isStoryOver(niloDone, catalog, 'nilo')).toBe(true);
    expect(isStoryOver(niloDone, catalog, 'moon')).toBe(false);
  });
});

describe('rolls', () => {
  it('go from locked to ready to open', () => {
    expect(rollStatus(start, catalog, 'wood')).toBe('locked');
    expect(rollStatus(niloDone, catalog, 'wood')).toBe('ready');
    expect(rollStatus(woodOpen, catalog, 'wood')).toBe('open');
    expect(rollStatus(start, catalog, 'town')).toBe('open');
    expect(rollStatus(start, catalog, 'moon')).toBe('locked');
    expect(woodOpen.unrolled).toEqual(['wood']);
  });

  it('give back the same state when there is nothing to unroll', () => {
    expect(unrollPiece(start, catalog, 'wood')).toBe(start);
    expect(unrollPiece(woodOpen, catalog, 'wood')).toBe(woodOpen);
    expect(unrollPiece(start, catalog, 'town')).toBe(start);
  });
});

describe('isNextRollVisible', () => {
  it('is true only when no piece is left to open', () => {
    expect([start, niloDone, woodOpen].map((state) => isNextRollVisible(state, catalog))).toEqual([false, false, false]);
    expect(isNextRollVisible(unrollPiece(playUntil(catalog, woodOpen, { story: 'ines', chapter: 'ines-3' }), catalog, 'beach'), catalog)).toBe(true);
  });
});

describe('isNextRollLocked', () => {
  it('is true only when the finale is over, and never without one', () => {
    const { finale, ...others } = catalog.stories;

    expect([start, inesDone, beforeFinale, playUntil(catalog, beforeFinale, { story: 'finale', chapter: 'finale-1', step: 'watch' })].map((state) => isNextRollLocked(state, catalog))).toEqual([false, false, false, false]);
    expect(isNextRollLocked(finaleDone, catalog)).toBe(true);
    expect(finale.kind).toBe('finale');
    expect(isNextRollLocked(finaleDone, { ...catalog, stories: others })).toBe(false);
  });
});

describe('isAreaOpen', () => {
  it('wants the piece unrolled and the condition of the place met', () => {
    const withShop = threeStoriesCatalog();
    withShop.places.shop = { ...withShop.places.home, id: 'shop', at: { area: 'wood', x: 5, z: 5 }, opens: { cityLevel: 4 } };

    expect(isAreaOpen(start, withShop, 'town')).toBe(true);
    expect(isAreaOpen(start, withShop, 'home')).toBe(true);
    expect(isAreaOpen(niloDone, withShop, 'wood')).toBe(false);
    expect(isAreaOpen(woodOpen, withShop, 'wood')).toBe(true);
    expect(isAreaOpen(woodOpen, withShop, 'shop')).toBe(false);
    expect(isAreaOpen(playUntil(withShop, woodOpen, { story: 'teo', chapter: 'teo-1' }), withShop, 'shop')).toBe(true);
    expect(isAreaOpen(start, withShop, 'moon')).toBe(false);
  });
});

describe('nextHelp', () => {
  it('climbs the chain up to who can be helped now', () => {
    expect(nextHelp(start, catalog, { stars: { teo: 3 } })).toEqual({ resident: 'nilo' });
    expect(nextHelp(niloDone, catalog, { stars: { teo: 3 } })).toEqual({ roll: 'wood' });
    expect(nextHelp(woodOpen, catalog, { stars: { teo: 3 } })).toEqual({ resident: 'teo' });
  });

  it('answers for the third chapter of Ines, the city level and a roll', () => {
    const [, , lastChapter] = catalog.stories.ines.chapters;
    const inesWaits = playUntil(catalog, start, { story: 'ines', chapter: 'ines-2' });

    expect(nextHelp(inesWaits, catalog, lastChapter.condition)).toEqual({ resident: 'nilo' });
    expect(nextHelp(start, catalog, { cityLevel: 1 })).toEqual({ resident: 'nilo' });
    expect(nextHelp(start, catalog, { unrolled: 'wood' })).toEqual({ resident: 'nilo' });
    expect(nextHelp(inesDone, catalog, { unrolled: 'beach' })).toEqual({ roll: 'beach' });
  });

  it('returns null when the condition is met or nobody can help', () => {
    expect(nextHelp(start, catalog, {})).toBeNull();
    expect(nextHelp(niloDone, catalog, { stars: { nilo: 3 } })).toBeNull();
    expect(nextHelp(woodOpen, catalog, { unrolled: 'wood' })).toBeNull();
    expect(nextHelp(beforeFinale, catalog, { cityLevel: 10 })).toBeNull();
    expect(nextHelp(start, catalog, { unrolled: 'moon' })).toBeNull();
  });

  it('copes with residents without a story', () => {
    const onlyNilo = threeStoriesCatalog();
    onlyNilo.stories = { nilo: onlyNilo.stories.nilo };

    expect(starsOf(start, onlyNilo, 'teo')).toBe(0);
    expect(cityLevel(niloDone, onlyNilo)).toBe(3);
    expect(nextHelp(start, onlyNilo, { stars: { teo: 3 } })).toBeNull();
    expect(nextHelp(start, onlyNilo, { stars: { teo: 3 }, unrolled: 'wood' })).toEqual({ resident: 'nilo' });
  });

  it('stops when two stories wait for each other', () => {
    const tangled = threeStoriesCatalog();
    tangled.stories.ines.chapters[0].condition = { stars: { teo: 1 } };
    tangled.stories.teo.chapters[0].condition = { stars: { ines: 1 } };

    expect(nextHelp(start, tangled, { stars: { teo: 1 } })).toBeNull();
  });
});
