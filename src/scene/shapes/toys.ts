import type { SlotName } from '../../core/sheets';
import { ball, box, part, placement, placeParts, ring, signBoard, slab, star, tube, type Part, type ShapeBuilder } from '../kit';

const SIDES = [-1, 1];
const FACING_FRONT = { rotation: [Math.PI / 2, 0, 0] as [number, number, number] };
const FACE = placement([0, 3.2, 1.425]);
const DAISY_PETALS = 9;

const toyCase = (shell: SlotName, front: SlotName, radius: number): Part[] => [
  part(slab(8, 5.95, 2, radius), shell, [0, 2.975, 0]),
  part(slab(7.85, 5.4, 0.4, radius), front, [0, 3.2, 1.21]),
];

const toySign = (label: string | undefined): Part[] =>
  signBoard(label, { width: 6, height: 1.4, position: [0, 0.95, 2], tilt: 0.5, slot: 'sign-yellow' });

export const television: ShapeBuilder = ({ label }) => [
  ...toyCase('teal', 'teal-light', 0.9),
  ...placeParts(
    [
      part(slab(5.3, 4, 0.25, 0.8), 'ink', [-0.9, 0, 0.05]),
      part(slab(4.75, 3.45, 0.25, 0.7), 'screen', [-0.9, 0, 0.125]),
      part(star(0.85, 0.15), 'yellow', [-0.9, 0, 0.3]),
      ...[1.3, 0.2].map((y) => part(tube(0.4, 0.4, 0.35), 'yellow', [2.85, y, 0.1], FACING_FRONT)),
      ...Array.from({ length: 4 }, (_, index) => part(box(1.1, 0.12, 0.1, 0.05, 1), 'teal-dark', [2.85, -0.8 - index * 0.3, 0.05])),
    ],
    FACE,
  ),
  ...SIDES.flatMap((side) => [
    part(tube(0.055, 0.055, 2.5, 10), 'white', [side * 0.75, 7, 0], { rotation: [0, 0, side * -0.6] }),
    part(ball(0.16), 'coral', [side * 1.475, 8.05, 0]),
  ]),
  ...toySign(label),
];

export const lunchBasket: ShapeBuilder = ({ label }) => [
  ...toyCase('coral-dark', 'coral', 0.6),
  ...placeParts(
    [
      part(slab(5.7, 3.7, 0.15, 0.5), 'yellow', [0, -0.2, 0.025]),
      part(ball(1), 'white', [0, -0.2, 0.1], { scale: [1, 1, 0.25] }),
      part(ball(0.55), 'orange', [0, -0.2, 0.25], { scale: [1, 1, 0.4] }),
      ...Array.from({ length: DAISY_PETALS }, (_, index) => {
        const angle = (index / DAISY_PETALS) * Math.PI * 2;
        return part(box(0.25, 0.6, 0.15, 0.07, 1), 'orange', [Math.sin(angle) * 1.375, Math.cos(angle) * 1.375 - 0.2, 0.125], {
          rotation: [0, 0, -angle],
        });
      }),
      ...SIDES.map((side) => part(box(0.6, 0.75, 0.25, 0.07), 'white', [side * 2.3, 2.35, 0.1])),
    ],
    FACE,
  ),
  part(ring(1.2, 0.17, Math.PI), 'ink', [0, 5.9, 0], { scale: [1.2, 0.9, 1] }),
  ...toySign(label),
];

function reel(x: number): Part[] {
  return [
    part(tube(0.5, 0.5, 0.15, 20), 'white', [x, 2.4, 1.18], FACING_FRONT),
    ...[0, 1, 2].map((index) =>
      part(box(0.13, 0.78, 0.08, 0.03, 1), 'ink', [x, 2.4, 1.26], { rotation: [0, 0, (index * Math.PI) / 3], flat: true }),
    ),
  ];
}

export const videotape: ShapeBuilder = ({ label }) => [
  part(slab(5.8, 4.6, 2, 0.35), 'purple', [0, 2.3, 0]),
  part(box(5.9, 0.5, 2.1, 0.15), 'purple-dark', [0, 4.35, 0]),
  part(slab(5, 1.4, 0.2, 0.3), 'ink', [0, 2.4, 1.02]),
  ...SIDES.flatMap((side) => reel(side * 1.35)),
  part(slab(5, 0.8, 0.16, 0.12), 'cream', [0, 3.6, 1.04]),
  ...(['coral', 'yellow', 'teal'] as const).map((slot, index) =>
    part(box(4.6, 0.12, 0.08, 0.03, 1), slot, [0, 3.8 - index * 0.2, 1.13], { flat: true }),
  ),
  ...signBoard(label, { width: 5, height: 1.3, position: [0, 0.95, 1.6], tilt: 0.5, slot: 'sign-yellow' }),
];
