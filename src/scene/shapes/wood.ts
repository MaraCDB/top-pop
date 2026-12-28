import { Shape, Vector2 } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, cone, extrude, part, placement, placeParts, ring, selectGroup, SIDES, slab, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder, type Triple } from '../kit';

export const LANTERN_FLAME: Triple = [0, 0.78, 0];
export const PARROT_NECK: Triple = [0.05, 1.83, 0.04];

const LAMP_COLORS: Record<string, SlotName> = { yellow: 'sign-yellow', 'light-blue': 'screen', white: 'lamp' };
const LAMP_HEIGHT = 10.25;
const LAMP_BARS = 6;

const lanternStand = (): Part[] => [
  part(tube(0.44, 0.5, 0.24, 14), 'kerb', [0, 0.12, 0]),
  part(tube(0.42, 0.38, 0.14, 14), 'coral', [0, 0.31, 0]),
  ...SIDES.flatMap((x) => SIDES.map((z) => part(tube(0.035, 0.035, 0.8, 6), 'ink', [x * 0.24, 0.76, z * 0.24]))),
];

const lanternRoof = (): Part[] => [part(cone(0.42, 0.3, 14), 'coral', [0, 0.15, 0])];

const brokenLantern = (): Part[] => [
  ...lanternStand(),
  ...placeParts(lanternRoof(), placement([0.2, 1.24, -0.2], [-0.3, 0, -0.75])),
  part(slab(0.34, 0.4, 0.05, 0.03), 'glass', [-0.06, 0.6, -0.24], { rotation: [0, 0, 0.3] }),
];

const smallFlame = (): Part[] => [
  part(ball(0.2), 'sign-yellow', LANTERN_FLAME, { scale: [1, 1.3, 1], flat: true }),
  part(cone(0.14, 0.34, 8), 'sign-yellow', [LANTERN_FLAME[0], LANTERN_FLAME[1] + 0.32, LANTERN_FLAME[2]], { flat: true }),
];

export const litLantern = (): Part[] => [
  ...lanternStand(),
  ...placeParts(lanternRoof(), placement([0, 1.16, 0])),
  part(tube(0.28, 0.28, 0.76, 14), 'lamp', [0, 0.77, 0], { flat: true }),
  part(ring(0.17, 0.04, Math.PI), 'yellow', [0, 1.42, 0]),
];

export const lantern: ShapeBuilder = ({ variant }) =>
  variant === 'lit' ? litLantern() : selectGroup({ 'without-flame': brokenLantern, flame: smallFlame }, variant);

export const towerLamp: ShapeBuilder = ({ variant = '' }) => [
  part(tube(0.5, 0.7, 0.24, 14), 'wood', [0, 0.12, 0]),
  part(tube(0.14, 0.14, LAMP_HEIGHT - 1, 10), 'wood', [0, (LAMP_HEIGHT - 1) / 2, 0]),
  part(tube(0.8, 0.55, 0.3, 16), 'coral', [0, LAMP_HEIGHT - 1, 0]),
  part(ball(0.9), LAMP_COLORS[variant] ?? 'kerb', [0, LAMP_HEIGHT, 0]),
  ...Array.from({ length: LAMP_BARS }, (_, index) => {
    const angle = (index * Math.PI * 2) / LAMP_BARS;
    return part(tube(0.05, 0.05, 2, 6), 'ink', [Math.sin(angle) * 0.98, LAMP_HEIGHT, Math.cos(angle) * 0.98], { flat: true });
  }),
  part(cone(1.15, 0.6, 16), 'coral', [0, LAMP_HEIGHT + 1.2, 0]),
];

export const lampSwitch: ShapeBuilder = () => [
  part(tube(0.45, 0.52, 0.18, 16), 'wood', [0, 0.09, 0]),
  part(box(0.34, 0.6, 0.3, 0.08), 'wood', [0, 0.46, 0]),
  part(slab(0.95, 0.84, 0.3, 0.16), 'teal', [0, 1.12, 0]),
  part(slab(0.22, 0.56, 0.08, 0.08), 'ink', [0, 1.12, 0.17], { flat: true }),
  part(tube(0.06, 0.06, 0.5, 8), 'white', [0, 1.02, 0.34], { rotation: [1.05, 0, 0] }),
  part(ball(0.15), 'yellow', [0, 0.9, 0.56]),
];

export const telescope: ShapeBuilder = () => [
  part(tube(0.46, 0.52, 0.16, 16), 'wood', [0, 0.08, 0]),
  part(tube(0.2, 0.36, 0.86, 14), 'wood', [0, 0.56, 0]),
  part(ball(0.24), 'ink', [0, 1, 0]),
  ...placeParts(
    [
      part(tube(0.29, 0.23, 0.8, 18), 'purple', [0, 0, -0.3], { rotation: [-Math.PI / 2, 0, 0] }),
      part(tube(0.33, 0.33, 0.14, 18), 'yellow', [0, 0, -0.7], TURNED_TO_FRONT),
      part(tube(0.17, 0.17, 0.44, 14), 'purple-dark', [0, 0, 0.28], TURNED_TO_FRONT),
      part(tube(0.22, 0.22, 0.12, 14), 'yellow', [0, 0, 0.5], TURNED_TO_FRONT),
    ],
    placement([0, 1.22, 0], [0.22, 0, 0]),
  ),
];

const sparkle = (size: number): Shape =>
  new Shape(
    Array.from({ length: 8 }, (_, index) => {
      const reach = index % 2 ? size * 0.32 : size;
      return new Vector2(Math.sin((index * Math.PI) / 4) * reach, Math.cos((index * Math.PI) / 4) * reach);
    }),
  );

export const trace: ShapeBuilder = () => [
  ...(
    [
      [-0.4, 0.18, 0.15],
      [-0.14, -0.02, 0.18],
      [0.14, 0.12, 0.2],
      [0.42, -0.12, 0.16],
    ] as const
  ).map(([x, z, radius]) => part(tube(radius, radius * 1.1, 0.08, 14), 'sand', [x, 0.04, z], { scale: [1.2, 1, 0.9] })),
  ...(
    [
      [0, 0.56, 0.44],
      [-0.42, 0.36, 0.2],
      [0.42, 0.88, 0.2],
    ] as const
  ).map(([x, y, size]) => part(extrude(sparkle(size), 0.06), 'screen', [x, y, 0], { flat: true })),
];

export const signpost: ShapeBuilder = () => {
  const arrow = new Shape().moveTo(-0.62, -0.24).lineTo(0.3, -0.24).lineTo(0.3, -0.42).lineTo(0.78, 0).lineTo(0.3, 0.42).lineTo(0.3, 0.24).lineTo(-0.62, 0.24);
  return [
    part(tube(0.09, 0.11, 1.7, 10), 'wood', [0, 0.85, 0]),
    part(extrude(arrow, 0.16), 'yellow', [0, 1.3, 0.1]),
    part(ball(0.13), 'coral', [0, 1.74, 0]),
  ];
};

export const lanternGlass: ShapeBuilder = () => [
  part(tube(0.47, 0.47, 0.14, 20), 'coral', [0, 0.07, 0]),
  part(tube(0.42, 0.42, 0.82, 20), 'glass', [0, 0.5, 0]),
  part(tube(0.47, 0.47, 0.14, 20), 'coral', [0, 0.95, 0]),
  part(slab(0.12, 0.5, 0.04, 0.05), 'white', [-0.16, 0.52, 0.41], { rotation: [0, -0.35, 0], flat: true }),
];

export const lanternHandle: ShapeBuilder = () => [
  part(ring(0.42, 0.08, Math.PI), 'yellow', [0, 0.18, 0]),
  part(tube(0.13, 0.13, 0.42, 12), 'coral', [0, 0.6, 0], { rotation: [0, 0, Math.PI / 2] }),
  ...SIDES.map((side) => part(ball(0.13), 'coral', [side * 0.42, 0.13, 0])),
];

export const battery: ShapeBuilder = () => [
  part(tube(0.42, 0.42, 0.8, 20), 'teal', [0, 0.4, 0]),
  part(tube(0.42, 0.42, 0.24, 20), 'yellow', [0, 0.92, 0]),
  part(tube(0.17, 0.17, 0.14, 14), 'white', [0, 1.11, 0]),
  part(box(0.32, 0.09, 0.06, 0.02, 1), 'white', [0, 0.45, 0.42], { flat: true }),
  part(box(0.09, 0.32, 0.06, 0.02, 1), 'white', [0, 0.45, 0.42], { flat: true }),
];

const parrotOnBranch = (): Part[] => [
  part(tube(0.09, 0.17, 1.3, 10), 'wood', [-0.32, 0.64, -0.06], { rotation: [0, 0, -0.18] }),
  part(tube(0.06, 0.09, 0.95, 8), 'wood', [0.22, 1.32, -0.02], { rotation: [0, 0, -1.35] }),
  ...(
    [
      [-0.24, 1.42],
      [0.72, 1.5],
    ] as const
  ).map(([x, y]) => part(blob(0.17, 1), 'leaves-light', [x, y, -0.04], { scale: [1.2, 0.7, 0.8] })),
  part(ball(0.24), 'teal-light', [0.05, 1.6, 0], { scale: [0.9, 1.25, 0.95] }),
  ...SIDES.map((side) => part(ball(0.18), 'teal', [0.05 + side * 0.19, 1.58, -0.02], { scale: [0.45, 1.2, 0.85] })),
  part(box(0.16, 0.55, 0.07, 0.03), 'teal', [0.05, 1.2, -0.17], { rotation: [0.25, 0, 0] }),
];

const parrotHead = (): Part[] => [
  part(ball(0.21), 'yellow', [PARROT_NECK[0], PARROT_NECK[1] + 0.13, PARROT_NECK[2]]),
  part(cone(0.08, 0.2, 10), 'coral', [PARROT_NECK[0], PARROT_NECK[1] + 0.08, PARROT_NECK[2] + 0.24], { rotation: [2.1, 0, 0] }),
  ...SIDES.map((side) => part(ball(0.045), 'ink', [PARROT_NECK[0] + side * 0.1, PARROT_NECK[1] + 0.18, PARROT_NECK[2] + 0.17], { flat: true })),
];

export const parrot: ShapeBuilder = ({ variant }) => selectGroup({ body: parrotOnBranch, head: parrotHead }, variant);

const letterA = (): Part[] => [
  ...SIDES.map((side) => part(box(0.06, 0.3, 0.03, 0.01, 1), 'coral', [side * 0.065, 0, 0], { rotation: [0, 0, side * 0.42], flat: true })),
  part(box(0.13, 0.05, 0.03, 0.01, 1), 'coral', [0, -0.05, 0], { flat: true }),
];

export const emptyCase: ShapeBuilder = () => [
  part(box(0.9, 0.46, 0.6, 0.06), 'wood', [0, 0.23, 0]),
  ...placeParts(
    [
      part(slab(0.96, 0.62, 0.16, 0.06), 'teal', [0, 0, 0]),
      part(slab(0.8, 0.46, 0.04, 0.04), 'ink', [0, 0, 0.08], { flat: true }),
      part(slab(0.42, 0.36, 0.04, 0.04), 'cream', [0, 0, 0.11], { flat: true }),
      ...placeParts(letterA(), placement([0, 0, 0.15])),
    ],
    placement([0, 0.8, 0], [-0.3, 0, 0]),
  ),
];
