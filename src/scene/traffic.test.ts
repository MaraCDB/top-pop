import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { distanceBetween } from '../core/geometry';
import { sampleStreet } from '../core/streets';
import { createPalette } from './palette';
import { advanceCar, createTraffic, LANE_SPACING, placeOnLane } from './traffic';

const ring = loadCatalog().pieces.town.streets.find(({ id }) => id === 'ring')!;
const lane = sampleStreet(ring, LANE_SPACING).slice(0, -1);
const FAR = { x: 500, z: 500 };
const FRAME = 1 / 60;

describe('advanceCar', () => {
  it('drives on when the road is free, and passes the end of the ring', () => {
    expect(advanceCar(lane, 10, 1, FAR, [])).toBeCloseTo(21);
    expect(advanceCar(lane, lane.length - 0.5, 0.1, FAR, [])).toBeCloseTo(0.6);
  });

  it('stops in front of the player and leaves again when the way is free', () => {
    const player = placeOnLane(lane, 60);
    let position = 40;
    for (let frame = 0; frame < 600; frame++) position = advanceCar(lane, position, FRAME, player, []);

    const gap = distanceBetween(placeOnLane(lane, position), player);
    expect(gap).toBeGreaterThan(2.4);
    expect(gap).toBeLessThan(8);
    expect(advanceCar(lane, position, FRAME, player, [])).toBe(position);
    expect(advanceCar(lane, position, FRAME, FAR, [])).toBeGreaterThan(position);
  });

  it('waits behind another car', () => {
    expect(advanceCar(lane, 40, FRAME, FAR, [placeOnLane(lane, 46)])).toBe(40);
  });
});

describe('placeOnLane', () => {
  it('keeps the car on the right of the middle of the road', () => {
    const { x, z } = placeOnLane(lane, 100);
    const { x: middleX, z: middleZ, tx, tz } = lane[100];

    expect(Math.hypot(x - middleX, z - middleZ)).toBeCloseTo(1.35);
    expect((x - middleX) * -tz + (z - middleZ) * tx).toBeCloseTo(1.35);
  });
});

describe('createTraffic', () => {
  it('moves two cars, each with its shadow under it, that never touch', () => {
    const { root, update } = createTraffic(lane, createPalette());
    const [firstCar, firstShadow, secondCar, secondShadow] = root.children;
    const start = firstCar.position.clone();
    let nearest = Infinity;

    for (let frame = 0; frame < 3600; frame++) {
      update(FRAME, frame < 1800 ? placeOnLane(lane, 60) : FAR);
      nearest = Math.min(nearest, firstCar.position.distanceTo(secondCar.position));
    }

    expect(root.children).toHaveLength(4);
    expect(firstCar.position.distanceTo(start)).toBeGreaterThan(1);
    expect(nearest).toBeGreaterThan(2.4);
    for (const [car, shadow] of [
      [firstCar, firstShadow],
      [secondCar, secondShadow],
    ]) {
      expect(Math.hypot(shadow.position.x - car.position.x, shadow.position.z - car.position.z)).toBeLessThan(1);
    }
  });
});
