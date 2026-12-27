import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import type { Point } from '../core/sheets';

export type View = 'city' | 'room' | 'balcony' | 'show';

export interface Framing {
  eye: Vector3;
  aim: Vector3;
}

export interface FollowCamera {
  camera: PerspectiveCamera;
  readonly distance: number;
  setView(view: View): void;
  resize(aspect: number): void;
  follow(at: Point, seconds: number, calm: boolean): void;
  jump(): void;
}

const FIELD_OF_VIEW = 32;
const EASE_PER_SECOND = 4;
const ROOM_PAN = 3;
const HALF_HEIGHT_TANGENT = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));

const INSIDE = { direction: new Vector3(0, 0.62, 1).normalize(), halfWidth: { narrow: 5.6, wide: 9.6 }, halfHeight: 8.2 };

const FRAMINGS: Record<View, { direction: Vector3; halfWidth: { narrow: number; wide: number }; halfHeight: number; aimOf(at: Point, isNarrow: boolean): Vector3 }> = {
  city: {
    direction: new Vector3(0, 0.95, 1).normalize(),
    halfWidth: { narrow: 9, wide: 19 },
    halfHeight: 11.5,
    aimOf: ({ x, z }) => new Vector3(x, 1.5, z - 2),
  },
  show: {
    direction: new Vector3(0, 0.95, 1).normalize(),
    halfWidth: { narrow: 17, wide: 24 },
    halfHeight: 17,
    aimOf: ({ x, z }) => new Vector3(x, 1.5, z),
  },
  room: {
    ...INSIDE,
    aimOf: ({ x }, isNarrow) => (isNarrow ? new Vector3(MathUtils.clamp(x, -ROOM_PAN, ROOM_PAN), 1.7, 3.6) : new Vector3(0, 2.2, 3.6)),
  },
  balcony: {
    ...INSIDE,
    aimOf: ({ x }, isNarrow) => (isNarrow ? new Vector3(MathUtils.clamp(x, -ROOM_PAN, ROOM_PAN), 4.2, 2) : new Vector3(0, 4.4, 2)),
  },
};

/**
 * Returns where the camera stands and looks in a view, so that its half width and half height fit the shape of the screen.
 */
export function frameView(view: View, aspect: number, at: Point): Framing {
  const { direction, halfWidth, halfHeight, aimOf } = FRAMINGS[view];
  const isNarrow = aspect < 1;
  const width = isNarrow ? halfWidth.narrow : halfWidth.wide;
  const distance = Math.max(width / (HALF_HEIGHT_TANGENT * aspect), halfHeight / HALF_HEIGHT_TANGENT);
  const aim = aimOf(at, isNarrow);
  return { aim, eye: direction.clone().multiplyScalar(distance).add(aim) };
}

/**
 * Creates the camera that follows the player: gently, or without any delay when `calm` is on or after `jump`.
 */
export function createFollowCamera(): FollowCamera {
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 2, 900);
  const aim = new Vector3();
  let view: View = 'city';
  let isSettled = false;

  return {
    camera,
    get distance() {
      return camera.position.distanceTo(aim);
    },
    setView(next) {
      view = next;
    },
    resize(aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
    follow(at, seconds, calm) {
      const wanted = frameView(view, camera.aspect, at);
      const ease = calm || !isSettled ? 1 : 1 - Math.exp(-seconds * EASE_PER_SECOND);
      isSettled = true;
      camera.position.lerp(wanted.eye, ease);
      aim.lerp(wanted.aim, ease);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
    },
    jump() {
      isSettled = false;
    },
  };
}
