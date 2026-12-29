import type { SlotName } from '../core/sheets';
import { ball, blob, box, gable, mat, part, placement, placeParts, slab, tube, type Part } from './kit';
import { daisy } from './shapes/flower-shop';
import { WARM_NIGHT_LIGHT, type ToyStyle } from './toy-style';

const INNER_WIDTH = 14.4;
const WALL = { front: -1.6, height: 6 };
const UPPER_WALL_FRONT = -3.4;
const AWNING_STRIPES = 10;
const PANES = 6;
const LANTERNS = [-3, 3.4];
const LANTERN_Z = -0.5;
const HANGING_POTS = [-6.1, 6.1];
const TILE = 1.8;
const TILES = { columns: 8, rows: 5 };
const RUG = { x: 0, z: 5.2, petals: 8 };
const BIG_FLOWERS: { x: number; slot: SlotName }[] = [
  { x: -4.8, slot: 'pink' },
  { x: -2.4, slot: 'white' },
  { x: 0, slot: 'yellow' },
  { x: 2.4, slot: 'white' },
  { x: 4.8, slot: 'coral' },
];

const awning = (): Part[] =>
  Array.from({ length: AWNING_STRIPES }, (_, index) => {
    const slot = index % 2 ? 'white' : 'green';
    return part(slab(1.42, 2.1, 0.5, 0.5), slot, [(index - (AWNING_STRIPES - 1) / 2) * 1.44, 3.9, 0.25]);
  });

const facade = (): Part[] => [
  part(slab(7.6, 5, 0.3, 0.5), 'wood', [-2.6, -0.4, 0.1]),
  part(slab(6.8, 4.2, 0.2, 0.3), 'window', [-2.6, -0.4, 0.24], { flat: true }),
  ...(['coral', 'white', 'purple'] as const).flatMap((slot, index) => [
    part(box(0.2, 2, 0.1, 0.04, 1), 'green', [-4.8 + index * 2.2, -1.6, 0.38], { flat: true }),
    ...placeParts(daisy(0.95, slot), placement([-4.8 + index * 2.2, -0.2 + (index % 2) * 0.5, 0.45])),
  ]),
  part(box(8, 1, 0.5, 0.16), 'coral', [-2.6, -3.2, 0.3]),
  part(slab(3.4, 6.6, 0.3, 0.6), 'green', [4.4, -1.6, 0.1]),
  part(slab(2.3, 2.8, 0.2, 0.4), 'window', [4.4, -0.2, 0.26], { flat: true }),
  part(ball(0.26), 'yellow', [3.3, -2.4, 0.4]),
  ...awning(),
];

const roof = (): Part[] => [
  part(gable(15.4, 3.2, 3), 'green', [0, -0.1, 0]),
  ...placeParts(daisy(1, 'white'), placement([0, 1.2, 1.75])),
];

const hangingPot = (): Part[] => [
  part(tube(0.03, 0.03, 0.9, 6), 'ink', [0, 0.75, 0], { flat: true }),
  part(tube(0.42, 0.28, 0.46, 16), 'coral', [0, 0.1, 0]),
  part(blob(0.46, 2), 'leaves', [0, 0.4, 0], { scale: [1.2, 0.7, 1] }),
  ...[-0.42, 0, 0.42].map((x, index) => part(blob(0.2, 1), 'leaves-light', [x, -0.1 - (index % 2) * 0.35, 0.34], { scale: [0.8, 1.7, 0.6] })),
];

const backstage = (): Part[] => [
  part(box(INNER_WIDTH, WALL.height, 0.3, 0.02, 1), 'glass', [0, WALL.height / 2, WALL.front - 0.15], { flat: true }),
  ...Array.from({ length: PANES + 1 }, (_, index) =>
    part(box(0.16, WALL.height, 0.1, 0.03, 1), 'white', [(index / PANES - 0.5) * (INNER_WIDTH - 0.2), WALL.height / 2, WALL.front + 0.03], { flat: true }),
  ),
  part(box(INNER_WIDTH, 0.16, 0.1, 0.03, 1), 'white', [0, 4.1, WALL.front + 0.03], { flat: true }),
  part(box(INNER_WIDTH, 0.8, 0.14, 0.04, 1), 'green', [0, 0.4, WALL.front + 0.06], { flat: true }),
  part(box(INNER_WIDTH, 0.06, 2.4, 0.02, 1), 'cream', [0, 0.03, WALL.front + 1.1], { flat: true }),
  part(box(INNER_WIDTH, 0.34, WALL.front - UPPER_WALL_FRONT + 0.3, 0.1), 'green', [0, WALL.height, (WALL.front + UPPER_WALL_FRONT) / 2 + 0.15]),
  ...BIG_FLOWERS.flatMap(({ x, slot }) => placeParts(daisy(1, slot, slot === 'yellow' ? 'orange' : 'yellow'), placement([x, 7.45, UPPER_WALL_FRONT + 0.3]))),
  ...[...LANTERNS, ...HANGING_POTS].map((x) => part(box(0.14, 0.14, 1.4, 0.04, 1), 'green', [x, WALL.height, LANTERN_Z - 0.6], { flat: true })),
  ...HANGING_POTS.flatMap((x) => placeParts(hangingPot(), placement([x, WALL.height - 1.2, LANTERN_Z]))),
  ...LANTERNS.flatMap((x) => [
    part(tube(0.03, 0.03, 0.8, 6), 'ink', [x, WALL.height - 0.4, LANTERN_Z], { flat: true }),
    part(tube(0.14, 0.42, 0.36, 14), 'yellow', [x, WALL.height - 0.8, LANTERN_Z]),
    part(ball(0.27), 'lamp', [x, WALL.height - 1.06, LANTERN_Z], { flat: true }),
  ]),
];

const tiles = (): Part[] =>
  Array.from({ length: TILES.columns * TILES.rows }, (_, index) => ({ column: index % TILES.columns, row: Math.floor(index / TILES.columns) }))
    .filter(({ column, row }) => (column + row) % 2 === 0)
    .map(({ column, row }) => part(mat(TILE, TILE, 0.05), 'butter', [(column - (TILES.columns - 1) / 2) * TILE, 0.065, 1.6 + row * TILE], { flat: true }));

const daisyRug = (): Part[] => [
  part(tube(2.6, 2.6, 0.03, 32), 'leaves-light', [RUG.x, 0.08, RUG.z], { flat: true }),
  ...Array.from({ length: RUG.petals }, (_, index) => {
    const angle = (index / RUG.petals) * Math.PI * 2;
    return part(tube(0.5, 0.5, 0.03, 20), 'white', [RUG.x + Math.sin(angle) * 1.35, 0.095, RUG.z + Math.cos(angle) * 1.35], {
      rotation: [0, angle, 0],
      scale: [1, 1, 1.7],
      flat: true,
    });
  }),
  part(tube(0.75, 0.75, 0.03, 24), 'yellow', [RUG.x, 0.11, RUG.z], { flat: true }),
];

/**
 * The flower shop as a toy: the little shop of the town opens on a greenhouse, with a daisy for a rug.
 */
export const flowerShopStyle: ToyStyle = {
  shell: 'green',
  front: 'white',
  floor: 'cream',
  backdrop: 'teal-light',
  radius: 1.2,
  facade,
  handle: roof,
  backstage,
  scenery: () => [...tiles(), ...daisyRug()],
  lamps: LANTERNS.map((x) => ({ x, z: 1.4 })),
  nightLight: WARM_NIGHT_LIGHT,
};
