import { Mesh, Plane, Ray, Raycaster, Vector2, Vector3, type BufferGeometry, type Camera, type Matrix4 } from 'three';
import type { Point, Spot } from '../core/sheets';

export interface Target {
  kind: 'place' | 'resident' | 'friend-house' | 'fishing' | 'catches' | 'node' | 'roll' | 'next-roll' | 'object' | 'order' | 'surprise';
  id: string;
}

export interface Body {
  id: string;
  mesh: Mesh;
}

export interface TapTarget {
  target: Target;
  mesh: Mesh;
  front: Spot;
}

export interface ScreenPoint {
  left: number;
  top: number;
}

const DRAG_DISTANCE = 10;

/**
 * Returns the ray that goes from the camera through a point of the canvas, both in CSS pixels.
 */
export function rayThrough(camera: Camera, { left, top }: ScreenPoint, { width, height }: { width: number; height: number }): Ray {
  const raycaster = new Raycaster();
  raycaster.setFromCamera(new Vector2((left / width) * 2 - 1, 1 - (top / height) * 2), camera);
  return raycaster.ray;
}

/**
 * Creates the solid that a tap must touch, out of the scene: the matrix takes its geometry to the coordinates of the scene.
 */
export function createBody(id: string, geometry: BufferGeometry, matrix: Matrix4): Body {
  const mesh = new Mesh(geometry);
  mesh.matrixWorld.copy(matrix);
  return { id, mesh };
}

/**
 * Tells how far from the start of the ray its surface is, or null when the ray misses it.
 */
export function distanceTo(ray: Ray, mesh: Mesh): number | null {
  return new Raycaster(ray.origin, ray.direction).intersectObject(mesh, false)[0]?.distance ?? null;
}

/**
 * Returns the target nearest to the camera among those whose surface the ray meets: the gaps beside a roof are not part of a building.
 */
export function findTarget(ray: Ray, targets: TapTarget[]): TapTarget | null {
  const met = targets.flatMap((item) => {
    const distance = distanceTo(ray, item.mesh);
    return distance === null ? [] : [{ item, distance }];
  });
  return met.sort((first, second) => first.distance - second.distance)[0]?.item ?? null;
}

/**
 * Returns the point under the ray of the ground, or of a floor at another height, or null when the ray points at the sky.
 */
export function findGround(ray: Ray, height = 0): Point | null {
  const hit = ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -height), new Vector3());
  return hit && { x: hit.x, z: hit.z };
}

/**
 * Calls `onTap` with the point of the element where a finger or the main mouse button went up without moving more than 10 px. Returns the function that stops listening.
 */
export function listenForTaps(element: HTMLElement, onTap: (point: ScreenPoint) => void): () => void {
  const listening = new AbortController();
  const options = { signal: listening.signal };
  const starts = new Map<number, ScreenPoint>();
  const isDrag = ({ pointerId, clientX, clientY }: PointerEvent) => {
    const start = starts.get(pointerId);
    return !start || Math.hypot(clientX - start.left, clientY - start.top) > DRAG_DISTANCE;
  };

  element.addEventListener(
    'pointerdown',
    ({ button, pointerId, clientX, clientY }) => {
      if (button === 0) starts.set(pointerId, { left: clientX, top: clientY });
    },
    options,
  );
  element.addEventListener(
    'pointermove',
    (event) => {
      if (isDrag(event)) starts.delete(event.pointerId);
    },
    options,
  );
  element.addEventListener('pointercancel', ({ pointerId }) => starts.delete(pointerId), options);
  element.addEventListener(
    'pointerup',
    (event) => {
      const isTap = !isDrag(event);
      starts.delete(event.pointerId);
      if (!isTap) return;
      const { left, top } = element.getBoundingClientRect();
      onTap({ left: event.clientX - left, top: event.clientY - top });
    },
    options,
  );
  return () => listening.abort();
}
