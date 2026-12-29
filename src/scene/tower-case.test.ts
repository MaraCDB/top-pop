import { Box3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { Crown } from '../core/sheets';
import type { Part } from './kit';
import type { LookoutPiece } from './lookout';
import { towerStyle } from './tower-case';

const MAX_TRIANGLES = 20000;
const BEACH_EDGE = -3.7;

const cityWith = (beach: LookoutPiece['status']): LookoutPiece[] => [
  { piece: 'town', status: 'open' },
  { piece: 'wood', status: 'open' },
  { piece: 'beach', status: beach },
];
const draw = (beach: LookoutPiece['status'] = 'open', crown: Crown = 'green', isNight = false) => towerStyle.scenery(crown, isNight, cityWith(beach));
const slotsOf = (parts: Part[]) => new Set(parts.map(({ slot }) => slot));
const boundsOf = ({ geometry }: Part) => new Box3().setFromBufferAttribute(geometry.getAttribute('position') as never);
const nearBeach = (parts: Part[]) =>
  parts.filter((item) => {
    const { min, max } = boundsOf(item);
    return (min.x + max.x) / 2 < BEACH_EDGE && max.z > -3.3 && min.y > 1;
  });

describe('the scenery of the tower', () => {
  it('shows the beach as a roll, with a padlock while it is locked, and with its sea when it is open', () => {
    const [locked, ready, open] = (['locked', 'ready', 'open'] as const).map((status) => slotsOf(nearBeach(draw(status))));

    expect([locked, ready, open].map((slots) => slots.has('red'))).toEqual([true, true, false]);
    expect([locked, ready].map((slots) => slots.has('yellow'))).toEqual([true, false]);
    expect([locked, ready, open].map((slots) => slots.has('water'))).toEqual([false, false, true]);
    expect([locked, ready, open].map((slots) => slots.has('beach-sand'))).toEqual([false, false, true]);
  });

  it('follows the season with its trees and the hour with its sky', () => {
    expect(slotsOf(draw('open', 'snow'))).not.toContain('leaves');
    expect(slotsOf(draw('open', 'blossom'))).toContain('leaves');
    expect(slotsOf(draw('open', 'green', true))).toContain('purple-dark');
  });

  it('stays behind the railing and light to draw', () => {
    const parts = draw();
    const triangles = parts.reduce((total, { geometry }) => total + (geometry.index ?? geometry.getAttribute('position')).count / 3, 0);
    const standing = parts.filter((item) => boundsOf(item).max.y > 0.2);

    expect(Math.max(...standing.map((item) => boundsOf(item).max.z))).toBeLessThan(0);
    expect(triangles).toBeLessThan(MAX_TRIANGLES);
  });
});
