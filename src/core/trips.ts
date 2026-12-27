import { distanceBetween } from './geometry';
import { createWalker, stepWalker, type CityArea, type RoomArea, type Walker, type WalkerStep } from './movement';
import type { Point } from './sheets';

export interface Trip {
  at: Point;
  ended: WalkerStep['ended'];
  seconds: number;
  limit: number;
}

/**
 * Walks a whole route without the page, for the sheet check and the tests; `ended` is null when the trip lasts more than its time limit.
 */
export function simulateTrip(from: Point, route: Point[], area: CityArea | RoomArea, speed: number, dt: number): Trip {
  const length = route.reduce((total, point, index) => total + distanceBetween(route[index - 1] ?? from, point), 0);
  const limit = (3 * length) / speed + 5;
  let walker: Walker = { ...createWalker(from), route };
  let seconds = 0;
  while (seconds < limit) {
    const step = stepWalker(walker, { direction: null, speed }, area, dt);
    walker = step.walker;
    seconds += dt;
    if (step.ended) return { at: walker.at, ended: step.ended, seconds, limit };
  }
  return { at: walker.at, ended: null, seconds, limit };
}
