import { Shape } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, cone, extrude, lettering, part, placeParts, placement, SIDES, slab, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder } from '../kit';
import { bunting, purpleJar } from './props';

const AWNING_STRIPES = 6;
const WATER_JETS = 8;
const DROPS_PER_JET = 3;

const SUN_RAYS = 8;

const awning = (stripe: SlotName): Part[] =>
  Array.from({ length: AWNING_STRIPES }, (_, index) =>
    part(box(0.6, 0.18, 2.3, 0.08, 1), index % 2 ? 'white' : stripe, [(index - (AWNING_STRIPES - 1) / 2) * 0.58, 3.35, 0.15], { rotation: [0.16, 0, 0] }),
  );

/**
 * Builds an ice cream cone that stands on its tip, as tall as 2.35 times its size.
 */
export const iceCream = (size: number, scoop: SlotName = 'pink'): Part[] => [
  part(cone(0.55 * size, 1.3 * size), 'sand', [0, 0.65 * size, 0], { rotation: [Math.PI, 0, 0] }),
  part(ball(0.62 * size), scoop, [0, 1.55 * size, 0]),
  part(ball(0.14 * size), 'red', [0, 2.2 * size, 0]),
];

const kioskBunting = (): Part[] => [
  ...SIDES.flatMap((side) => [
    part(tube(0.06, 0.06, 5, 10), 'white', [side * 2, 2.5, 0.3]),
    part(ball(0.16), 'yellow', [side * 2, 5.05, 0.3]),
    ...bunting([side * 2, 4.9], [side * 0.55, 4.75], 0.45, 4, 0.3),
  ]),
  ...bunting([-1.9, 3.2], [1.9, 3.2], 1.4, 9, 0.3),
];

/**
 * The kiosk of the ice creams: `with-jar` has the purple jar on its roof, `festive` has also new colours and the bunting.
 */
export const kiosk: ShapeBuilder = ({ variant }) => [
  part(box(3, 1.5, 1.7, 0.2), 'white', [0, 0.75, 0]),
  part(slab(2.5, 0.9, 0.12, 0.2), variant === 'festive' ? 'yellow' : 'pink', [0, 0.75, 0.88]),
  part(box(3.3, 0.2, 2, 0.08), 'purple', [0, 1.55, 0]),
  ...SIDES.map((side) => part(tube(0.07, 0.07, 1.8, 10), 'white', [side * 1.3, 2.5, 0])),
  ...awning(variant === 'festive' ? 'purple' : 'red'),
  ...placeParts(iceCream(1, variant === 'festive' ? 'purple' : 'pink'), placement([0, 3.4, 0])),
  ...(variant ? placeParts(purpleJar({ crown: 'green' }), placement([-1.15, 3.4, 0.2])) : []),
  ...(variant === 'festive' ? kioskBunting() : []),
  ...(['yellow', 'teal', 'coral'] as const).map((slot, index) => part(tube(0.24, 0.2, 0.3, 16), slot, [index * 0.6 - 0.6, 1.8, 0.45])),
];

export const freezer: ShapeBuilder = () => [
  part(box(2, 1.2, 1.3, 0.2), 'teal-light', [0, 0.68, 0]),
  part(box(2.1, 0.16, 1.4, 0.07), 'white', [0, 1.32, 0]),
  ...SIDES.map((side) => part(box(0.88, 0.1, 1.1, 0.04, 1), 'glass', [side * 0.48, 1.42, 0])),
  ...SIDES.map((side) => part(box(0.4, 0.08, 0.1, 0.03, 1), 'ink', [side * 0.48, 1.5, 0.4], { flat: true })),
  ...placeParts(iceCream(0.32), placement([0, 0.3, 0.72])),
  ...SIDES.flatMap((x) => SIDES.map((z) => part(tube(0.1, 0.1, 0.14, 10), 'ink', [x * 0.8, 0.06, z * 0.45], { flat: true }))),
];

export const fountain: ShapeBuilder = () => [
  part(tube(1.75, 1.9, 0.4), 'kerb', [0, 0.2, 0]),
  part(tube(1.5, 1.5, 0.06), 'water', [0, 0.42, 0], { flat: true }),
  part(tube(0.28, 0.4, 1.3, 16), 'white', [0, 0.85, 0]),
  part(tube(0.72, 0.4, 0.22, 20), 'kerb', [0, 1.5, 0]),
  part(ball(0.24), 'water', [0, 1.78, 0]),
  ...Array.from({ length: WATER_JETS * DROPS_PER_JET }, (_, index) => {
    const angle = (Math.floor(index / DROPS_PER_JET) / WATER_JETS) * Math.PI * 2;
    const fall = (index % DROPS_PER_JET) / (DROPS_PER_JET - 1);
    const reach = 0.6 + fall * 0.55;
    return part(blob(0.1, 1), 'water', [Math.cos(angle) * reach, 1.72 - fall * fall * 1.1, Math.sin(angle) * reach], { flat: true });
  }),
];

function chalkHeart(): Part {
  const heart = new Shape().moveTo(0, -0.26).bezierCurveTo(-0.5, 0.06, -0.24, 0.4, 0, 0.16).bezierCurveTo(0.24, 0.4, 0.5, 0.06, 0, -0.26);
  return part(extrude(heart, 0.04), 'pink', [0.32, 1.2, 0.07], { flat: true });
}

const chalkLines: { slot: SlotName; width: number; y: number }[] = [
  { slot: 'white', width: 0.9, y: 1.72 },
  { slot: 'butter', width: 0.62, y: 1.5 },
  { slot: 'white', width: 0.42, y: 1.24 },
  { slot: 'teal-light', width: 0.42, y: 1.02 },
];

const chalkMenu = (): Part[] => [
  ...chalkLines.map(({ slot, width, y }) => part(box(width, 0.07, 0.04, 0.02, 1), slot, [width / 2 - 0.5, y, 0.08], { flat: true })),
  chalkHeart(),
];

const chalkPyjamas = (): Part[] => [
  part(box(0.5, 0.66, 0.04, 0.02, 1), 'white', [0, 1.3, 0.08], { flat: true }),
  ...SIDES.map((side) => part(box(0.2, 0.5, 0.04, 0.02, 1), 'white', [side * 0.34, 1.42, 0.08], { rotation: [0, 0, side * 0.6], flat: true })),
  ...[1.1, 1.28, 1.46].map((y) => part(box(0.5, 0.07, 0.04, 0.02, 1), 'coral', [0, y, 0.1], { flat: true })),
];

const chalkSofa = (): Part[] => [
  part(box(0.8, 0.42, 0.04, 0.02, 1), 'teal-light', [0, 1.48, 0.08], { flat: true }),
  part(box(0.8, 0.2, 0.04, 0.02, 1), 'white', [0, 1.22, 0.1], { flat: true }),
  ...SIDES.flatMap((side) => [
    part(box(0.17, 0.44, 0.04, 0.02, 1), 'teal-light', [side * 0.46, 1.26, 0.1], { flat: true }),
    part(box(0.08, 0.12, 0.04, 0.02, 1), 'butter', [side * 0.4, 1, 0.08], { flat: true }),
  ]),
];

const chalkSun = (): Part[] => [
  part(tube(0.24, 0.24, 0.04, 24), 'yellow', [0, 1.32, 0.08], { ...TURNED_TO_FRONT, flat: true }),
  ...Array.from({ length: SUN_RAYS }, (_, index) => {
    const angle = (index / SUN_RAYS) * Math.PI * 2;
    return part(box(0.07, 0.15, 0.04, 0.02, 1), 'butter', [Math.sin(angle) * 0.38, 1.32 + Math.cos(angle) * 0.38, 0.08], { rotation: [0, 0, -angle], flat: true });
  }),
];

const CHALK_DRAWINGS: Record<string, () => Part[]> = { pyjamas: chalkPyjamas, sofa: chalkSofa, saturday: chalkSun };

const namePlate = (label: string): Part[] => [
  part(box(1.9, 0.56, 0.16, 0.1), 'cream', [0, 2.22, 0.02]),
  ...placeParts([lettering({ text: label, width: 1.76, height: 0.5 }, 1.76, 0.5, 0.12)], placement([0, 2.22, 0])),
];

/**
 * The blackboard of the flavours: each variant has its own chalk drawing and the label is the name written above it.
 */
export const blackboard: ShapeBuilder = ({ label, variant = '' }) => {
  const board = [
    part(box(1.5, 1.35, 0.12, 0.06), 'wood', [0, 1.35, 0]),
    part(box(1.26, 1.1, 0.08, 0.03, 1), 'ink', [0, 1.35, 0.04], { flat: true }),
    ...(CHALK_DRAWINGS[variant] ?? chalkMenu)(),
    ...(label ? namePlate(label) : []),
    part(tube(0.04, 0.04, 0.3, 8), 'white', [0.4, 0.72, 0.1], { ...TURNED_TO_FRONT, flat: true }),
  ];
  return [
    ...placeParts(board, placement([0, 0, 0.1], [-0.12, 0, 0])),
    ...SIDES.map((side) => part(box(0.1, 1.5, 0.1, 0.04), 'wood', [side * 0.62, 0.75, 0.16], { rotation: [-0.12, 0, 0] })),
    part(box(0.1, 1.9, 0.1, 0.04), 'wood', [0, 0.94, -0.3], { rotation: [0.18, 0, 0] }),
  ];
};
