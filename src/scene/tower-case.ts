import type { Crown, SlotName } from '../core/sheets';
import { ball, blob, box, cone, frame, gable, part, placement, placeParts, ring, SIDES, slab, star, tube, TURNED_TO_FRONT, type Part, type Triple } from './kit';
import type { LookoutPiece } from './lookout';
import type { ToyStyle } from './toy-style';

const INNER_WIDTH = 14.4;
const SKY_Z = -3.45;
const RAIL_Z = -0.3;
const POST_X = 6.95;
const BALUSTERS = 15;
const BOARDS = 9;
const LANTERNS = [-4.6, 4.6];
const CLOUDS: Triple[] = [
  [-4.3, 6.1, -2.5],
  [0.3, 6.35, -2.5],
  [4.4, 6, -2.5],
];
const NIGHT_STARS = [
  [-6, 6.4],
  [-4, 5.8],
  [-2.3, 6.6],
  [-0.4, 5.9],
  [1.6, 6.5],
  [2.9, 5.7],
  [6.2, 6.7],
];
const MINIATURE = placement([0, 3.35, -1.85], [0.8, 0, 0]);
const LEAN = 0.5;
const TOWN = { width: 6.9, depth: 4.4 };
const SIDE_PIECE = { width: 3.3, depth: 3.3, x: 5.2 };
const ROLL_X = 3.95;
const CROWN_SLOTS: Record<Crown, SlotName[]> = {
  green: ['leaves', 'leaves-dark'],
  blossom: ['pink', 'leaves'],
  autumn: ['orange', 'yellow'],
  snow: ['white', 'white'],
};
const TOWN_TREES = [
  [-3, -1.7],
  [-1.9, -1.8],
  [0.4, -1.85],
  [1.3, -1.8],
  [-3.05, 1.6],
  [-1.7, 1.85],
  [1.2, 1.85],
  [3, 1.6],
];
const WOOD_TREES = [
  [3.95, -1.2],
  [4.6, -1.35],
  [6, -1.3],
  [6.5, -0.7],
  [4, 0.75],
  [4.6, 1.2],
  [5.4, 0.95],
  [6.1, 1.25],
  [6.5, 0.6],
];

const facade = (): Part[] => [
  ...Array.from({ length: 5 }, (_, index) => part(box(13, 1.5, 0.3, 0.12, 1), 'wood', [0, (index - 2) * 1.65, 0.05])),
  part(slab(3.4, 5.4, 0.3, 1.5), 'butter', [0, -1.3, 0.3]),
  part(ball(0.28), 'coral', [1.1, -1.5, 0.55]),
  ...SIDES.flatMap((side) => [
    part(tube(1.25, 1.25, 0.3), 'butter', [side * 4.3, 0.6, 0.3], TURNED_TO_FRONT),
    part(tube(0.95, 0.95, 0.3), 'window', [side * 4.3, 0.6, 0.4], TURNED_TO_FRONT),
  ]),
];

const roof = (): Part[] => [
  part(gable(13.4, 3.4, 2.7), 'green', [0, -0.15, 0]),
  part(star(0.62, 0.25), 'yellow', [0, 1.05, 1.8]),
  part(ball(0.34), 'yellow', [0, 2.75, 0]),
];

const backstage = (): Part[] => [
  ...SIDES.map((side) => part(box(0.4, 9.2, 0.4, 0.1), 'wood', [side * POST_X, 4.6, RAIL_Z])),
  part(box(INNER_WIDTH, 0.4, 0.36, 0.1), 'wood', [0, 9.1, RAIL_Z]),
  ...[0.55, 1.2].map((y) => part(box(POST_X * 2, 0.16, 0.2, 0.06), 'butter', [0, y, RAIL_Z])),
  ...Array.from({ length: BALUSTERS }, (_, index) => part(box(0.14, 1.2, 0.12, 0.04, 1), 'butter', [(index - (BALUSTERS - 1) / 2) * 0.86, 0.6, RAIL_Z])),
  ...LANTERNS.flatMap((x) => [
    part(tube(0.03, 0.03, 0.5, 6), 'ink', [x, 8.7, RAIL_Z], { flat: true }),
    part(tube(0.12, 0.34, 0.3, 14), 'coral', [x, 8.4, RAIL_Z]),
    part(ball(0.22), 'lamp', [x, 8.18, RAIL_Z], { flat: true }),
  ]),
];

const cloud = ([x, y, z]: Triple): Part[] =>
  [-0.6, 0, 0.6].map((shift) => part(ball(shift === 0 ? 0.5 : 0.34), 'white', [x + shift, y, z], { scale: [1, 0.9, 0.3], flat: true }));

const nightSky = (): Part[] => [
  part(slab(INNER_WIDTH, 9.4, 0.08, 0.2), 'purple-dark', [0, 4.7, SKY_Z], { flat: true }),
  part(ball(0.55), 'lamp', [4.6, 6.2, SKY_Z + 0.1], { scale: [1, 1, 0.15], flat: true }),
  part(ball(0.48), 'purple-dark', [4.85, 6.34, SKY_Z + 0.17], { scale: [1, 1, 0.15], flat: true }),
  ...NIGHT_STARS.map(([x, y]) => part(star(0.16, 0.04), 'lamp', [x, y, SKY_Z + 0.1], { flat: true })),
];

const boards = (): Part[] =>
  Array.from({ length: BOARDS }, (_, index) => part(box(1.52, 0.03, 9.6, 0.01, 1), 'butter', [(index - (BOARDS - 1) / 2) * 1.6, 0.05, 5.5], { flat: true }));

const carpetPiece = (slot: SlotName, { width, depth }: { width: number; depth: number }, x: number): Part =>
  part(slab(width, depth, 0.2, 0.7), slot, [x, -0.1, 0], TURNED_TO_FRONT);

const standing = (x: number, z: number, parts: Part[], size = 1): Part[] => placeParts(parts, placement([x, -0.06, z], [-LEAN, 0, 0], [size, size, size]));

const miniatureHouse = (x: number, z: number, wall: SlotName, top: SlotName, size = 1): Part[] =>
  standing(
    x,
    z,
    [
      part(box(0.56, 0.5, 0.42, 0.04, 1), wall, [0, 0.25, 0]),
      part(gable(0.76, 0.56, 0.34), top, [0, 0.48, 0]),
      ...SIDES.map((side) => part(box(0.14, 0.16, 0.04, 0.02, 1), 'window', [side * 0.14, 0.27, 0.21], { flat: true })),
    ],
    size,
  );

const miniatureTrees = (spots: number[][], crown: Crown): Part[] =>
  spots.flatMap(([x, z], index) =>
    standing(x, z, [
      part(tube(0.06, 0.07, 0.3, 6), 'wood', [0, 0.15, 0], { flat: true }),
      part(blob(0.23 + (index % 3) * 0.03, 1), CROWN_SLOTS[crown][index % 2], [0, 0.46, 0]),
    ]),
  );

const miniatureTelevision = (): Part[] =>
  standing(-1.55, -0.45, [
    part(box(1.05, 0.8, 0.35, 0.1), 'teal', [0, 0.42, 0]),
    part(box(0.68, 0.54, 0.06, 0.05, 1), 'screen', [-0.12, 0.43, 0.17], { flat: true }),
    ...[0.56, 0.32].map((y) => part(ball(0.06), 'yellow', [0.36, y, 0.17], { flat: true })),
    ...SIDES.map((side) => part(tube(0.025, 0.025, 0.42, 6), 'ink', [side * 0.14, 0.98, 0], { rotation: [0, 0, side * -0.6], flat: true })),
  ]);

const miniatureBasket = (): Part[] =>
  standing(0.85, -0.5, [
    part(box(1, 0.7, 0.4, 0.1), 'coral', [0, 0.36, 0]),
    part(tube(0.22, 0.22, 0.06, 14), 'white', [0, 0.36, 0.2], { ...TURNED_TO_FRONT, flat: true }),
    part(tube(0.12, 0.12, 0.06, 10), 'orange', [0, 0.36, 0.23], { ...TURNED_TO_FRONT, flat: true }),
    part(ring(0.24, 0.05, Math.PI), 'ink', [0, 0.7, 0]),
  ]);

const miniatureTape = (): Part[] =>
  standing(0.6, 0.95, [
    part(box(1, 0.62, 0.32, 0.08), 'purple', [0, 0.32, 0]),
    ...SIDES.map((side) => part(tube(0.14, 0.14, 0.05, 12), 'white', [side * 0.23, 0.33, 0.17], { ...TURNED_TO_FRONT, flat: true })),
  ]);

const miniatureWindmill = (): Part[] =>
  standing(3, -0.5, [
    part(tube(0.05, 0.1, 1, 8), 'white', [0, 0.5, 0]),
    ...[0, 1, 2].map((index) => {
      const angle = (index * Math.PI * 2) / 3;
      return part(box(0.1, 0.46, 0.04, 0.02, 1), 'coral', [Math.sin(angle) * 0.25, 1 + Math.cos(angle) * 0.25, 0.1], { rotation: [0, 0, -angle] });
    }),
  ]);

const miniatureTown = (crown: Crown): Part[] => [
  carpetPiece('grass', TOWN, 0),
  part(frame({ width: 5.2, height: 3.1, radius: 1.2 }, { width: 4.5, height: 2.4, radius: 0.9 }, 0.04), 'asphalt', [0, 0.02, 0], { ...TURNED_TO_FRONT, flat: true }),
  part(box(TOWN.width, 0.04, 0.34, 0.01, 1), 'asphalt', [0, 0.02, 0.1], { flat: true }),
  part(tube(0.55, 0.55, 0.05, 20), 'asphalt', [-0.55, 0.035, 0.1], { flat: true }),
  part(tube(0.32, 0.34, 0.12, 16), 'kerb', [-0.55, 0.08, 0.1]),
  ...standing(-0.55, 0.1, [part(star(0.42, 0.12), 'yellow', [0, 0.5, 0])]),
  part(tube(0.42, 0.42, 0.04, 18), 'water', [-1.4, 0.04, 0.82], { scale: [1.25, 1, 0.8], flat: true }),
  part(box(0.9, 0.04, 0.5, 0.01, 1), 'orange', [1.65, 0.03, 0.75], { flat: true }),
  part(box(0.04, 0.05, 0.5, 0.01, 1), 'white', [1.65, 0.04, 0.75], { flat: true }),
  ...miniatureTelevision(),
  ...miniatureBasket(),
  ...miniatureTape(),
  ...miniatureWindmill(),
  ...miniatureHouse(-0.4, -0.85, 'yellow', 'red'),
  ...miniatureHouse(1.85, -0.5, 'cream', 'red'),
  ...miniatureHouse(-2.95, -0.7, 'butter', 'blue'),
  ...miniatureHouse(-2.95, 0.85, 'pink', 'purple'),
  ...miniatureHouse(3, 0.85, 'cream', 'teal'),
  ...miniatureHouse(-0.6, 1.95, 'butter', 'orange', 0.85),
  ...miniatureTrees(TOWN_TREES, crown),
];

const miniatureTower = (): Part[] =>
  standing(5.4, -0.75, [
    ...SIDES.map((side) => part(tube(0.05, 0.06, 0.8, 6), 'wood', [side * 0.18, 0.4, 0])),
    part(box(0.56, 0.1, 0.42, 0.03, 1), 'butter', [0, 0.72, 0]),
    part(tube(0.17, 0.17, 0.24, 8), 'wood', [0, 0.88, 0]),
    part(cone(0.42, 0.36, 14), 'green', [0, 1.16, 0]),
    part(ball(0.1), 'yellow', [0, 1.4, 0]),
  ]);

const miniatureWood = (crown: Crown): Part[] => [
  carpetPiece('grass', SIDE_PIECE, SIDE_PIECE.x),
  part(box(1.7, 0.04, 0.34, 0.01, 1), 'asphalt', [4.35, 0.02, 0.1], { flat: true }),
  part(ring(0.42, 0.14), 'asphalt', [5.6, 0.02, 0.1], { rotation: [Math.PI / 2, 0, 0], scale: [1, 1, 0.15], flat: true }),
  ...miniatureTower(),
  ...miniatureTrees(WOOD_TREES, crown),
];

const miniatureBeach = (): Part[] => [
  carpetPiece('beach-sand', SIDE_PIECE, -SIDE_PIECE.x),
  part(slab(1.7, SIDE_PIECE.depth, 0.05, 0.5), 'white', [-5.92, 0.02, 0], { ...TURNED_TO_FRONT, flat: true }),
  part(slab(1.5, SIDE_PIECE.depth, 0.08, 0.5), 'water', [-6.07, 0.03, 0], { ...TURNED_TO_FRONT, flat: true }),
  ...standing(-4.5, -0.6, [part(tube(0.03, 0.03, 0.7, 6), 'ink', [0, 0.35, 0], { flat: true }), part(cone(0.5, 0.3, 12), 'coral', [0, 0.8, 0])]),
  part(box(0.7, 0.05, 0.36, 0.02, 1), 'yellow', [-4.4, 0.05, 0.75], { flat: true }),
  ...standing(-6.05, 0.2, [part(box(0.62, 0.18, 0.26, 0.06, 1), 'coral', [0, 0.14, 0]), part(cone(0.24, 0.55, 4), 'white', [0, 0.5, 0], { scale: [1, 1, 0.3] })]),
];

const miniatureRoll = (side: number, status: LookoutPiece['status']): Part[] => {
  const alongDepth = (radius: number, length: number, slot: SlotName, z = 0) => part(tube(radius, radius, length, 20), slot, [side * ROLL_X, 0.32, z], TURNED_TO_FRONT);
  return [
    alongDepth(0.48, 3.1, 'grass-dark'),
    alongDepth(0.5, 0.4, 'asphalt', 0.1),
    ...[0.42, 0.24].map((radius) => part(ring(radius, 0.035), 'white', [side * ROLL_X, 0.32, 1.56], { flat: true })),
    ...[-0.95, 0.95].map((z) => alongDepth(0.53, 0.2, 'red', z)),
    ...(status === 'locked' ? [part(box(0.42, 0.34, 0.16, 0.05, 1), 'yellow', [side * ROLL_X, 0.94, 0.95]), part(ring(0.13, 0.04, Math.PI), 'white', [side * ROLL_X, 1.1, 0.95])] : []),
  ];
};

function miniature(crown: Crown, pieces: LookoutPiece[]): Part[] {
  const sidePiece = (id: string, side: number, open: () => Part[]) =>
    pieces.filter(({ piece }) => piece === id).flatMap(({ status }) => (status === 'open' ? open() : miniatureRoll(side, status)));
  return placeParts([...miniatureTown(crown), ...sidePiece('wood', 1, () => miniatureWood(crown)), ...sidePiece('beach', -1, miniatureBeach)], MINIATURE);
}

/**
 * The top of the tower as a toy: a wooden case that opens on a terrace, with the whole city in small behind the railing, its pieces open or still rolled up.
 */
export const towerStyle: ToyStyle = {
  shell: 'wood',
  front: 'green',
  floor: 'sand',
  backdrop: 'glass',
  radius: 1.2,
  facade,
  handle: roof,
  backstage,
  scenery: (crown, isNight, pieces) => [...(isNight ? nightSky() : CLOUDS.flatMap(cloud)), ...boards(), ...miniature(crown, pieces)],
  lamps: LANTERNS.map((x) => ({ x, z: 1.4 })),
  nightLight: { hemisphere: 1.15, sun: 0.95, sunColor: '#ffc98a' },
};
