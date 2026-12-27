import { describe, expect, it } from 'vitest';
import { readJoystick } from './joystick';

const RADIUS = 60;

describe('readJoystick', () => {
  it('gives no direction at the centre', () => {
    expect(readJoystick({ x: 0, z: 0 }, RADIUS)).toEqual({ direction: null, knob: { x: 0, z: 0 } });
  });

  it('gives no direction below 20% of the radius, but moves the knob', () => {
    expect(readJoystick({ x: RADIUS * 0.19, z: 0 }, RADIUS)).toEqual({ direction: null, knob: { x: RADIUS * 0.19, z: 0 } });
  });

  it('gives a direction of length 1 from 20% of the radius', () => {
    expect(readJoystick({ x: 0, z: -RADIUS * 0.21 }, RADIUS).direction).toEqual({ x: 0, z: -1 });
  });

  it.each([
    ['a diagonal inside the radius', { x: 20, z: 20 }, Math.hypot(20, 20)],
    ['a diagonal beyond the radius', { x: -300, z: 400 }, RADIUS],
  ])('keeps the direction at length 1 and the knob within the radius with %s', (_, offset, reach) => {
    const { direction, knob } = readJoystick(offset, RADIUS);

    expect(Math.hypot(direction?.x ?? 0, direction?.z ?? 0)).toBeCloseTo(1);
    expect(Math.hypot(knob.x, knob.z)).toBeCloseTo(reach);
    expect(Math.atan2(knob.z, knob.x)).toBeCloseTo(Math.atan2(offset.z, offset.x));
  });

  it('gives no direction while the joystick has no size', () => {
    expect(readJoystick({ x: 5, z: 5 }, 0)).toEqual({ direction: null, knob: { x: 0, z: 0 } });
  });
});
