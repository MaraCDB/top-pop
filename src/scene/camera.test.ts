import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { createFollowCamera } from './camera';

const PLAYER = { x: -22, z: 0.6 };

function settledCamera(aspect: number) {
  const follower = createFollowCamera();
  follower.resize(aspect);
  follower.follow(PLAYER, 0, false);
  return follower;
}

describe('createFollowCamera', () => {
  it.each([
    [390, 844, 9],
    [844, 390, 19],
    [1440, 900, 19],
  ])('fits the city around the player at %ix%i', (width, height, halfWidth) => {
    const { camera } = settledCamera(width / height);
    const right = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    const up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const aim = new Vector3(PLAYER.x, 1.5, PLAYER.z - 2);
    const reach = (direction: Vector3, distance: number, axis: 'x' | 'y') =>
      Math.abs(aim.clone().addScaledVector(direction, distance).project(camera)[axis]);

    const across = reach(right, halfWidth, 'x');
    const upwards = reach(up, 11.5, 'y');

    expect(across).toBeLessThanOrEqual(1.0001);
    expect(upwards).toBeLessThanOrEqual(1.0001);
    expect(Math.max(across, upwards)).toBeCloseTo(1);
    const player = new Vector3(PLAYER.x, 1, PLAYER.z).project(camera);
    expect(Math.abs(player.x)).toBeLessThan(0.01);
    expect(Math.abs(player.y)).toBeLessThan(0.25);
  });

  it('follows gently, at the same pace at every frame rate', () => {
    const [smooth, choppy] = [settledCamera(1), settledCamera(1)];
    const start = smooth.camera.position.x;
    const target = { ...PLAYER, x: PLAYER.x + 10 };

    for (let step = 0; step < 4; step++) smooth.follow(target, 0.01, false);
    choppy.follow(target, 0.04, false);

    expect(smooth.camera.position.x).toBeCloseTo(choppy.camera.position.x);
    expect(smooth.camera.position.x - start).toBeGreaterThan(1);
    expect(smooth.camera.position.x - start).toBeLessThan(2);
  });

  it('keeps exactly on the player in a calm game and right after a jump', () => {
    const [calm, jumping] = [settledCamera(1), settledCamera(1)];
    const start = calm.camera.position.x;
    const target = { ...PLAYER, x: PLAYER.x + 10 };

    calm.follow(target, 0.001, true);
    jumping.jump();
    jumping.follow(target, 0.001, false);

    expect(calm.camera.position.x - start).toBeCloseTo(10);
    expect(jumping.camera.position.x - start).toBeCloseTo(10);
  });
});
