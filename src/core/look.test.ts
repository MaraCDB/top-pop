import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { threeStoriesCatalog } from '../test/three-stories';
import { talkStep, useStep, withSteps } from '../test/with-steps';
import { BASE_LOOK, dayEventOf, layersFor, LIGHT_SLOTS, listChangeableNodes, listUsedNodes, resolveLook } from './look';
import { playUntil } from './playthrough';
import type { Catalog, LookLayer } from './sheets';
import { newGame, type GameState } from './state';

const start = newGame();
const night: GameState = { ...start, time: 'night' };
const summer = new Date(2027, 6, 10);
const fairDay = new Date(2027, 4, 1);

function dressedCatalog(day: LookLayer, spring: LookLayer = {}): Catalog {
  const catalog = threeStoriesCatalog();
  catalog.seasons.spring = { id: 'spring', layer: spring };
  catalog.days.fair = { id: 'fair', name: 'Fiera', date: '05-01', firstDate: '2027-05-01', layer: day, story: 'fair', boardNote: 'Oggi fiera!' };
  return catalog;
}

const lookOf = (state: GameState, catalog: Catalog, date: Date) => resolveLook(layersFor(state, catalog, date));

describe('resolveLook', () => {
  it('lets the last layer win, field by field', () => {
    const look = resolveLook([
      { palette: { grass: '#111111', red: '#222222' }, crown: 'autumn', light: { sun: 1 } },
      { palette: { red: '#333333' }, glow: { lamp: 0.5 }, particles: 'leaves', light: { sky: '#444444' } },
    ]);

    expect(look).toEqual({
      ...BASE_LOOK,
      palette: { ...BASE_LOOK.palette, grass: '#111111', red: '#333333' },
      glow: { ...BASE_LOOK.glow, lamp: 0.5 },
      crown: 'autumn',
      particles: 'leaves',
      light: { ...BASE_LOOK.light, sun: 1, sky: '#444444' },
    });
  });
});

describe('layersFor', () => {
  it('keeps a permanent change over a day event on the same node', () => {
    const catalog = dressedCatalog({ variants: { 'bench-1': 'festive', 'tree-1': 'festive' } });
    const afterNilo = playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-1' });

    expect(lookOf(start, catalog, fairDay).variants).toEqual({ 'bench-1': 'festive', 'tree-1': 'festive' });
    expect(lookOf({ ...afterNilo, time: 'day' }, catalog, fairDay).variants).toEqual({ 'bench-1': 'hidden', 'tree-1': 'festive' });
  });

  it('changes the look of a node step by step', () => {
    const catalog = threeStoriesCatalog();
    const talk = (id: string, variant: string) => ({ ...talkStep('nilo'), id, changes: [{ node: 'bench-1', variant }] });
    catalog.stories.nilo.chapters[0].steps = [talk('first', 'once'), talk('second', 'twice'), talk('third', 'thrice')];
    const variantAt = (step: string) => lookOf(playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-1', step }), catalog, summer).variants['bench-1'];

    expect(['first', 'second', 'third'].map(variantAt)).toEqual([undefined, 'once', 'twice']);
    expect(lookOf(playUntil(catalog, start, { story: 'nilo', chapter: 'nilo-1' }), catalog, summer).variants['bench-1']).toBe('hidden');
  });

  it('puts the day event over the season, only on its date from the first year on, or when the album opens it', () => {
    const catalog = dressedCatalog({ palette: { grass: '#222222' } }, { palette: { grass: '#111111' } });
    const grassOn = (state: GameState, date: Date) => lookOf(state, catalog, date).palette.grass;

    expect(grassOn(start, fairDay)).toBe('#222222');
    expect(grassOn(start, new Date(2028, 4, 1))).toBe('#222222');
    expect(grassOn(start, new Date(2026, 4, 1))).toBe('#111111');
    expect(grassOn(start, new Date(2027, 4, 2))).toBe('#111111');
    expect(grassOn({ ...start, albumDay: 'fair' }, summer)).toBe('#222222');
  });

  it('lets the night win over the light of the season', () => {
    const catalog = dressedCatalog({}, { light: { sky: '#ffffff', hemisphere: 3, sun: 3, sunColor: '#ffffff' } });

    expect(lookOf(start, catalog, fairDay).light).toEqual({ sky: '#ffffff', hemisphere: 3, sun: 3, sunColor: '#ffffff' });
    expect(lookOf(night, catalog, fairDay).light).toEqual({ sky: '#27305f', hemisphere: 0.9, sun: 0.5, sunColor: '#a9b8ff' });
  });

  it('keeps a summer day as it was and lights all the light slots at night', () => {
    const catalog = loadCatalog();

    expect(lookOf(start, catalog, summer)).toEqual(BASE_LOOK);
    const { glow } = lookOf(night, catalog, summer);
    expect(Object.keys(glow).filter((slot) => glow[slot as keyof typeof glow] > 0.5).sort()).toEqual([...LIGHT_SLOTS].sort());
  });

  it('gives each season its lawn, and pale hills and snowy crowns to the white one', () => {
    const catalog = loadCatalog();
    const [spring, summerLook, autumn, winter] = [4, 7, 10, 1].map((month) => lookOf(start, catalog, new Date(2027, month - 1, 10)));

    expect([spring, summerLook, autumn, winter].map(({ palette }) => palette.grass)).toEqual(['#8fd65a', '#7ccf4f', '#c9b458', '#eef4f7']);
    expect(winter.crown).toBe('snow');
    expect(winter.palette['grass-dark']).not.toBe(BASE_LOOK.palette['grass-dark']);
  });

  it('puts snow on the beach in winter, and not on the paths', () => {
    const catalog = loadCatalog();
    const [summerLook, winter] = [7, 1].map((month) => lookOf(start, catalog, new Date(2027, month - 1, 10)));

    expect(summerLook.palette['beach-sand']).toBe(summerLook.palette.sand);
    expect(winter.palette['beach-sand']).toBe('#eef4f7');
    expect(winter.palette.sand).toBe(BASE_LOOK.palette.sand);
  });
});

describe('listChangeableNodes', () => {
  it('collects the nodes of chapters, steps, answers, seasons and day events', () => {
    const catalog = dressedCatalog({ variants: { 'of-day': 'a' } }, { variants: { 'of-season': 'a' } });
    const [first, , third] = catalog.stories.nilo.chapters;
    first.changes = [{ node: 'of-chapter', variant: 'a' }];
    const [choice] = third.steps;
    choice.changes = [{ node: 'of-step', variant: 'a' }];
    if (choice.kind === 'choose') choice.options[0].changes = [{ node: 'of-answer', variant: 'a' }];

    expect([...listChangeableNodes(catalog)].sort()).toEqual(['of-answer', 'of-chapter', 'of-day', 'of-season', 'of-step']);
  });
});

describe('dayEventOf', () => {
  it('is the day of the date, or the one opened from the album', () => {
    const catalog = dressedCatalog({});

    expect(dayEventOf(start, catalog, fairDay)?.id).toBe('fair');
    expect(dayEventOf(start, catalog, summer)).toBeUndefined();
    expect(dayEventOf({ ...start, albumDay: 'fair' }, catalog, summer)?.id).toBe('fair');
  });
});

describe('listUsedNodes', () => {
  it('has the nodes to use in every step of every story', () => {
    const source = { ...threeStoriesCatalog(), stories: {} };

    expect(listUsedNodes(source)).toEqual([]);
    expect(listUsedNodes(withSteps(source, [useStep('freezer'), useStep('bench-1')]).catalog)).toEqual(['freezer', 'bench-1']);
  });
});
