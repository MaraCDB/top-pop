import { CatmullRomCurve3, Shape, ShapeGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, cone, extrude, part, placement, placeParts, ring, SIDES, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder, type Triple } from '../kit';

const PETALS = 7;
const PETAL_POINTS = 6;
const SHELF = { width: 4.1, boards: [{ y: 0.4, z: 0.3, depth: 1.3 }, { y: 2.2, z: -0.1, depth: 1 }] };
const SHELF_PLANT_SIZE = 1.15;
const SPIRAL = { points: 22, turns: 1.6, radius: 0.27, thickness: 0.045 };
const VASCO_SIZE = 1.42;
const BENCH_TOP = 1.5;

const petals = (radius: number): Shape =>
  new Shape(
    Array.from({ length: PETALS * PETAL_POINTS }, (_, index) => {
      const angle = (index / (PETALS * PETAL_POINTS)) * Math.PI * 2;
      const reach = radius * (0.6 + 0.4 * Math.sqrt(Math.abs(Math.cos((PETALS * angle) / 2))));
      return new Vector2(Math.sin(angle) * reach, Math.cos(angle) * reach);
    }),
  );

/**
 * Builds an open flower that faces +z, centred on its yellow heart.
 */
export const daisy = (radius: number, slot: SlotName, heart: SlotName = 'yellow'): Part[] => [
  part(extrude(petals(radius), radius * 0.24), slot),
  part(blob(radius * 0.36, 2), heart, [0, 0, radius * 0.12], { scale: [1, 1, 0.6], flat: true }),
];

const stem = (height: number, x = 0, z = 0): Part => part(tube(0.035, 0.035, height, 6), 'green', [x, height / 2, z], { flat: true });

const leaf = (length: number, position: Triple, turn: number, slot: SlotName = 'leaves-light'): Part =>
  placeParts([part(blob(length / 2, 2), slot, [0, length / 2, 0], { scale: [0.5, 1, 0.26] })], placement(position, [0, 0, turn]))[0];

const tulip = (slot: SlotName, height: number): Part[] => [
  stem(height),
  part(blob(0.19, 1), slot, [0, height + 0.08, 0], { scale: [0.95, 1.1, 0.95] }),
  ...[-0.1, 0, 0.1].map((x) => part(cone(0.075, 0.2, 6), slot, [x, height + 0.27, 0.04], { flat: true })),
];

const daisyPlant = (slot: SlotName): Part[] => [
  stem(0.5),
  ...SIDES.map((side) => leaf(0.42, [0, 0, 0], side * -0.9)),
  ...placeParts(daisy(0.34, slot), placement([0, 0.62, 0.08], [-0.25, 0, 0])),
];

const tulips = (): Part[] => [
  ...placeParts(tulip('coral', 0.4), placement([-0.15, 0, 0], [0, 0, 0.28])),
  ...placeParts(tulip('yellow', 0.52), placement([0.12, 0, 0], [0, 0, -0.2])),
  leaf(0.45, [0, 0, 0.1], 0.1),
];

const cactus = (): Part[] => [
  part(blob(0.27, 2), 'leaves', [0, 0.36, 0], { scale: [0.85, 1.5, 0.85] }),
  ...SIDES.map((side) => part(blob(0.13, 1), 'leaves', [side * 0.28, 0.4 + side * 0.08, 0], { scale: [0.8, 1.4, 0.8] })),
  part(blob(0.11, 1), 'pink', [0, 0.8, 0.02]),
];

const violets = (): Part[] => [
  part(blob(0.3, 2), 'leaves', [0, 0.1, 0], { scale: [1.15, 0.7, 0.9] }),
  ...[
    [-0.2, 0.3],
    [0.05, 0.42],
    [0.24, 0.26],
  ].flatMap(([x, y]) => [part(blob(0.13, 1), 'purple', [x, y, 0.16]), part(blob(0.045, 1), 'yellow', [x, y, 0.29], { flat: true })]),
];

const potted = (slot: SlotName, plant: Part[]): Part[] => [
  part(tube(0.3, 0.22, 0.44, 14), slot, [0, 0.22, 0]),
  part(tube(0.35, 0.35, 0.14, 14), slot, [0, 0.45, 0]),
  ...placeParts(plant, placement([0, 0.5, 0])),
];

/** The shelf of the pots: daisies, tulips, violets and a cactus on two boards. */
export const flowerShelf: ShapeBuilder = () => {
  const plants = [
    [potted('coral', daisyPlant('white')), potted('teal', cactus()), potted('yellow', violets())],
    [potted('purple', tulips()), potted('coral', daisyPlant('white')), potted('teal', daisyPlant('pink'))],
  ];
  return [
    ...SIDES.map((side) => part(box(0.2, 2.2, 0.9, 0.06, 1), 'wood', [side * (SHELF.width / 2 - 0.1), 1.1, -0.1])),
    ...SHELF.boards.map(({ y, z, depth }) => part(box(SHELF.width, 0.18, depth, 0.06, 1), 'wood', [0, y, z])),
    ...plants.flatMap((row, board) =>
      row.flatMap((plant, index) =>
        placeParts(plant, placement([(index - 1) * 1.25, SHELF.boards[board].y + 0.09, SHELF.boards[board].z], [0, 0, 0], [SHELF_PLANT_SIZE, SHELF_PLANT_SIZE, SHELF_PLANT_SIZE])),
      ),
    ),
  ];
};

function potSpiral(): BufferGeometry {
  const points = Array.from({ length: SPIRAL.points }, (_, index) => {
    const share = index / (SPIRAL.points - 1);
    const angle = share * SPIRAL.turns * Math.PI * 2;
    const reach = SPIRAL.radius * (0.15 + 0.85 * share);
    const x = Math.cos(angle) * reach;
    return new Vector3(x, Math.sin(angle) * reach, Math.sqrt(0.36 - x * x));
  });
  return new TubeGeometry(new CatmullRomCurve3(points), SPIRAL.points, SPIRAL.thickness, 5);
}

const flowerPotShell = (): Part[] => [
  part(tube(0.66, 0.5, 0.95, 24), 'red', [0, 0.48, 0]),
  part(tube(0.78, 0.76, 0.28, 24), 'red', [0, 1.04, 0]),
  part(tube(0.64, 0.64, 0.04, 20), 'wood', [0, 1.19, 0], { flat: true }),
  part(potSpiral(), 'ink', [0, 0.46, 0.01], { flat: true }),
  leaf(0.62, [-0.08, 1.16, 0], 0.7),
  leaf(0.85, [0.06, 1.16, 0], -0.35),
];

const bowTie = (): Part[] => [
  ...SIDES.map((side) => part(cone(0.24, 0.4, 14), 'teal', [side * 0.2, 0, 0], { rotation: [0, 0, side * (Math.PI / 2)], scale: [1, 1, 0.55] })),
  part(blob(0.1, 2), 'yellow', [0, 0, 0.08]),
];

const eye = (side: number): Part[] => [
  part(tube(0.075, 0.09, 0.55, 10), 'cream', [side * 0.24, 1.98, 0], { rotation: [0, 0, side * -0.2] }),
  part(ball(0.31), 'white', [side * 0.33, 2.42, 0.04]),
  part(blob(0.15, 2), 'ink', [side * 0.33 + 0.05, 2.4, 0.31], { scale: [1, 1, 0.55], flat: true }),
];

const snailHead = (): Part[] => [
  part(tube(0.47, 0.5, 1.2, 24), 'cream', [0, 0.72, 0]),
  part(ball(0.49), 'cream', [0, 1.34, 0], { scale: [1, 1.08, 1] }),
  ...SIDES.flatMap((side) => [
    ...eye(side),
    part(blob(0.2, 2), 'ink', [side * 0.17, 1.33, 0.46], { scale: [1.2, 0.68, 0.5], rotation: [0, side * 0.35, side * -0.12], flat: true }),
    part(blob(0.09, 1), 'ink', [side * 0.4, 1.38, 0.36], { scale: [1.2, 0.7, 0.7], rotation: [0, 0, side * 0.6], flat: true }),
    part(blob(0.09, 1), 'red', [side * 0.36, 1.53, 0.34], { scale: [1, 0.8, 0.4], flat: true }),
  ]),
  part(ring(0.13, 0.03, Math.PI), 'ink', [0, 1.12, 0.49], { rotation: [0, 0, Math.PI], flat: true }),
  ...placeParts(bowTie(), placement([0, 0.74, 0.56])),
];

const vasco = (): Part[] => [
  part(ball(0.5), 'cream', [-0.25, 0.2, 0], { scale: [2.9, 0.46, 1] }),
  ...placeParts(flowerPotShell(), placement([-0.72, 0.36, 0], [0, 0, 0.1])),
  ...placeParts(snailHead(), placement([0.68, 0.08, 0.12])),
];

/** The bench of the florist with Vasco on it, the snail with a flower pot for a shell. */
export const flowerBench: ShapeBuilder = () => [
  part(box(3.9, BENCH_TOP - 0.2, 1.3, 0.14), 'teal', [0, (BENCH_TOP - 0.2) / 2, 0]),
  part(box(4.2, 0.2, 1.6, 0.08), 'butter', [0, BENCH_TOP - 0.1, 0]),
  ...[-1.25, 0, 1.25].flatMap((x) => [
    part(box(1, 0.9, 0.1, 0.04, 1), 'teal-light', [x, 0.72, 0.65], { flat: true }),
    part(new ShapeGeometry(petals(0.34)), 'white', [x, 0.72, 0.72], { flat: true }),
    part(blob(0.12, 1), 'yellow', [x, 0.72, 0.73], { scale: [1, 1, 0.4], flat: true }),
  ]),
  ...placeParts(vasco(), placement([0.1, BENCH_TOP, 0], [0, 0, 0], [VASCO_SIZE, VASCO_SIZE, VASCO_SIZE])),
];

const bucket = (slot: SlotName, flowers: Part[]): Part[] => [
  part(tube(0.44, 0.33, 0.8, 18), slot, [0, 0.4, 0]),
  part(tube(0.48, 0.48, 0.1, 18), slot, [0, 0.8, 0]),
  part(blob(0.42, 2), 'leaves', [0, 0.92, 0], { scale: [1, 0.7, 1] }),
  ...placeParts(flowers, placement([0, 0.85, 0])),
];

const bunch = (flowerOf: (index: number) => Part[]): Part[] =>
  [-1, 0, 1].flatMap((side, index) => placeParts(flowerOf(index), placement([side * 0.2, 0, index % 2 ? 0.12 : 0], [0, 0, side * -0.3])));

/** Three buckets of cut flowers on a stand with two steps. */
export const flowerBuckets: ShapeBuilder = () => [
  part(box(2.9, 0.9, 0.9, 0.08), 'wood', [0, 0.45, -0.5]),
  part(box(2.9, 0.3, 1, 0.08), 'wood', [0, 0.15, 0.4]),
  ...placeParts(bucket('coral', bunch((index) => tulip(index % 2 ? 'pink' : 'yellow', 0.7))), placement([-0.75, 0.9, -0.5])),
  ...placeParts(
    bucket(
      'teal-light',
      bunch((index) => [stem(0.6), ...placeParts(daisy(0.33, index % 2 ? 'orange' : 'white'), placement([0, 0.68, 0.1], [-0.2, 0, 0]))]),
    ),
    placement([0.75, 0.9, -0.5]),
  ),
  ...placeParts(bucket('purple', bunch(() => tulip('coral', 0.5))), placement([0, 0.3, 0.42])),
];

/** A large watering can. */
export const wateringCan: ShapeBuilder = () => [
  part(tube(0.52, 0.6, 1, 22), 'teal-light', [0.1, 0.5, 0]),
  part(tube(0.56, 0.56, 0.1, 22), 'yellow', [0.1, 1, 0]),
  part(ring(0.42, 0.07, Math.PI), 'yellow', [0.1, 1.02, 0]),
  part(tube(0.09, 0.14, 1.05, 10), 'teal-light', [-0.72, 0.74, 0], { rotation: [0, 0, 0.75] }),
  part(tube(0.27, 0.12, 0.2, 14), 'yellow', [-1.12, 1.16, 0], { rotation: [0, 0, 0.75] }),
  part(ring(0.3, 0.07, Math.PI), 'yellow', [0.62, 0.58, 0], { rotation: [0, 0, -Math.PI / 2] }),
  part(tube(0.19, 0.19, 0.06, 16), 'white', [0.1, 0.52, 0.56], { ...TURNED_TO_FRONT, flat: true }),
];

/** A tall plant with large leaves in a pot on the floor. */
export const leafyPlant: ShapeBuilder = () => [
  part(tube(0.62, 0.46, 0.85, 20), 'yellow', [0, 0.43, 0]),
  part(tube(0.7, 0.7, 0.2, 20), 'yellow', [0, 0.86, 0]),
  part(tube(0.56, 0.56, 0.04, 18), 'wood', [0, 0.97, 0], { flat: true }),
  ...[-0.95, -0.45, 0, 0.45, 0.95].map((turn, index) =>
    leaf(1.75 - Math.abs(turn) * 0.45, [turn * 0.18, 0.92, (index % 2) * 0.16], -turn, index % 2 ? 'leaves-light' : 'leaves'),
  ),
];
