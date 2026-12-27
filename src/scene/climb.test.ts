import { describe, expect, it } from 'vitest';
import { poseOnStairs, type Climb } from './climb';
import { BALCONY_HEIGHT } from './toy-style';

const foot = { x: 6.2, z: 4.6 };
const top = { x: 6.2, z: -1 };
const up: Climb = { path: [{ x: 4.2, z: 4.6 }, foot, top], isUp: true };
const down: Climb = { path: [top, top, foot], isUp: false };

function posesOf(climb: Climb) {
  const poses = [];
  for (let pose = poseOnStairs(climb, 0); pose; pose = poseOnStairs(climb, poses.length / 30)) poses.push(pose);
  return poses;
}

describe('poseOnStairs', () => {
  it('goes to the stairs on the floor, and then only up to the balcony', () => {
    const poses = posesOf(up);
    const heights = poses.map(({ height }) => height);

    expect(poses[0]).toEqual({ at: up.path[0], heading: { x: 2, z: 0 }, height: 0 });
    expect(poses.filter(({ at }) => at.x < foot.x).every(({ height }) => height === 0)).toBe(true);
    expect(heights).toEqual(heights.toSorted((first, second) => first - second));
    expect(heights.at(-1)).toBeCloseTo(BALCONY_HEIGHT);
    expect(poses.at(-1)!.at.z).toBeLessThan(0);
  });

  it('starts high and comes down, looking towards the room', () => {
    const poses = posesOf(down);

    expect(poses[0].height).toBeCloseTo(BALCONY_HEIGHT);
    expect(poses.at(-1)!.height).toBeCloseTo(0);
    expect(poses.every(({ heading }) => heading.z > 0)).toBe(true);
  });

  it('lasts between one and three seconds, and then ends', () => {
    for (const climb of [up, down]) {
      const seconds = posesOf(climb).length / 30;
      expect(seconds).toBeGreaterThan(1);
      expect(seconds).toBeLessThan(3);
      expect(poseOnStairs(climb, 60)).toBeNull();
    }
  });
});
