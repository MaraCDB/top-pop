import { Plane, Ray, Raycaster, Vector2, Vector3, type Box3, type Camera } from 'three';
import type { Point, Spot } from '../core/sheets';

export interface Target {
  kind: 'place' | 'resident' | 'friend-house' | 'node' | 'roll' | 'object' | 'surprise';
  id: string;
}

export interface TapTarget {
  target: Target;
  bounds: Box3;
  front: Spot;
}

export interface ScreenPoint {
  left: number;
  top: number;
}

const DRAG_DISTANCE = 10;
const GROUND = new Plane(new Vector3(0, 1, 0), 0);

/**
 * Returns the ray that goes from the camera through a point of the canvas, both in CSS pixels.
 */
export function rayThrough(camera: Camera, { left, top }: ScreenPoint, { width, height }: { width: number; height: number }): Ray {
  const raycaster = new Raycaster();
  raycaster.setFromCamera(new Vector2((left / width) * 2 - 1, 1 - (top / height) * 2), camera);
  return raycaster.ray;
}

/**
 * Returns the target nearest to the camera among those the ray meets.
 */
export function findTarget(ray: Ray, targets: TapTarget[]): TapTarget | null {
  const hit = new Vector3();
  const met = targets.flatMap((item) => (ray.intersectBox(item.bounds, hit) ? [{ item, distance: hit.distanceTo(ray.origin) }] : []));
  return met.sort((first, second) => first.distance - second.distance)[0]?.item ?? null;
}

/**
 * Returns the point of the ground under the ray, or null when it points at the sky.
 */
export function findGround(ray: Ray): Point | null {
  const hit = ray.intersectPlane(GROUND, new Vector3());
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
