import type { Crown } from '../core/sheets';
import { ball, blob, box, mat, part, placement, placeParts, SIDES, slab, star, tube, TURNED_TO_FRONT, type Part } from './kit';
import { BALCONY_HEIGHT, type ToyStyle } from './toy-style';

const INNER_WIDTH = 14.4;
const LOWER_WALL_FRONT = -1.6;
const UPPER_WALL_FRONT = -3.4;
const BALCONY = { back: -3.45, front: -0.1, thickness: 0.36, height: BALCONY_HEIGHT };
export const RAILING = { from: -7, to: 5.2, z: -0.28, height: 1.25, posts: 14 };
const LANTERN_Z = -0.5;
const STRIPES = 9;
const BOARDS = 7;
const WINDOW = { x: -2.3, y: 2.55 };
const LANTERNS = [-3.3, 1.6, 4.6];
const NIGHT_STARS = [
  [-0.55, 0.45],
  [-0.2, -0.05],
  [-0.62, -0.35],
  [0.12, 0.55],
];

const facade = (): Part[] => [
  part(slab(10, 7.8, 0.3, 1.5), 'ink', [-1.7, 0, 0.05]),
  part(slab(9, 6.8, 0.3, 1.3), 'screen', [-1.7, 0, 0.2]),
  part(star(1.7, 0.25), 'yellow', [-1.7, 0, 0.5]),
  ...[2.5, 0.4].map((y) => part(tube(0.78, 0.78, 0.6), 'yellow', [5.4, y, 0.2], TURNED_TO_FRONT)),
  ...Array.from({ length: 4 }, (_, index) => part(box(2.1, 0.22, 0.2, 0.1, 1), 'teal-dark', [5.4, -1.5 - index * 0.6, 0.1])),
];

const antennas = (): Part[] => [
  part(ball(0.7), 'teal-dark', [0, 0, 0]),
  ...SIDES.flatMap((side) => [
    part(tube(0.1, 0.1, 3.6, 10), 'white', [side * 1.3, 1.2, 0], { rotation: [0, 0, side * -0.85] }),
    part(ball(0.32), 'coral', [side * 2.7, 2.4, 0]),
  ]),
];

const wallpaper = (bottom: number, height: number, z: number, slot: 'cream' | 'butter'): Part[] =>
  Array.from({ length: STRIPES }, (_, index) =>
    part(box(0.7, height, 0.04, 0.01, 1), slot, [(index - (STRIPES - 1) / 2) * 1.6, bottom + height / 2, z], { flat: true }),
  );

const railing = (): Part[] => {
  const width = RAILING.to - RAILING.from;
  const middle = (RAILING.to + RAILING.from) / 2;
  const gap = width / (RAILING.posts - 1);
  return [
    ...Array.from({ length: RAILING.posts }, (_, index) =>
      part(tube(0.07, 0.07, RAILING.height, 8), 'white', [RAILING.from + index * gap, RAILING.height / 2, RAILING.z]),
    ),
    part(box(width + 0.2, 0.2, 0.3, 0.09), 'coral', [middle, RAILING.height, RAILING.z]),
    ...Array.from({ length: RAILING.posts - 1 }, (_, index) =>
      part(ball(0.12), 'lamp', [RAILING.from + (index + 0.5) * gap, RAILING.height - 0.24, RAILING.z + 0.12], { flat: true }),
    ),
    part(tube(0.14, 0.14, RAILING.height + 0.3, 10), 'white', [RAILING.to, (RAILING.height + 0.3) / 2, RAILING.z]),
    part(ball(0.24), 'yellow', [RAILING.to, RAILING.height + 0.4, RAILING.z]),
  ];
};

const backstage = (): Part[] => [
  ...wallpaper(BALCONY.height, 5, UPPER_WALL_FRONT, 'cream'),
  part(box(INNER_WIDTH, 0.4, 0.14, 0.04, 1), 'white', [0, BALCONY.height + 0.2, UPPER_WALL_FRONT + 0.04], { flat: true }),
  part(box(INNER_WIDTH, BALCONY.height, 0.3, 0.02, 1), 'cream', [0, BALCONY.height / 2, LOWER_WALL_FRONT - 0.15], { flat: true }),
  ...wallpaper(0.1, BALCONY.height - 0.4, LOWER_WALL_FRONT, 'butter'),
  part(box(INNER_WIDTH, 0.42, 0.12, 0.04, 1), 'white', [0, 0.24, LOWER_WALL_FRONT + 0.05], { flat: true }),
  part(box(INNER_WIDTH, 0.06, 2.4, 0.02, 1), 'sand', [0, 0.03, LOWER_WALL_FRONT + 1.1], { flat: true }),
  part(box(INNER_WIDTH, BALCONY.thickness, BALCONY.front - BALCONY.back, 0.08), 'wood', [
    0,
    BALCONY.height - BALCONY.thickness / 2,
    (BALCONY.front + BALCONY.back) / 2,
  ]),
  part(box(INNER_WIDTH - 0.2, 0.03, BALCONY.front - BALCONY.back - 0.2, 0.01, 1), 'sand', [0, BALCONY.height + 0.01, (BALCONY.front + BALCONY.back) / 2], {
    flat: true,
  }),
  ...placeParts(railing(), placement([0, BALCONY.height, 0])),
  ...LANTERNS.flatMap((x) => [
    part(tube(0.03, 0.03, 0.4, 6), 'ink', [x, 4.45, LANTERN_Z], { flat: true }),
    part(tube(0.12, 0.34, 0.3, 14), 'coral', [x, 4.2, LANTERN_Z]),
    part(ball(0.22), 'lamp', [x, 3.98, LANTERN_Z], { flat: true }),
  ]),
];

const boards = (): Part[] =>
  Array.from({ length: BOARDS }, (_, index) => part(mat(0.98, 9.7, 0.05), 'butter', [(index - (BOARDS - 1) / 2) * 2, 0.065, 5.5], { flat: true }));

const rug = (): Part[] =>
  (['coral', 'cream', 'teal-light', 'yellow'] as const).map((slot, index) =>
    part(tube(2.5 - index * 0.55, 2.5 - index * 0.55, 0.05, 32), slot, [-1, 0.08 + index * 0.012, 4.8], { scale: [1.35, 1, 0.92], flat: true }),
  );

const daySky = (crown: Crown): Part[] => [
  part(slab(1.7, 1.9, 0.08, 0.1), 'water', [0, 0, 0], { flat: true }),
  ...[-0.25, 0.1, 0.4].map((x, index) => part(ball(index === 1 ? 0.24 : 0.17), 'white', [x, 0.5, 0.05], { scale: [1, 0.8, 0.2], flat: true })),
  ...[-0.5, 0.05, 0.55].map((x, index) =>
    part(blob(0.42 - (index % 2) * 0.08), crown === 'snow' ? 'white' : 'leaves', [x, -0.72, 0.05], { scale: [1, 0.9, 0.2], flat: true }),
  ),
];

const nightSky = (): Part[] => [
  part(slab(1.7, 1.9, 0.08, 0.1), 'purple-dark', [0, 0, 0], { flat: true }),
  part(ball(0.3), 'lamp', [0.4, 0.35, 0.05], { scale: [1, 1, 0.2], flat: true }),
  part(ball(0.26), 'purple-dark', [0.54, 0.43, 0.09], { scale: [1, 1, 0.2], flat: true }),
  ...NIGHT_STARS.map(([x, y]) => part(star(0.1, 0.03), 'lamp', [x, y, 0.07], { flat: true })),
];

const windowOnTheTown = (crown: Crown, isNight: boolean): Part[] => [
  part(slab(2.05, 2.25, 0.16, 0.14), 'white', [0, 0, 0]),
  ...placeParts(isNight ? nightSky() : daySky(crown), placement([0, 0, 0.1])),
  part(box(0.1, 1.9, 0.1, 0.03, 1), 'white', [0, 0, 0.2], { flat: true }),
  part(box(1.7, 0.1, 0.1, 0.03, 1), 'white', [0, 0, 0.2], { flat: true }),
  part(box(2.3, 0.16, 0.4, 0.05), 'white', [0, -1.16, 0.18]),
  ...SIDES.map((side) => part(slab(0.5, 2.3, 0.16, 0.16), 'coral', [side * 1.12, 0.02, 0.2])),
  part(tube(0.06, 0.06, 2.9, 8), 'wood', [0, 1.22, 0.24], { rotation: [0, 0, Math.PI / 2] }),
];

/**
 * The home of the player as a toy: the television of the town opens on a living room with a balcony.
 */
export const homeStyle: ToyStyle = {
  shell: 'teal',
  front: 'teal-light',
  floor: 'sand',
  backdrop: 'butter',
  radius: 1.2,
  facade,
  handle: antennas,
  backstage,
  scenery: (crown, isNight) => [
    ...boards(),
    ...rug(),
    ...placeParts(windowOnTheTown(crown, isNight), placement([WINDOW.x, WINDOW.y, LOWER_WALL_FRONT + 0.06])),
  ],
  lamps: LANTERNS.map((x) => ({ x, z: 1.4 })),
  nightLight: { hemisphere: 1.15, sun: 0.95, sunColor: '#ffc98a' },
};
