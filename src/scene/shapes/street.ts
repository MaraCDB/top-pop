import { ball, box, part, selectGroup, star, tube, type ShapeBuilder } from '../kit';

const SIDES = [-1, 1];
const FENCE_POSTS = 5;
const FENCE_STEP = 0.7;

export const car: ShapeBuilder = ({ color = 'red' }) => [
  part(box(1.5, 0.7, 2.9, 0.3), color, [0, 0.65, 0]),
  part(box(1.3, 0.7, 1.5, 0.3), 'glass', [0, 1.2, -0.15]),
  part(box(1.32, 0.18, 1.35, 0.08), color, [0, 1.55, -0.15]),
  ...SIDES.flatMap((side) => [
    ...[-0.9, 0.9].map((z) => part(tube(0.36, 0.36, 0.3, 14), 'ink', [side * 0.72, 0.36, z], { rotation: [0, 0, Math.PI / 2] })),
    part(ball(0.16), 'lamp', [side * 0.45, 0.72, 1.42]),
  ]),
];

export const fence: ShapeBuilder = ({ color = 'wood' }) => [
  ...Array.from({ length: FENCE_POSTS }, (_, index) =>
    part(box(0.3, 1.1, 0.18, 0.08), color, [(index - (FENCE_POSTS - 1) / 2) * FENCE_STEP, 0.55, 0]),
  ),
  part(box(FENCE_POSTS * FENCE_STEP, 0.18, 0.12, 0.05), color, [0, 0.7, -0.12]),
];

export const streetLamp: ShapeBuilder = ({ color = 'ink' }) => [
  part(tube(0.24, 0.3, 0.3, 14), color, [0, 0.15, 0]),
  part(tube(0.08, 0.11, 2.9, 10), color, [0, 1.6, 0]),
  part(tube(0.26, 0.14, 0.18, 14), color, [0, 3.05, 0]),
  part(ball(0.4), 'lamp', [0, 3.42, 0]),
  part(tube(0.12, 0.38, 0.22, 14), color, [0, 3.84, 0]),
];

export const bench: ShapeBuilder = ({ color = 'wood' }) => [
  ...[-0.22, 0.12].map((z) => part(box(2.2, 0.12, 0.3, 0.05), color, [0, 0.56, z])),
  ...[0.86, 1.18].map((y) => part(box(2.2, 0.24, 0.1, 0.04), color, [0, y, -0.42], { rotation: [-0.12, 0, 0] })),
  ...SIDES.flatMap((side) => [
    part(box(0.14, 0.52, 0.66, 0.05), 'ink', [side * 0.85, 0.26, -0.05]),
    part(box(0.14, 0.9, 0.1, 0.04), 'ink', [side * 0.85, 0.86, -0.5], { rotation: [-0.12, 0, 0] }),
  ]),
];

export const roundaboutStar: ShapeBuilder = ({ color = 'yellow', variant }) =>
  selectGroup(
    {
      base: () => [
        part(tube(2.3, 2.5, 0.5), 'kerb', [0, 0.25, 0]),
        part(tube(2, 2, 0.2), 'grass-dark', [0, 0.5, 0]),
        part(tube(0.22, 0.3, 2.4, 14), 'white', [0, 1.6, 0]),
      ],
      star: () => [part(star(1.5, 0.6), color, [0, 3.9, 0])],
    },
    variant,
  );
