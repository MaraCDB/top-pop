import type { SlotName } from '../core/sheets';
import { ball, box, mat, part, placement, placeParts, SIDES, slab, star, tube, TURNED_TO_FRONT, type Part } from './kit';
import type { ToyStyle } from './toy-style';

const INNER_WIDTH = 18.4;
const WALL = { front: -1.6, height: 6.9 };
const UPPER_WALL_FRONT = -3.4;
const STRIPES = 12;
const LANTERNS = [-4.2, 0.4, 8.2];
const LANTERN_Z = -0.5;
const TILE = 1.8;
const TILES = { columns: 10, rows: 7 };
const BIG_REELS = { x: 4.6, y: 9.6, radius: 2.1 };
const LABEL_STRIPES: SlotName[] = ['coral', 'yellow', 'teal'];

const reel = (radius: number): Part[] => [
  part(tube(radius, radius, 0.3), 'white', [0, 0, 0], TURNED_TO_FRONT),
  ...[0, 1, 2].map((index) => part(box(radius * 0.22, radius * 1.5, 0.1, 0.04, 1), 'ink', [0, 0, 0.17], { rotation: [0, 0, (index * Math.PI) / 3], flat: true })),
  part(tube(radius * 0.28, radius * 0.28, 0.5, 20), 'yellow', [0, 0, 0.1], TURNED_TO_FRONT),
];

const facade = (): Part[] => [
  part(slab(13.4, 2.6, 0.3, 0.3), 'cream', [0, 3, 0.1]),
  ...LABEL_STRIPES.map((slot, index) => part(box(12.4, 0.36, 0.2, 0.08, 1), slot, [0, 3.7 - index * 0.68, 0.24], { flat: true })),
  part(slab(12.4, 4.4, 0.3, 0.9), 'ink', [0, -1.6, 0.1]),
  ...SIDES.flatMap((side) => placeParts(reel(1.6), placement([side * 3.4, -1.6, 0.4]))),
  part(slab(2.6, 2.4, 0.2, 0.2), 'window', [0, -1.6, 0.25], { flat: true }),
];

const flap = (): Part[] => [part(box(15, 0.7, 3, 0.25), 'purple', [0, 0.2, 0]), ...SIDES.map((side) => part(ball(0.4), 'yellow', [side * 8.2, 0.1, 0]))];

const backstage = (): Part[] => [
  part(box(INNER_WIDTH, WALL.height, 0.3, 0.02, 1), 'cream', [0, WALL.height / 2, WALL.front - 0.15], { flat: true }),
  ...Array.from({ length: STRIPES }, (_, index) =>
    part(box(0.72, WALL.height - 0.4, 0.04, 0.01, 1), 'butter', [(index - (STRIPES - 1) / 2) * 1.54, WALL.height / 2, WALL.front], { flat: true }),
  ),
  part(box(INNER_WIDTH, 0.42, 0.12, 0.04, 1), 'white', [0, 0.24, WALL.front + 0.05], { flat: true }),
  part(box(INNER_WIDTH, 0.06, 2.4, 0.02, 1), 'cream', [0, 0.03, WALL.front + 1.1], { flat: true }),
  part(box(INNER_WIDTH, 0.34, WALL.front - UPPER_WALL_FRONT + 0.3, 0.1), 'purple', [0, WALL.height, (WALL.front + UPPER_WALL_FRONT) / 2 + 0.15]),
  ...LABEL_STRIPES.map((slot, index) =>
    part(box(INNER_WIDTH - 0.6, 0.3, 0.05, 0.02, 1), slot, [0, BIG_REELS.y + 0.7 - index * 0.7, UPPER_WALL_FRONT], { flat: true }),
  ),
  ...SIDES.flatMap((side) => placeParts(reel(BIG_REELS.radius), placement([side * BIG_REELS.x, BIG_REELS.y, UPPER_WALL_FRONT + 0.3]))),
  part(star(1.1, 0.3), 'yellow', [0, BIG_REELS.y, UPPER_WALL_FRONT + 0.3]),
  ...LANTERNS.flatMap((x) => [
    part(tube(0.03, 0.03, 1, 6), 'ink', [x, WALL.height - 0.5, LANTERN_Z], { flat: true }),
    part(box(0.14, 0.14, 1.4, 0.04, 1), 'purple', [x, WALL.height, LANTERN_Z - 0.6], { flat: true }),
    part(tube(0.14, 0.42, 0.36, 14), 'coral', [x, WALL.height - 1, LANTERN_Z]),
    part(ball(0.27), 'lamp', [x, WALL.height - 1.26, LANTERN_Z], { flat: true }),
  ]),
];

const tiles = (): Part[] =>
  Array.from({ length: TILES.columns * TILES.rows }, (_, index) => ({ column: index % TILES.columns, row: Math.floor(index / TILES.columns) }))
    .filter(({ column, row }) => (column + row) % 2 === 0)
    .map(({ column, row }) => part(mat(TILE, TILE, 0.05), 'butter', [(column - (TILES.columns - 1) / 2) * TILE, 0.065, 1.6 + row * TILE], { flat: true }));

const rug = (): Part[] =>
  (['purple', 'coral', 'yellow', 'teal-light'] as const).map((slot, index) =>
    part(slab(6.4 - index * 0.9, 4 - index * 0.9, 0.03, 0.5).rotateX(-Math.PI / 2), slot, [-0.9, 0.08 + index * 0.012, 5], { flat: true }),
  );

/**
 * The video shop as a toy: a giant videotape that opens on a room with its two reels on the wall.
 */
export const videoShopStyle: ToyStyle = {
  shell: 'purple-dark',
  front: 'purple',
  floor: 'cream',
  backdrop: 'pink',
  radius: 1.2,
  facade,
  handle: flap,
  backstage,
  scenery: () => [...tiles(), ...rug()],
  lamps: LANTERNS.map((x) => ({ x, z: 1.4 })),
  nightLight: { hemisphere: 1.15, sun: 0.95, sunColor: '#ffc98a' },
};
