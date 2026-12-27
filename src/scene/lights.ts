import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShadowMaterial,
  type BufferGeometry,
  type Scene,
} from 'three';
import type { LightLook } from '../core/sheets';
import { mat } from './kit';
import { DAY_COLORS } from './palette';

export interface Lights {
  useShadows(isOn: boolean): void;
}

export interface DropShadow {
  mesh: Mesh;
  moveTo(x: number, z: number, angle?: number): void;
}

export const DAY_LIGHT: LightLook = { sky: '#bfe6ee', hemisphere: 1.7, sun: 1.9, sunColor: '#fff4dc' };

const GROUND_LIGHT = '#b9a9d8';
const SHADOW_MAP_SIZE = 2048;
const SHADOW_HALF_WIDTH = 78;
const SHADOW_HALF_DEPTH = SHADOW_HALF_WIDTH * 0.8;
const SHADOW_CENTER_X = 14;
const SUN_OFFSET = { x: -42, y: 102, z: 72 };
const FLOOR_HEIGHT = -2;
const DROP_SHADOW_HEIGHT = 0.16;

/**
 * Adds sky, sun and the floor under the carpet to a scene; the shadow of the sun covers the whole city.
 */
export function addLights(scene: Scene, { sky, hemisphere, sun: sunStrength, sunColor }: LightLook): Lights {
  const sun = new DirectionalLight(sunColor, sunStrength);
  sun.target.position.set(SHADOW_CENTER_X, 0, 0);
  sun.position.set(SHADOW_CENTER_X + SUN_OFFSET.x, SUN_OFFSET.y, SUN_OFFSET.z);
  sun.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
  sun.shadow.normalBias = SHADOW_HALF_WIDTH * 0.002;
  Object.assign(sun.shadow.camera, {
    left: -SHADOW_HALF_WIDTH,
    right: SHADOW_HALF_WIDTH,
    top: SHADOW_HALF_DEPTH,
    bottom: -SHADOW_HALF_DEPTH,
    near: 1,
    far: SHADOW_HALF_WIDTH * 4,
  });

  const floor = new Mesh(new PlaneGeometry(500, 400).rotateX(-Math.PI / 2), new ShadowMaterial({ color: DAY_COLORS.ink, opacity: 0.22 }));
  floor.position.y = FLOOR_HEIGHT;
  floor.receiveShadow = true;

  scene.background = new Color(sky);
  scene.add(new Group().add(new HemisphereLight('#ffffff', GROUND_LIGHT, hemisphere), sun, sun.target, floor));

  return {
    useShadows(isOn) {
      sun.castShadow = isOn;
      floor.visible = isOn;
    },
  };
}

function createDropShadow(geometry: BufferGeometry, shift: { x: number; z: number }): DropShadow {
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ color: DAY_COLORS.ink, transparent: true, opacity: 0.32, depthWrite: false }));
  return {
    mesh,
    moveTo(x, z, angle = mesh.rotation.y) {
      mesh.position.set(x + shift.x, DROP_SHADOW_HEIGHT, z + shift.z);
      mesh.rotation.y = angle;
    },
  };
}

/**
 * Draws the shadow of a person: an oval stretched away from the sun.
 */
export function createPersonShadow(): DropShadow {
  const awayFromSun = Math.atan2(-SUN_OFFSET.x, -SUN_OFFSET.z);
  return createDropShadow(mat(1.15, 2.3, 0.55).rotateY(awayFromSun), { x: 0.4, z: -0.68 });
}

/**
 * Draws the shadow of a car, a little wider than the car and shifted away from the sun.
 */
export function createCarShadow(): DropShadow {
  return createDropShadow(mat(2.1, 3.3, 0.6), { x: 0.4, z: -0.6 });
}
