import {
  ConeGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Crown, SlotName } from '../core/sheets';

export type Triple = [number, number, number];

export interface Sign {
  text: string;
  width: number;
  height: number;
}

export interface Part {
  geometry: BufferGeometry;
  slot: SlotName;
  outline: boolean;
  sign?: Sign;
}

export type ColoredPart = Part & { color: string };

export type ShapeBuilder = (options: { color?: SlotName; label?: string; variant?: string; crown: Crown }) => Part[];

interface RoundedSize {
  width: number;
  height: number;
  radius: number;
}

interface PartOptions {
  rotation?: Triple;
  scale?: Triple;
  flat?: boolean;
}

export const SIDES = [-1, 1];
export const TURNED_TO_FRONT: { rotation: Triple } = { rotation: [Math.PI / 2, 0, 0] };

const SIGN_THICKNESS = 0.3;
const LETTERING_GAP = 0.02;

/**
 * Builds the matrix that scales, then turns, then moves.
 */
export function placement(position: Triple, rotation: Triple = [0, 0, 0], scale: Triple = [1, 1, 1]): Matrix4 {
  return new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(...scale));
}

/**
 * Places a geometry inside a shape and gives it a colour; `flat` parts have no outline.
 */
export function part(geometry: BufferGeometry, slot: SlotName, position: Triple = [0, 0, 0], options: PartOptions = {}): Part {
  return { geometry: geometry.applyMatrix4(placement(position, options.rotation, options.scale)), slot, outline: !options.flat };
}

/**
 * Places a geometry like `part`, but gives it its own colour instead of a palette slot, for the people and what they wear.
 */
export function paint(color: string, geometry: BufferGeometry, position?: Triple, options?: PartOptions): ColoredPart {
  return { ...part(geometry, 'white', position, options), color };
}

/**
 * Moves the parts together, changing their geometries, and returns them.
 */
export function placeParts(parts: Part[], matrix: Matrix4): Part[] {
  for (const { geometry } of parts) geometry.applyMatrix4(matrix);
  return parts;
}

/**
 * Returns the group of parts named by the variant, or every group when the variant names none: the scene uses it to move one group on its own.
 */
export function selectGroup(groups: Record<string, () => Part[]>, variant = ''): Part[] {
  return Object.hasOwn(groups, variant) ? groups[variant]() : Object.values(groups).flatMap((build) => build());
}

export const box = (width: number, height: number, depth: number, radius = 0.15, segments = 2): BufferGeometry =>
  new RoundedBoxGeometry(width, height, depth, segments, Math.min(radius, width / 2.01, height / 2.01, depth / 2.01));

export const ball = (radius: number): BufferGeometry => new SphereGeometry(radius, 16, 12);

export const blob = (radius: number, detail = 3): BufferGeometry => new IcosahedronGeometry(radius, detail);

export const tube = (top: number, bottom: number, height: number, sides = 28): BufferGeometry =>
  new CylinderGeometry(top, bottom, height, sides);

export const cone = (radius: number, height: number, sides = 14): BufferGeometry => new ConeGeometry(radius, height, sides);

export const ring = (radius: number, thickness: number, arc = Math.PI * 2): BufferGeometry => new TorusGeometry(radius, thickness, 8, 24, arc);

function roundedShape(width: number, height: number, radius: number): Shape {
  const right = width / 2 - radius;
  const top = height / 2 - radius;
  return new Shape()
    .absarc(right, -top, radius, -Math.PI / 2, 0)
    .absarc(right, top, radius, 0, Math.PI / 2)
    .absarc(-right, top, radius, Math.PI / 2, Math.PI)
    .absarc(-right, -top, radius, Math.PI, Math.PI * 1.5);
}

/**
 * Gives a thickness to a shape along z, centred on the origin, with rounded edges.
 */
export function extrude(shape: Shape, depth: number, bevel = Math.min(0.16, depth * 0.3)): BufferGeometry {
  const innerDepth = depth - bevel * 2;
  return new ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  }).translate(0, 0, -innerDepth / 2);
}

/**
 * Builds a standing panel with rounded corners, centred on the origin and facing +z.
 */
export const slab = (width: number, height: number, depth: number, radius: number): BufferGeometry =>
  extrude(roundedShape(width, height, radius), depth);

/**
 * Builds a standing panel with rounded corners and an opening in the middle, centred on the origin and facing +z.
 */
export function frame(outer: RoundedSize, opening: RoundedSize, depth: number): BufferGeometry {
  const shape = roundedShape(outer.width, outer.height, outer.radius);
  shape.holes.push(roundedShape(opening.width, opening.height, opening.radius));
  return extrude(shape, depth);
}

/**
 * Builds a sheet with rounded corners that lies on the ground, facing up.
 */
export const mat = (width: number, depth: number, radius: number): BufferGeometry =>
  new ShapeGeometry(roundedShape(width, depth, radius), 8).rotateX(-Math.PI / 2);

/**
 * Builds a five-pointed star that stands facing +z.
 */
export function star(radius: number, depth: number): BufferGeometry {
  const corners = Array.from({ length: 10 }, (_, index) => {
    const reach = index % 2 ? radius * 0.52 : radius;
    const angle = (index / 5) * Math.PI + Math.PI / 2;
    return new Vector2(Math.cos(angle) * reach, Math.sin(angle) * reach);
  });
  return extrude(new Shape(corners), depth);
}

/**
 * Builds a triangular roof that rests on y = 0, with its ridge along z.
 */
export function gable(width: number, depth: number, height: number): BufferGeometry {
  return extrude(new Shape([new Vector2(-width / 2, 0), new Vector2(width / 2, 0), new Vector2(0, height)]), depth, 0.12);
}

/**
 * Builds the surface that carries a written text; the scene draws it with its own texture, stretched from the proportions in `sign`.
 */
export function lettering(sign: Sign, width: number, height: number, distance: number): Part {
  return { ...part(new PlaneGeometry(width, height), 'ink', [0, 0, distance], { flat: true }), sign };
}

/**
 * Builds a sign board with its text, leaning back by `tilt`; without a text there is no board.
 */
export function signBoard(
  text: string | undefined,
  { width, height, position, tilt, slot }: { width: number; height: number; position: Triple; tilt: number; slot: SlotName },
): Part[] {
  if (!text) return [];
  const face = lettering({ text, width, height }, width - 0.35, height - 0.3, SIGN_THICKNESS / 2 + LETTERING_GAP);
  return placeParts([part(box(width, height, SIGN_THICKNESS, 0.14), slot), face], placement(position, [-tilt, 0, 0]));
}
