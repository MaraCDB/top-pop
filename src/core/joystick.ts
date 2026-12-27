import type { Point } from './sheets';

export interface JoystickReading {
  direction: Point | null;
  knob: Point;
}

const DEAD_ZONE = 0.2;

/**
 * Turns the finger's offset from the centre of the joystick into a direction of length 1, or null near the centre, and into the place of the knob, which never leaves the radius; x points right and z points down.
 */
export function readJoystick({ x, z }: Point, radius: number): JoystickReading {
  const length = Math.hypot(x, z);
  if (length === 0 || radius <= 0) return { direction: null, knob: { x: 0, z: 0 } };
  const direction = { x: x / length, z: z / length };
  const reach = Math.min(length, radius);
  return { direction: length < radius * DEAD_ZONE ? null : direction, knob: { x: direction.x * reach, z: direction.z * reach } };
}
