import { describe, expect, it } from 'vitest';
import { NEW_FLOWER_SHOP, repairFlowerShop } from './flower-shop';

describe('repairFlowerShop', () => {
  it.each([undefined, null, 'text', 7, [], {}, { state: null, seeds: 'pumpkin' }, { state: [], seeds: { 0: 'pumpkin' } }])('starts from an empty shop when it is %j', (value) => {
    expect(repairFlowerShop(value)).toEqual({ state: null, seeds: [] });
    expect(NEW_FLOWER_SHOP).toEqual({ state: null, seeds: [] });
  });

  it('keeps the readable seeds once each, also without a state', () => {
    expect(repairFlowerShop({ state: 'x', seeds: ['pumpkin', 3, 'pumpkin'] })).toEqual({ state: null, seeds: ['pumpkin'] });
  });

  it('adds only the missing or broken lists to the state of the game', () => {
    expect(repairFlowerShop({ state: { garden: 'x', herbarium: ['a'] }, seeds: [] }).state).toEqual({
      garden: [],
      potStyles: [],
      foundSeeds: [],
      herbarium: ['a'],
    });
  });

  it('keeps a healthy state as it is, with entries that the city does not know', () => {
    const save = {
      state: { garden: ['sunflower', null, 7], potStyles: ['moon', null], foundSeeds: ['pumpkin'], pot: { stage: 2 }, tutorial: false },
      seeds: ['pumpkin', 'moon-flower'],
    };

    expect(repairFlowerShop(save)).toEqual(save);
  });
});
