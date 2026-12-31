import { Mesh, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { USUAL_ROOM } from '../core/areas';
import { AVATAR_OPTIONS } from '../core/names';
import type { AvatarLook, RoomSize } from '../core/sheets';
import { exitOf } from '../core/spots';
import { createFigure, DEFAULT_LOOK } from './avatar';
import { createFollowCamera, frameView } from './camera';
import { RAILING } from './home-case';
import { BALCONY_HEIGHT } from './toy-style';

const PLAYER = { x: -22, z: 0.6 };
const MIDDLE_ROOM: RoomSize = { width: 20, depth: 14 };
const LARGE_ROOM: RoomSize = { width: 24, depth: 16 };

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

describe('the railing of the balcony', () => {
  it.each([
    [390, 844],
    [1440, 900],
  ])('stays wholly in the picture with the player behind it at %ix%i', (width, height) => {
    const follower = createFollowCamera();
    follower.setView('balcony');
    follower.resize(width / height);
    for (const x of [-6.6, 0, 6.6]) {
      for (const z of [-2.6, -0.8]) {
        follower.jump();
        follower.follow({ x, z }, 0, false);
        const points = [
          new Vector3(x, BALCONY_HEIGHT, z),
          new Vector3(x, BALCONY_HEIGHT + 3, z),
          ...[RAILING.from, RAILING.to].flatMap((end) =>
            [BALCONY_HEIGHT, BALCONY_HEIGHT + RAILING.height].map((y) => new Vector3(end, y, RAILING.z)),
          ),
        ];
        for (const point of points) {
          const seen = point.project(follower.camera);
          expect(Math.abs(seen.x)).toBeLessThan(1);
          expect(Math.abs(seen.y)).toBeLessThan(1);
        }
      }
    }
  });
});

describe('the view of a room on a wide screen', () => {
  const CANVAS = { width: 1050, height: 656 };
  const BUTTONS_FROM_BOTTOM = 60;
  const { park } = loadCatalog().places;

  it.each([park.interior!.size!, MIDDLE_ROOM])('shows the whole doormat above the buttons, and the front edge of the floor, in a room of %o', (size) => {
    const place = { ...park, interior: { ...park.interior!, size } };
    const follower = createFollowCamera();
    follower.setView('room', size);
    follower.resize(CANVAS.width / CANVAS.height);
    follower.follow(place.interior.entry, 0, false);
    const onScreen = (x: number, z: number) => new Vector3(x, 0.1, z).project(follower.camera);
    const exit = exitOf(place);

    for (const x of [exit.x - 1, exit.x + 1]) {
      expect(((1 - onScreen(x, exit.z + 0.5).y) / 2) * CANVAS.height).toBeLessThan(CANVAS.height - BUTTONS_FROM_BOTTOM);
    }
    for (const x of [-size.width / 2, size.width / 2]) expect(onScreen(x, size.depth).y).toBeGreaterThan(-1);
  });

  it('frames the usual room, the balcony and the phone as before', () => {
    const at = { x: 0, z: 5 };
    const wide = frameView('room', CANVAS.width / CANVAS.height, at, USUAL_ROOM);

    expect(wide.aim.toArray()).toEqual([0, expect.closeTo(3.2), expect.closeTo(3.597)]);
    expect(wide.eye.distanceTo(wide.aim)).toBeCloseTo(33.13, 1);
    expect(frameView('balcony', CANVAS.width / CANVAS.height, at, USUAL_ROOM).aim.y).toBeCloseTo(4.4);
    expect(frameView('room', 390 / 844, at, LARGE_ROOM).aim.y).toBeCloseTo(1.7);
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

  it.each([
    [390, 844, USUAL_ROOM],
    [390, 844, MIDDLE_ROOM],
    [390, 844, LARGE_ROOM],
    [844, 390, USUAL_ROOM],
    [844, 390, MIDDLE_ROOM],
    [844, 390, LARGE_ROOM],
    [1440, 900, USUAL_ROOM],
    [1440, 900, MIDDLE_ROOM],
    [1440, 900, LARGE_ROOM],
  ])('shows the whole floor at %ix%i, or on a phone at least 9 units of it on each side, in a room of %o', (width, height, room) => {
    const follower = createFollowCamera();
    follower.setView('room', room);
    follower.resize(width / height);
    follower.follow({ x: 0, z: 5 }, 0, false);
    const side = width < height ? Math.min(room.width / 2, 9) : room.width / 2;

    for (const x of [-side, side]) {
      for (const z of [0, room.depth]) {
        const seen = new Vector3(x, 0, z).project(follower.camera);
        expect(Math.abs(seen.x)).toBeLessThan(1);
        expect(Math.abs(seen.y)).toBeLessThan(1);
      }
    }
  });

  it('moves to the sides on a phone only in a room wider than the screen, up to its walls', () => {
    const follower = createFollowCamera();
    follower.resize(390 / 844);
    const eyeAt = (x: number, room: RoomSize) => {
      follower.setView('room', room);
      follower.jump();
      follower.follow({ x, z: 5 }, 0, false);
      return follower.camera.position.x;
    };

    expect(eyeAt(6.8, USUAL_ROOM)).toBeCloseTo(0);
    expect(eyeAt(10.8, LARGE_ROOM)).toBeGreaterThan(1);
    expect(new Vector3(LARGE_ROOM.width / 2, 0, 5).project(follower.camera).x).toBeLessThan(1);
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

describe('the view of the creator', () => {
  const FREE_AREA = { fromMiddle: 0.05, fromEdge: 0.02 };
  const FIGURE_LOOKS = [
    ...AVATAR_OPTIONS.hairStyle.map((hairStyle) => ({ ...DEFAULT_LOOK, hairStyle })),
    ...AVATAR_OPTIONS.accessory.map((accessory) => ({ ...DEFAULT_LOOK, accessory })),
  ];

  const SCREEN_SIZES = [
    [390, 844],
    [390, 664],
    [375, 553],
    [360, 640],
    [844, 390],
    [568, 320],
    [1440, 900],
  ];
  const TURN_STEPS = 8;

  function figureVertices(look: AvatarLook, turn: number): Vector3[] {
    const figure = createFigure(look);
    figure.position.set(PLAYER.x, 0, PLAYER.z);
    figure.rotation.y = turn;
    figure.updateMatrixWorld(true);
    const vertices: Vector3[] = [];
    figure.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const positions = node.geometry.getAttribute('position');
      for (let index = 0; index < positions.count; index++) vertices.push(new Vector3().fromBufferAttribute(positions, index).applyMatrix4(node.matrixWorld));
    });
    return vertices;
  }

  function creatorCamera(width: number, height: number, floor = 0) {
    const follower = createFollowCamera();
    follower.setView('creator', undefined, floor);
    follower.resize(width / height);
    follower.follow(PLAYER, 0, false);
    return follower.camera;
  }

  it.each(SCREEN_SIZES)('keeps the whole standing player in the part that the panel leaves free, at every turn of the preview, at %ix%i', (width, height) => {
    const camera = creatorCamera(width, height);
    const isTall = width < height;
    const reach = { nearEdge: -Infinity, farEdge: -Infinity, sideEdge: -Infinity };

    for (const look of FIGURE_LOOKS) {
      for (let step = 0; step < TURN_STEPS; step++) {
        for (const vertex of figureVertices(look, (step * 2 * Math.PI) / TURN_STEPS)) {
          const { x, y } = vertex.project(camera);
          reach.sideEdge = Math.max(reach.sideEdge, Math.abs(isTall ? x : y));
          reach.nearEdge = Math.max(reach.nearEdge, isTall ? FREE_AREA.fromMiddle - y : -1 + FREE_AREA.fromEdge - x);
          reach.farEdge = Math.max(reach.farEdge, isTall ? y - (1 - FREE_AREA.fromEdge) : x + FREE_AREA.fromMiddle);
        }
      }
    }

    expect(reach.sideEdge).toBeLessThan(1 - FREE_AREA.fromEdge);
    expect(reach.nearEdge).toBeLessThan(0);
    expect(reach.farEdge).toBeLessThan(0);
  });

  it('is a close-up of a figure that fills most of the free part, from the front and a little above', () => {
    const camera = creatorCamera(390, 844);
    const feet = new Vector3(PLAYER.x, 0, PLAYER.z).project(camera);
    const head = new Vector3(PLAYER.x, 3.1, PLAYER.z).project(camera);

    expect(head.y - feet.y).toBeGreaterThan(0.6);
    expect(camera.position.z).toBeGreaterThan(PLAYER.z);
    expect(camera.position.y).toBeGreaterThan(1.7);
    expect(camera.position.y).toBeLessThan(10);
  });

  it('follows the floor the player stands on', () => {
    const [ground, upstairs] = [creatorCamera(390, 844), creatorCamera(390, 844, BALCONY_HEIGHT)];

    expect(upstairs.position.y - ground.position.y).toBeCloseTo(BALCONY_HEIGHT);
  });
});
