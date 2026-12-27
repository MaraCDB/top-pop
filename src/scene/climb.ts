import { MathUtils } from 'three';
import { distanceBetween } from '../core/geometry';
import type { Point } from '../core/sheets';
import { BALCONY_HEIGHT } from './toy-style';

export interface Climb {
  path: Point[];
  isUp: boolean;
}

export interface ClimbPose {
  at: Point;
  heading: Point;
  height: number;
}

const SPEED = 3.5;
const FIRST_STEP = 0.05;
const LAST_STEP = 0.84;

/**
 * Returns where the player is on the stairs after some seconds, or null when the climb is over. The path goes from the point where the player was to the near end of the stairs and then to the far one; the flat stretch before the first step and the one after the last are part of it.
 */
export function poseOnStairs({ path, isUp }: Climb, seconds: number): ClimbPose | null {
  const [from, near, far] = path;
  const approach = distanceBetween(from, near);
  const travelled = seconds * SPEED - approach;
  if (travelled < 0) return { ...poseBetween(from, near, 1 + travelled / approach), height: isUp ? 0 : BALCONY_HEIGHT };
  const share = travelled / distanceBetween(near, far);
  if (share >= 1) return null;
  const upShare = isUp ? share : 1 - share;
  const height = BALCONY_HEIGHT * MathUtils.clamp((upShare - FIRST_STEP) / (LAST_STEP - FIRST_STEP), 0, 1);
  return { ...poseBetween(near, far, share), height };
}

function poseBetween(start: Point, end: Point, share: number): { at: Point; heading: Point } {
  const heading = { x: end.x - start.x, z: end.z - start.z };
  return { at: { x: start.x + heading.x * share, z: start.z + heading.z * share }, heading };
}
