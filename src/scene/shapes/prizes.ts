import { ball, box, mat, part, placeParts, placement, SIDES, slab, star, tube, type ShapeBuilder } from '../kit';
import { tower } from './buildings';
import { iceCream, kiosk } from './park';
import { cityFromAbove } from './video-shop';
import { litLantern } from './wood';

export const iceCreamLamp: ShapeBuilder = () => [
  part(tube(0.5, 0.58, 0.16, 24), 'purple', [0, 0.08, 0]),
  part(tube(0.36, 0.14, 0.95, 20), 'sand', [0, 0.62, 0]),
  part(tube(0.42, 0.38, 0.14, 20), 'butter', [0, 1.1, 0]),
  part(ball(0.52), 'lamp', [0, 1.5, 0]),
  part(ball(0.13), 'coral', [0, 2.05, 0]),
];

export const flavourPoster: ShapeBuilder = () => [
  part(slab(1.5, 1.9, 0.1, 0.08), 'wood', [0, 0.95, 0]),
  part(slab(1.3, 1.7, 0.06, 0.05), 'butter', [0, 0.95, 0.05], { flat: true }),
  ...placeParts(iceCream(0.52, 'purple'), placement([0, 0.32, 0.1], [0, 0, 0], [1, 1, 0.15])),
  ...[-0.42, 0.42].map((x) => part(star(0.15, 0.04), 'coral', [x, 1.5, 0.1], { flat: true })),
];

export const miniKiosk: ShapeBuilder = ({ crown }) => [
  part(box(2, 0.14, 1.3, 0.06), 'wood', [0, 0.07, 0]),
  part(mat(1.8, 1.1, 0.1), 'grass', [0, 0.15, 0], { flat: true }),
  ...placeParts(kiosk({ variant: 'festive', crown }), placement([0, 0.14, 0], [0, 0, 0], [0.4, 0.4, 0.4])),
];

export const tapeStack: ShapeBuilder = () =>
  (['purple', 'yellow', 'teal', 'coral'] as const).flatMap((slot, index) =>
    placeParts(
      [
        part(box(1.15, 0.32, 0.72, 0.06), slot, [0, 0.16, 0]),
        part(box(0.84, 0.18, 0.05, 0.02, 1), 'cream', [0, 0.17, 0.35], { flat: true }),
        ...(index === 3
          ? [
              part(slab(0.86, 0.46, 0.04, 0.04).rotateX(-Math.PI / 2), 'ink', [0, 0.33, 0], { flat: true }),
              ...SIDES.map((side) => part(tube(0.15, 0.15, 0.05, 14), 'white', [side * 0.22, 0.36, 0], { flat: true })),
            ]
          : []),
      ],
      placement([0, index * 0.32, 0], [0, [0.1, -0.16, 0.08, -0.06][index], 0]),
    ),
  );

export const cityPoster: ShapeBuilder = () => [
  part(slab(2, 1.42, 0.1, 0.08), 'wood', [0, 0.71, 0]),
  ...placeParts(cityFromAbove(), placement([0, 0.71, 0.06], [0, 0, 0], [0.46, 0.46, 0.46])),
];

export const leafRug: ShapeBuilder = () => [
  part(ball(1), 'green', [0, 0.03, 0], { scale: [1.2, 0.05, 0.72] }),
  part(ball(1), 'teal-light', [0, 0.05, 0], { scale: [1.02, 0.05, 0.56], flat: true }),
  part(box(2.1, 0.05, 0.08, 0.02, 1), 'butter', [0, 0.1, 0], { flat: true }),
  ...[-0.5, 0, 0.5].flatMap((x) =>
    SIDES.map((side) => part(box(0.42, 0.05, 0.06, 0.02, 1), 'butter', [x + 0.14, 0.1, side * 0.16], { rotation: [0, side * -0.85, 0], flat: true })),
  ),
];

export const smallLantern: ShapeBuilder = () => [
  part(tube(0.5, 0.54, 0.14, 20), 'wood', [0, 0.07, 0]),
  ...placeParts(litLantern(), placement([0, 0.14, 0], [0, 0, 0], [0.8, 0.8, 0.8])),
];

export const towerModel: ShapeBuilder = ({ crown }) => [
  part(tube(0.66, 0.72, 0.14, 24), 'wood', [0, 0.07, 0]),
  ...placeParts(tower({ crown }), placement([0, 0.14, 0], [0, 0, 0], [0.2, 0.2, 0.2])),
];

export const directorsChair: ShapeBuilder = () => [
  ...[-0.42, 0.42].flatMap((z) =>
    SIDES.map((side) => part(box(1.5, 0.1, 0.09, 0.03, 1), 'wood', [0, 0.5, z], { rotation: [0, 0, side * 0.68] })),
  ),
  ...SIDES.flatMap((side) => [
    part(box(0.1, 0.1, 1.06, 0.03, 1), 'wood', [side * 0.62, 0.06, 0]),
    part(box(0.1, 0.1, 1, 0.03, 1), 'wood', [side * 0.6, 0.96, 0]),
    part(box(0.1, 0.42, 0.1, 0.03, 1), 'wood', [side * 0.66, 1.16, 0.4]),
    part(box(0.1, 0.98, 0.1, 0.03, 1), 'wood', [side * 0.66, 1.44, -0.42]),
    part(box(0.18, 0.09, 1.04, 0.04, 1), 'butter', [side * 0.66, 1.4, 0]),
  ]),
  part(box(1.24, 0.07, 0.92, 0.03, 1), 'coral', [0, 0.99, 0]),
  part(box(1.4, 0.44, 0.08, 0.04, 1), 'coral', [0, 1.7, -0.42]),
];
