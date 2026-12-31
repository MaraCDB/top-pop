import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { USUAL_ROOM } from '../core/areas';
import type { Point, RoomSize } from '../core/sheets';

export type View = 'city' | 'room' | 'balcony' | 'show' | 'creator';

export interface Framing {
  eye: Vector3;
  aim: Vector3;
}

export interface FollowCamera {
  camera: PerspectiveCamera;
  readonly distance: number;
  setView(view: View, room?: RoomSize, floor?: number): void;
  resize(aspect: number): void;
  follow(at: Point, seconds: number, calm: boolean): void;
  jump(): void;
}

const FIELD_OF_VIEW = 32;
const EASE_PER_SECOND = 4;
const HALF_HEIGHT_TANGENT = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));

const ROOM_NARROW_HALF_WIDTH = 11;
const ROOM_MARGIN = { narrow: 1.4, wide: 1.6 };
const ROOM_HALF_HEIGHT = { base: 6.2, perDepth: 0.3 };
const ROOM_AIM_PER_DEPTH = 0.327;
const ROOM_AIM_DROP_PER_EXTRA_DEPTH = 0.2;
const BALCONY_AIM_Z = 2;

const CREATOR_DIRECTION = new Vector3(0, 0.35, 1).normalize();
const CREATOR_FIGURE = { halfWidth: 1.15, halfHeight: 1.8, centerHeight: 1.76 };
const CREATOR_FREE_AREA = {
  portrait: { centerX: 0, centerY: 0.55, halfWidth: 0.9, halfHeight: 0.4 },
  landscape: { centerX: -0.5, centerY: 0, halfWidth: 0.4, halfHeight: 0.85 },
};

interface ViewShape {
  direction: Vector3;
  halfWidth: { narrow: number; wide: number };
  halfHeight: number;
  aimOf(at: Point, isNarrow: boolean): Vector3;
}

const OUTSIDE: Record<'city' | 'show', ViewShape> = {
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
};

function insideShape(view: 'room' | 'balcony', { width, depth }: RoomSize): ViewShape {
  const pan = Math.max(0, width / 2 + ROOM_MARGIN.narrow - ROOM_NARROW_HALF_WIDTH);
  const aim = view === 'room' ? { narrow: 1.7, wide: 3.2 - (depth - USUAL_ROOM.depth) * ROOM_AIM_DROP_PER_EXTRA_DEPTH, z: depth * ROOM_AIM_PER_DEPTH } : { narrow: 4.2, wide: 4.4, z: BALCONY_AIM_Z };
  return {
    direction: new Vector3(0, 0.62, 1).normalize(),
    halfWidth: { narrow: ROOM_NARROW_HALF_WIDTH, wide: width / 2 + ROOM_MARGIN.wide },
    halfHeight: ROOM_HALF_HEIGHT.base + depth * ROOM_HALF_HEIGHT.perDepth,
    aimOf: ({ x }, isNarrow) => (isNarrow ? new Vector3(MathUtils.clamp(x, -pan, pan), aim.narrow, aim.z) : new Vector3(0, aim.wide, aim.z)),
  };
}

function frameCreator(aspect: number, { x, z }: Point, floor: number): Framing {
  const { centerX, centerY, halfWidth, halfHeight } = aspect < 1 ? CREATOR_FREE_AREA.portrait : CREATOR_FREE_AREA.landscape;
  const distance = Math.max(CREATOR_FIGURE.halfHeight / (halfHeight * HALF_HEIGHT_TANGENT), CREATOR_FIGURE.halfWidth / (halfWidth * HALF_HEIGHT_TANGENT * aspect));
  const elevation = Math.atan2(CREATOR_DIRECTION.y, CREATOR_DIRECTION.z);
  const up = new Vector3(0, Math.cos(elevation), -Math.sin(elevation));
  const aim = new Vector3(x - centerX * HALF_HEIGHT_TANGENT * aspect * distance, floor + CREATOR_FIGURE.centerHeight, z).addScaledVector(up, -centerY * HALF_HEIGHT_TANGENT * distance);
  return { aim, eye: CREATOR_DIRECTION.clone().multiplyScalar(distance).add(aim) };
}

/**
 * Returns where the camera stands and looks in a view, so that its half width and half height fit the shape of the screen. Inside a place they come from the size of the room.
 * The `creator` view is a close-up of the player standing at `at`, on a floor `floor` high and drawn at the scale of 1, placed in the part of the screen that the panel leaves free: the upper half on a tall screen, the left half on a wide one.
 */
export function frameView(view: View, aspect: number, at: Point, room: RoomSize = USUAL_ROOM, floor = 0): Framing {
  if (view === 'creator') return frameCreator(aspect, at, floor);
  const { direction, halfWidth, halfHeight, aimOf } = view === 'city' || view === 'show' ? OUTSIDE[view] : insideShape(view, room);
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
  let roomInView: RoomSize | undefined;
  let floorInView = 0;
  let isSettled = false;

  return {
    camera,
    get distance() {
      return camera.position.distanceTo(aim);
    },
    setView(next, room, floor = 0) {
      view = next;
      roomInView = room;
      floorInView = floor;
    },
    resize(aspect) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    },
    follow(at, seconds, calm) {
      const wanted = frameView(view, camera.aspect, at, roomInView, floorInView);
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
