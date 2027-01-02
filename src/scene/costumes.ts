import { CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import type { Animal } from '../core/names';
import { cone, paint, SIDES, type ColoredPart, type Triple } from './kit';

const CAT_ORANGE = '#f28c28';
const INNER_EAR_PINK = '#ffb4a8';
const EAR_TILT = 0.5;
const EAR_REACH = 1.2;
const INNER_EAR_REACH = 1.265;

const catEars = (): ColoredPart[] =>
  SIDES.flatMap((side) => {
    const lean = { x: side * Math.sin(EAR_TILT), y: Math.cos(EAR_TILT) };
    const turned: { rotation: Triple } = { rotation: [0, 0, -side * EAR_TILT] };
    return [
      paint(CAT_ORANGE, cone(0.34, 0.8, 12), [lean.x * EAR_REACH, lean.y * EAR_REACH, 0], { ...turned, scale: [1, 1, 0.6] }),
      paint(INNER_EAR_PINK, cone(0.2, 0.47, 12), [lean.x * INNER_EAR_REACH, lean.y * INNER_EAR_REACH, 0.035], { ...turned, scale: [1, 1, 0.6], flat: true }),
    ];
  });

const TAIL_TIP = new Vector3(0.72, 1.55, -1.06);
const TAIL_PATH = new CatmullRomCurve3([
  new Vector3(0, 0.8, -0.42),
  new Vector3(0.12, 0.72, -0.82),
  new Vector3(0.38, 0.86, -1.08),
  new Vector3(0.64, 1.17, -1.14),
  TAIL_TIP,
]);

const catTail = (): ColoredPart[] => [
  paint(CAT_ORANGE, new TubeGeometry(TAIL_PATH, 12, 0.12, 8)),
  paint(CAT_ORANGE, new SphereGeometry(0.15, 10, 8), TAIL_TIP.toArray()),
];

export const SUIT_COLORS: Record<Animal, { torso: string; arms: string; legs: string }> = {
  cat: { torso: CAT_ORANGE, arms: CAT_ORANGE, legs: CAT_ORANGE },
};

export const COVERS_HAIR: Record<Animal, boolean> = { cat: false };

export const headPieceParts: Record<Animal, ColoredPart[]> = { cat: catEars() };

export const backPieceParts: Record<Animal, ColoredPart[]> = { cat: catTail() };
