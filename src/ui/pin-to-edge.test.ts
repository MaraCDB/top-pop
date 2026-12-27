import { describe, expect, it } from 'vitest';
import { pinToEdge } from './pin-to-edge';

const box = { left: 20, top: 100, width: 200, height: 400 };

describe('pinToEdge', () => {
  it('leaves a point inside the box where it is, without an arrow', () => {
    expect(pinToEdge({ left: 30, top: 480 }, true, box)).toEqual({ left: 30, top: 480, angle: null });
  });

  it.each([
    ['right', { left: 900, top: 300 }, { left: 220, top: 300, angle: 0 }],
    ['left', { left: -900, top: 300 }, { left: 20, top: 300, angle: Math.PI }],
    ['top', { left: 120, top: -50 }, { left: 120, top: 100, angle: -Math.PI / 2 }],
    ['bottom', { left: 120, top: 5000 }, { left: 120, top: 500, angle: Math.PI / 2 }],
  ])('stops at the %s edge a point beyond it, with the arrow towards it', (_, point, expected) => {
    expect(pinToEdge(point, false, box)).toEqual(expected);
  });

  it('puts at the edge a point that is under the interface, and one behind the camera that falls in the box', () => {
    expect(pinToEdge({ left: 120, top: 60 }, true, box)).toMatchObject({ top: 100, angle: -Math.PI / 2 });
    expect(pinToEdge({ left: 130, top: 300 }, false, box)).toEqual({ left: 220, top: 300, angle: 0 });
  });

  it('stays finite when the point is the centre', () => {
    expect(pinToEdge({ left: 120, top: 300 }, false, box)).toEqual({ left: 120, top: 300, angle: 0 });
  });
});
