import { Group, MathUtils, Mesh } from 'three';
import { distanceBetween } from '../core/geometry';
import type { Point, SlotName } from '../core/sheets';
import type { StreetPoint } from '../core/streets';
import { bakeParts } from './bake';
import { createCarShadow } from './lights';
import { outlineMaterial, type Palette } from './palette';
import { shapes } from './shapes';

export interface Traffic {
  root: Group;
  update(seconds: number, player: Point): void;
}

export const LANE_SPACING = 0.5;

const CARS: { color: SlotName; start: number }[] = [
  { color: 'red', start: 40 },
  { color: 'blue', start: 210 },
];
const POINTS_PER_SECOND = 11;
const POINTS_AHEAD = 6;
const STOP_DISTANCE = 3.4;
const TOUCH_DISTANCE = 2.4;
const LANE_SHIFT = 1.35;
const CAR_HEIGHT = 0.07;

/**
 * Returns where a car stands on the right-hand side of a closed lane; the position counts the points of the lane, fractions included.
 */
export function placeOnLane(lane: StreetPoint[], position: number): Point & { angle: number } {
  const { x, z, tx, tz } = lane[Math.floor(position) % lane.length];
  const next = lane[(Math.floor(position) + 1) % lane.length];
  const share = position % 1;
  return { x: MathUtils.lerp(x, next.x, share) - tz * LANE_SHIFT, z: MathUtils.lerp(z, next.z, share) + tx * LANE_SHIFT, angle: Math.atan2(tx, tz) };
}

/**
 * Moves a car along its lane, unless the player or another car is in front of it.
 */
export function advanceCar(lane: StreetPoint[], position: number, seconds: number, player: Point, otherCars: Point[]): number {
  const ahead = lane[Math.floor(position + POINTS_AHEAD) % lane.length];
  const isBlocked =
    distanceBetween(placeOnLane(lane, position), player) <= TOUCH_DISTANCE ||
    [player, ...otherCars].some((obstacle) => distanceBetween(ahead, obstacle) <= STOP_DISTANCE);
  return isBlocked ? position : (position + seconds * POINTS_PER_SECOND) % lane.length;
}

/**
 * Creates the cars that drive around a closed lane sampled every `LANE_SPACING`; lane and player use the same coordinates.
 */
export function createTraffic(lane: StreetPoint[], palette: Palette): Traffic {
  const root = new Group();
  const cars = CARS.map(({ color, start }) => {
    const { fill, outline } = bakeParts(shapes.car({ color, crown: 'green' }));
    const body = new Group().add(new Mesh(fill, palette.material), new Mesh(outline, outlineMaterial));
    const shadow = createCarShadow();
    root.add(body, shadow.mesh);
    return { body, shadow, position: start % lane.length };
  });

  function placeCars() {
    for (const { body, shadow, position } of cars) {
      const { x, z, angle } = placeOnLane(lane, position);
      body.position.set(x, CAR_HEIGHT, z);
      body.rotation.y = angle;
      shadow.moveTo(x, z, angle);
    }
  }

  placeCars();
  return {
    root,
    update(seconds, player) {
      for (const car of cars) {
        const others = cars.filter((other) => other !== car).map(({ position }) => placeOnLane(lane, position));
        car.position = advanceCar(lane, car.position, seconds, player, others);
      }
      placeCars();
    },
  };
}
