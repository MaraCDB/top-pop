import { CatmullRomCurve3, Vector3 } from 'three';
import type { Anchor, PieceSheet, Point } from './sheets';

export type Outline = PieceSheet['outline'];

const OUTLINE_POINTS = 160;
const QUARTER_TURNS = {
  0: { cos: 1, sin: 0 },
  90: { cos: 0, sin: 1 },
  180: { cos: -1, sin: 0 },
  270: { cos: 0, sin: -1 },
};

const withoutNegativeZero = (value: number) => value + 0;

/**
 * Returns the distance between two points of the same area.
 */
export function distanceBetween(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.z - second.z);
}

/**
 * Turns a point of a piece into a point of the city; the angle turns like `rotation.y` in three, so at 90 the local x axis points north (negative z).
 */
export function toWorld(anchor: Anchor, point: Point): Point {
  const { cos, sin } = QUARTER_TURNS[anchor.angle];
  return {
    x: withoutNegativeZero(anchor.x + point.x * cos + point.z * sin),
    z: withoutNegativeZero(anchor.z - point.x * sin + point.z * cos),
  };
}

/**
 * Turns a point of the city into a point of a piece: the inverse of `toWorld`.
 */
export function toLocal(anchor: Anchor, point: Point): Point {
  const { cos, sin } = QUARTER_TURNS[anchor.angle];
  const x = point.x - anchor.x;
  const z = point.z - anchor.z;
  return { x: withoutNegativeZero(x * cos - z * sin), z: withoutNegativeZero(x * sin + z * cos) };
}

/**
 * Creates the centripetal Catmull-Rom curve through at least two points.
 */
export function curveThrough(points: [number, number][], closed: boolean): CatmullRomCurve3 {
  return new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, 0, z)),
    closed,
  );
}

/**
 * Smooths the control points of a piece's outline into the closed line used both to draw the carpet and to keep the player on it.
 */
export function smoothOutline(controlPoints: Outline): Outline {
  if (controlPoints.length < 3) return [];
  const points = curveThrough(controlPoints, true).getSpacedPoints(OUTLINE_POINTS);
  return points.slice(0, -1).map(({ x, z }) => [x, z]);
}

/**
 * Tells whether a point is inside a closed outline, optionally scaled around the origin; both use the same coordinates.
 */
export function isInside(outline: Outline, point: Point, scale = 1): boolean {
  const x = point.x / scale;
  const z = point.z / scale;
  let inside = false;
  let [previousX, previousZ] = outline.at(-1) ?? [0, 0];
  for (const [currentX, currentZ] of outline) {
    const crossesRow = currentZ > z !== previousZ > z;
    if (crossesRow && x < ((previousX - currentX) * (z - currentZ)) / (previousZ - currentZ) + currentX) inside = !inside;
    previousX = currentX;
    previousZ = currentZ;
  }
  return inside;
}
