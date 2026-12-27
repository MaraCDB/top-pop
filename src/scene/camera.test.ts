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

describe('the view of the balcony', () => {
  it.each([
    [390, 844],
    [844, 390],
    [568, 320],
    [1440, 900],
  ])('keeps the whole player in the picture, on the balcony and at the foot of the stairs, at %ix%i', (width, height) => {
    const follower = createFollowCamera();
    follower.setView('balcony');
    follower.resize(width / height);
    for (const [x, floor, z] of [
      [-6.6, 5, -1],
      [0, 5, -2.6],
      [6.6, 5, -0.8],
      [6.2, 0, 4.6],
    ]) {
      follower.jump();
      follower.follow({ x, z }, 0, false);
      follower.camera.updateMatrixWorld();
      for (const top of [floor, floor + 3]) {
        const seen = new Vector3(x, top, z).project(follower.camera);
        expect(Math.abs(seen.x)).toBeLessThan(0.95);
        expect(Math.abs(seen.y)).toBeLessThan(0.95);
      }
    }
  });
});

describe('the view of a room', () => {
  it.each([
    [390, 844],
    [844, 390],
    [1440, 900],
  ])('keeps the player and the width it needs in the picture at %ix%i', (width, height) => {
    const follower = createFollowCamera();
    follower.setView('room');
    follower.resize(width / height);
    for (const at of [{ x: -6, z: 1 }, { x: 6, z: 9 }, { x: 0, z: 5 }]) {
      follower.jump();
      follower.follow(at, 0, false);
      follower.camera.updateMatrixWorld();
      const { x, y } = new Vector3(at.x, 1.5, at.z).project(follower.camera);
      expect(Math.abs(x)).toBeLessThan(0.95);
      expect(Math.abs(y)).toBeLessThan(0.95);
    }
  });

  it('is closer than the one of the city, and goes back to it', () => {
    const follower = settledCamera(1440 / 900);
    const inCity = follower.distance;
    const distanceIn = (view: 'city' | 'room' | 'show') => {
      follower.setView(view);
      follower.jump();
      follower.follow(PLAYER, 0, false);
      return follower.distance;
    };

    expect(distanceIn('room')).toBeLessThan(inCity);
    expect(distanceIn('show')).toBeGreaterThan(inCity);
    expect(distanceIn('city')).toBeCloseTo(inCity);
  });
});
