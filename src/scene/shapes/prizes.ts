import { ball, box, mat, part, placeParts, placement, slab, star, tube, type ShapeBuilder } from '../kit';
import { iceCream, kiosk } from './park';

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
