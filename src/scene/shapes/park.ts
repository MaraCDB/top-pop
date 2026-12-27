import { Shape } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, cone, extrude, part, placeParts, placement, SIDES, slab, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder } from '../kit';

const AWNING_STRIPES = 6;
const WATER_JETS = 8;
const DROPS_PER_JET = 3;

const awning: () => Part[] = () =>
  Array.from({ length: AWNING_STRIPES }, (_, index) =>
    part(box(0.6, 0.18, 2.3, 0.08), index % 2 ? 'white' : 'red', [(index - (AWNING_STRIPES - 1) / 2) * 0.58, 3.35, 0.15], { rotation: [0.16, 0, 0] }),
  );

const iceCream = (size: number): Part[] => [
  part(cone(0.55 * size, 1.3 * size), 'sand', [0, 0.65 * size, 0], { rotation: [Math.PI, 0, 0] }),
  part(ball(0.62 * size), 'pink', [0, 1.55 * size, 0]),
  part(ball(0.14 * size), 'red', [0, 2.2 * size, 0]),
];

export const kiosk: ShapeBuilder = () => [
  part(box(3, 1.5, 1.7, 0.2), 'white', [0, 0.75, 0]),
  part(slab(2.5, 0.9, 0.12, 0.2), 'pink', [0, 0.75, 0.88]),
  part(box(3.3, 0.2, 2, 0.08), 'purple', [0, 1.55, 0]),
  ...SIDES.map((side) => part(tube(0.07, 0.07, 1.8, 10), 'white', [side * 1.3, 2.5, 0])),
  ...awning(),
  ...placeParts(iceCream(1), placement([0, 3.4, 0])),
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

export const blackboard: ShapeBuilder = () => {
  const board = [
    part(box(1.5, 1.35, 0.12, 0.06), 'wood', [0, 1.35, 0]),
    part(box(1.26, 1.1, 0.08, 0.03, 1), 'ink', [0, 1.35, 0.04], { flat: true }),
    ...chalkLines.map(({ slot, width, y }) => part(box(width, 0.07, 0.04, 0.02, 1), slot, [width / 2 - 0.5, y, 0.08], { flat: true })),
    chalkHeart(),
    part(tube(0.04, 0.04, 0.3, 8), 'white', [0.4, 0.72, 0.1], { ...TURNED_TO_FRONT, flat: true }),
  ];
  return [
    ...placeParts(board, placement([0, 0, 0.1], [-0.12, 0, 0])),
    ...SIDES.map((side) => part(box(0.1, 1.5, 0.1, 0.04), 'wood', [side * 0.62, 0.75, 0.16], { rotation: [-0.12, 0, 0] })),
    part(box(0.1, 1.9, 0.1, 0.04), 'wood', [0, 0.94, -0.3], { rotation: [0.18, 0, 0] }),
  ];
};
