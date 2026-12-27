import { SphereGeometry } from 'three';
import type { Crown, SlotName } from '../../core/sheets';
import { blob, cone, mat, part, tube, type Part, type ShapeBuilder, type Triple } from '../kit';

const AUTUMN_LEAVES: Partial<Record<SlotName, SlotName>> = { leaves: 'orange', 'leaves-dark': 'coral', 'leaves-light': 'yellow' };
const FLOWER_SLOTS: SlotName[] = ['red', 'yellow', 'white', 'red'];
const GOLDEN_ANGLE = 2.4;
const HILL = { halfWidth: 5, height: 3.8, halfDepth: 3, sunk: 0.6 };

const leafSlot = (color: SlotName = 'leaves', crown: Crown): SlotName => (crown === 'autumn' ? (AUTUMN_LEAVES[color] ?? color) : color);

function blossoms([x, y, z]: Triple, radius: number, count: number): Part[] {
  return Array.from({ length: count }, (_, index) => {
    const rise = 0.9 - (index * 1.1) / count;
    const reach = Math.sqrt(1 - rise ** 2) * radius;
    const angle = index * GOLDEN_ANGLE;
    return part(blob(0.19, 1), 'pink', [x + Math.cos(angle) * reach, y + rise * radius, z + Math.sin(angle) * reach]);
  });
}

const snowCap = ([x, y, z]: Triple, radius: number): Part =>
  part(blob(radius * 0.84, 2), 'white', [x, y + radius * 0.62, z], { scale: [1, 0.55, 1] });

function crownDecoration(crown: Crown, center: Triple, radius: number, blossomCount: number): Part[] {
  if (crown === 'blossom') return blossoms(center, radius, blossomCount);
  return crown === 'snow' ? [snowCap(center, radius)] : [];
}

export const tree: ShapeBuilder = ({ color, crown }) => {
  const slot = leafSlot(color, crown);
  return [
    part(tube(0.2, 0.28, 1.4, 10), 'wood', [0, 0.7, 0]),
    part(blob(1.05), slot, [0, 2.1, 0]),
    part(blob(0.7), slot, [0.6, 1.6, 0.25]),
    part(blob(0.66), slot, [-0.55, 1.7, 0.2]),
    ...crownDecoration(crown, [0, 2.1, 0], 1.05, 11),
  ];
};

export const pine: ShapeBuilder = ({ color = 'leaves-dark', crown }) => [
  part(tube(0.2, 0.25, 0.8, 10), 'wood', [0, 0.4, 0]),
  part(cone(1.25, 1.5), color, [0, 1.3, 0]),
  part(cone(1, 1.3), color, [0, 2.2, 0]),
  part(cone(0.7, 1.2), color, [0, 3, 0]),
  ...(crown === 'snow' ? [part(cone(0.47, 0.77), 'white', [0, 3.27, 0])] : []),
];

export const bush: ShapeBuilder = ({ color, crown }) => {
  const slot = leafSlot(color, crown);
  return [
    part(blob(0.8), slot, [-0.2, 0.35, 0], { scale: [1.2, 0.85, 1] }),
    part(blob(0.55), slot, [0.6, 0.25, 0.15]),
    ...crownDecoration(crown, [-0.2, 0.35, 0], 0.72, 7),
  ];
};

export const flower: ShapeBuilder = ({ color }) =>
  FLOWER_SLOTS.map((slot, index) => part(blob(0.2, 2), color ?? slot, [Math.cos(index * 1.6) * 0.6, 0.18, Math.sin(index * 1.6) * 0.5]));

export const hill: ShapeBuilder = ({ color = 'grass-dark' }) => {
  const groundAngle = Math.acos(HILL.sunk / HILL.height);
  const dome = new SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, groundAngle);
  return [part(dome, color, [0, -HILL.sunk, 0], { scale: [HILL.halfWidth, HILL.height, HILL.halfDepth] })];
};

export const pond: ShapeBuilder = () => [
  part(mat(6.4, 5.4, 2.6), 'sand', [0, 0.03, 0], { flat: true }),
  part(mat(5.4, 4.4, 2.1), 'water', [0, 0.07, 0], { flat: true }),
];
