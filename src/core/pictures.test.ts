import { describe, expect, it } from 'vitest';
import { repairPicture } from './pictures';

describe('repairPicture', () => {
  it('keeps the name of a picture', () => {
    expect(repairPicture('beach')).toBe('beach');
  });

  it.each(['sea', 3, undefined, null])('gives the wood for %j', (value) => {
    expect(repairPicture(value)).toBe('wood');
  });
});
