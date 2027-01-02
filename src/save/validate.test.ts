import { describe, expect, it } from 'vitest';
import { NEW_FLOWER_SHOP } from '../core/flower-shop';
import { newGame } from '../core/state';
import { NEW_WARDROBE } from '../core/tickets';
import v1BeforeFlowers from './fixtures/v1.json';
import { readState } from './migrate';

const NO_PIECES = { headPiece: 'none', bodyPiece: 'none', backPiece: 'none' };
const v1 = {
  ...v1BeforeFlowers,
  player: { ...v1BeforeFlowers.player, look: { ...v1BeforeFlowers.player.look, topShape: 'tshirt', bottomShape: 'trousers', ...NO_PIECES } },
  flowerShop: NEW_FLOWER_SHOP,
  picture: 'wood',
  wardrobe: NEW_WARDROBE,
};

const readJson = (value: unknown) => readState(JSON.parse(JSON.stringify(value)));

describe('newGame', () => {
  it('starts by day in front of home, riding, with nothing done yet', () => {
    expect(newGame()).toMatchObject({
      version: 1,
      revision: 0,
      player: null,
      time: 'day',
      riding: true,
      where: { area: 'town', x: -22, z: 0.6 },
      unrolled: [],
      stories: {},
      items: [],
      settings: { volume: 0.7, muted: false, calm: null, largeText: false },
    });
  });
});

describe('readState', () => {
  it('reads a full save of version 1 without changing it', () => {
    expect(readJson(v1)).toEqual(v1);
  });

  it('opens a save from before the flower shop with the same progress', () => {
    expect(v1BeforeFlowers).not.toHaveProperty('flowerShop');
    expect(readJson(v1BeforeFlowers)).toEqual(v1);
  });

  it('opens a save from before the shapes with a t-shirt and trousers', () => {
    expect(v1BeforeFlowers.player.look).not.toHaveProperty('topShape');
    expect(v1BeforeFlowers.player.look).not.toHaveProperty('bottomShape');
    expect(readJson({ ...v1BeforeFlowers, flowerShop: NEW_FLOWER_SHOP })!.player!.look).toEqual({ ...v1BeforeFlowers.player.look, topShape: 'tshirt', bottomShape: 'trousers', ...NO_PIECES });
  });

  it.each([
    ['topShape', 'cape'],
    ['topShape', 7],
    ['topShape', null],
    ['topShape', 'skirt'],
    ['bottomShape', 'cape'],
    ['bottomShape', ['skirt']],
    ['bottomShape', 'toString'],
    ['bottomShape', 'shirt'],
  ])('puts back the default when %s is %j, and still reads the save', (field, broken) => {
    const state = readJson({ ...v1, player: { ...v1.player, look: { ...v1.player.look, topShape: 'shirt', bottomShape: 'skirt', [field]: broken } } })!;

    expect(state.player!.look).toMatchObject(
      field === 'topShape' ? { topShape: 'tshirt', bottomShape: 'skirt' } : { topShape: 'shirt', bottomShape: 'trousers' },
    );
  });

  it('reads a look without pieces as no pieces', () => {
    const look = { ...v1BeforeFlowers.player.look, topShape: 'tshirt', bottomShape: 'trousers' };

    expect(readJson({ ...v1, player: { ...v1.player, look } })!.player!.look).toEqual({ ...look, ...NO_PIECES });
  });

  it('reads a worn cat head', () => {
    const look = { ...v1.player.look, headPiece: 'cat' };

    expect(readJson({ ...v1, player: { ...v1.player, look } })!.player!.look).toEqual(look);
  });

  it.each([
    ['headPiece', 'dragon'],
    ['bodyPiece', 7],
    ['backPiece', null],
    ['headPiece', 'toString'],
  ])('falls back to no piece when a piece name is broken: %s %j', (field, broken) => {
    const worn = { ...v1.player.look, headPiece: 'cat', bodyPiece: 'cat', backPiece: 'cat' };

    const state = readJson({ ...v1, player: { ...v1.player, look: { ...worn, [field]: broken } } })!;

    expect(state.player!.look).toEqual({ ...worn, [field]: 'none' });
  });

  it('cleans the name read from a save that was edited by hand', () => {
    const read = (name: unknown) => readJson({ ...v1, player: { ...v1.player, name } })!.player!.name;

    expect(read(`  Anna\u0000\u202e   ${'x'.repeat(5000)}`)).toBe('Anna xxxxxxx');
    expect(read('')).toBe('Pop');
    expect(readJson({ ...v1, player: { ...v1.player, name: 7 } })).toBeNull();
  });

  it('keeps the shapes that are in the options', () => {
    const look = { ...v1.player.look, topShape: 'sweatshirt', bottomShape: 'dungarees' };

    expect(readJson({ ...v1, player: { ...v1.player, look } })!.player!.look).toEqual(look);
  });

  it.each(['short', 'long'])('reads the hair style %s', (hairStyle) => {
    expect(readJson({ ...v1, player: { ...v1.player, look: { ...v1.player.look, hairStyle } } })!.player!.look.hairStyle).toBe(hairStyle);
  });

  it.each([
    ['skin', '#000000'],
    ['hairStyle', 'mullet'],
    ['hairColor', '#000000'],
    ['top', 'red'],
    ['bottom', null],
    ['accessory', 'hat'],
  ])('refuses the whole save when the look has the %s %j', (field, broken) => {
    expect(readJson({ ...v1, player: { ...v1.player, look: { ...v1.player.look, [field]: broken } } })).toBeNull();
  });

  it.each([null, 'flowers', [], 7, { state: 'x', seeds: 3 }, { state: [], seeds: [null] }])('loses no progress when the flower shop is %j', (flowerShop) => {
    expect(readJson({ ...v1, flowerShop })).toEqual(v1);
  });

  it('reads a save of the previous phase without picture and gives the wood', () => {
    expect(v1BeforeFlowers).not.toHaveProperty('picture');
    expect(readJson(v1BeforeFlowers)).toEqual({ ...v1, picture: 'wood' });
  });

  it('keeps the save readable when picture is broken', () => {
    expect(readJson({ ...v1, picture: 42 })).toEqual(v1);
  });

  it('reads the chosen picture', () => {
    expect(readJson({ ...v1, picture: 'city' })!.picture).toBe('city');
  });

  it('reads a save of the previous phase without wardrobe', () => {
    expect(v1BeforeFlowers).not.toHaveProperty('wardrobe');
    expect(readJson(v1BeforeFlowers)!.wardrobe).toEqual(NEW_WARDROBE);
  });

  it('keeps the save readable when wardrobe is broken', () => {
    expect(readJson({ ...v1, wardrobe: 42 })).toEqual(v1);
    expect(readJson({ ...v1, wardrobe: { tickets: -1, lastTicketDay: 7, pieces: null } })).toEqual(v1);
  });

  it('reads the wardrobe it saved', () => {
    const wardrobe = { tickets: 3, lastTicketDay: '2027-01-02', pieces: ['cat-head'] };

    expect(readJson({ ...v1, wardrobe })!.wardrobe).toEqual(wardrobe);
  });

  it('keeps the fields of the flower shop game that the city does not know', () => {
    const save = {
      ...v1,
      flowerShop: { state: { garden: ['sunflower', null], potStyles: [null, 'moon'], foundSeeds: ['pumpkin'], herbarium: { sunflower: { seen: 2 } } }, seeds: ['pumpkin'] },
    };

    expect(readJson(readJson(save))).toEqual(save);
  });

  it('reads a game that has just begun', () => {
    expect(readJson(newGame())).toEqual(newGame());
  });

  it.each([0, 2, 1.5, '1', null, undefined])('refuses version %s', (version) => {
    expect(readJson({ ...v1, version })).toBeNull();
  });

  it.each([null, undefined, 'text', 7, true, [], {}, [v1]])('refuses %j, which is not a save', (value) => {
    expect(readState(value)).toBeNull();
  });

  it('keeps ids that this game does not know', () => {
    const save = {
      ...v1,
      where: { area: 'moon', x: 1, z: 2 },
      unrolled: ['wood', 'moon'],
      stories: { ...v1.stories, astronaut: { done: ['astronaut-1'], step: 'launch', hint: 1, choices: { rocket: 'red' } } },
      followed: 'astronaut',
      items: [...v1.items, 'rocket'],
      home: { ...v1.home, placed: [{ item: 'rocket', column: 1, row: 1, turn: 2 }] },
      album: { stickers: ['rocket'], catches: ['comet'], days: ['landing'] },
      albumDay: 'landing',
      surprises: { today: { date: '2027-07-20', id: 'flag', found: false }, seen: ['flag'] },
    };

    expect(readJson(save)).toEqual(save);
  });

  it.each([
    ['volume', 7, 0.7],
    ['volume', -0.1, 0.7],
    ['volume', '1', 0.7],
    ['muted', 'yes', false],
    ['calm', 'yes', null],
    ['largeText', 1, false],
  ])('puts back only the setting %s when it is %j', (name, broken, initial) => {
    expect(readJson({ ...v1, settings: { ...v1.settings, [name]: broken } })).toEqual({
      ...v1,
      settings: { ...v1.settings, [name]: initial },
    });
  });

  it.each([null, 'loud', [], undefined])('starts again from the initial settings when they are %j', (settings) => {
    expect(readState({ ...v1, settings })).toEqual({ ...v1, settings: newGame().settings });
  });

  it.each([true, false, null])('keeps the calm setting %j', (calm) => {
    const save = { ...v1, settings: { ...v1.settings, calm } };
    expect(readJson(save)).toEqual(save);
  });

  it.each([
    ['revision', -1],
    ['player', {}],
    ['player', { ...v1.player, name: 3 }],
    ['player', { ...v1.player, look: { ...v1.player.look, hairStyle: 'toString' } }],
    ['time', 'noon'],
    ['riding', 'yes'],
    ['where', null],
    ['where', { area: 'town', x: null, z: 0 }],
    ['unrolled', 'wood'],
    ['unrolled', [1]],
    ['stories', []],
    ['stories', { nilo: null }],
    ['stories', { nilo: { ...v1.stories.nilo, done: null } }],
    ['stories', { nilo: { ...v1.stories.nilo, step: 1 } }],
    ['stories', { nilo: { ...v1.stories.nilo, hint: 3 } }],
    ['stories', { nilo: { ...v1.stories.nilo, choices: { flavour: 1 } } }],
    ['followed', 1],
    ['items', { length: 1 }],
    ['home', null],
    ['home', { ...v1.home, wall: 'constructor' }],
    ['home', { ...v1.home, floor: 1 }],
    ['home', { ...v1.home, placed: [null] }],
    ['home', { ...v1.home, placed: [{ item: 'lamp', column: -1, row: 0, turn: 0 }] }],
    ['home', { ...v1.home, placed: [{ item: 'lamp', column: 0, row: 0.5, turn: 0 }] }],
    ['home', { ...v1.home, placed: [{ item: 'lamp', column: 0, row: 0, turn: 4 }] }],
    ['album', { ...v1.album, stickers: null }],
    ['album', { ...v1.album, catches: null }],
    ['album', { ...v1.album, days: null }],
    ['albumDay', false],
    ['surprises', { today: {}, seen: [] }],
    ['surprises', { today: null, seen: null }],
    ['installInvited', 'no'],
  ])('refuses a save whose %s is %j', (field, broken) => {
    expect(readJson({ ...v1, [field]: broken })).toBeNull();
  });

  it('leaves out the fields that it does not know, at every level', () => {
    const extra = { deep: [{}] };
    const save = {
      ...v1,
      extra,
      where: { ...v1.where, extra },
      player: { ...v1.player, look: { ...v1.player.look, extra } },
      stories: { ...v1.stories, nilo: { ...v1.stories.nilo, extra } },
      home: { ...v1.home, placed: v1.home.placed.map((placed) => ({ ...placed, extra })) },
      settings: { ...v1.settings, extra },
    };

    expect(readJson(save)).toEqual(v1);
  });

  it('is not misled by keys that touch the prototype', () => {
    const story = JSON.stringify(v1.stories.nilo);
    const text = JSON.stringify(v1)
      .replace('"stories":{', `"stories":{"__proto__":${story},"constructor":${story},`)
      .replace('"version":1', '"__proto__":{"isAdmin":true},"version":1');

    const state = readState(JSON.parse(text))!;

    expect(Object.getPrototypeOf(state)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(state.stories)).toBe(Object.prototype);
    expect('isAdmin' in state).toBe(false);
    expect('done' in {}).toBe(false);
    expect(state.stories.nilo).toEqual(v1.stories.nilo);
    expect(readState(JSON.parse(`{"__proto__":${JSON.stringify(v1)}}`))).toBeNull();
  });
});
