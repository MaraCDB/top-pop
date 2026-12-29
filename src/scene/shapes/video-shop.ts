import { CatmullRomCurve3, TubeGeometry, Vector3, type BufferGeometry } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, cone, mat, part, placement, placeParts, ring, SIDES, slab, star, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder, type Triple } from '../kit';

const TAPE_COLORS: SlotName[] = ['purple', 'coral', 'teal', 'yellow', 'pink', 'blue', 'orange', 'green'];
const SHELF = { width: 4.4, height: 4.6, depth: 0.9, rows: [0.25, 1.65, 3.05] };
const PIECE_GAP = { row: 0, from: 7, to: 8 };

const curl = (points: Triple[], radius: number): BufferGeometry =>
  new TubeGeometry(new CatmullRomCurve3(points.map((point) => new Vector3(...point))), points.length * 5, radius, 5);

const sheet = (width: number, height: number, radius: number, slot: SlotName, position: Triple, turn = 0): Part =>
  part(mat(width, height, radius).rotateX(Math.PI / 2), slot, position, { rotation: [0, 0, turn], flat: true });

const disc = (radius: number, slot: SlotName, x: number, y: number, z: number): Part => sheet(radius * 2, radius * 2, radius, slot, [x, y, z]);

const roof = (x: number, y: number, slot: SlotName): Part[] => [
  sheet(0.34, 0.26, 0.03, slot, [x, y, 0.1]),
  sheet(0.34, 0.04, 0.01, 'white', [x, y, 0.12]),
];

const hoop = (x: number, y: number): Part[] => [disc(0.08, 'white', x, y, 0.12), disc(0.045, 'orange', x, y, 0.14)];

/** The whole city seen from above, 4 wide and 2.7 high, facing the front: the picture of the tape of Ines. */
export const cityFromAbove = (): Part[] => [
  sheet(4, 2.7, 0.16, 'green', [0, 0, 0.02]),
  sheet(0.72, 2.7, 0.14, 'blue', [-1.64, 0, 0.04]),
  sheet(0.2, 2.6, 0.08, 'sand', [-1.2, 0, 0.06]),
  ...[-0.95, -0.35, 0.25, 0.85].map((y, index) =>
    part(curl([[-0.24, 0, 0], [-0.12, 0.07, 0], [0, 0, 0], [0.12, 0.07, 0], [0.24, 0, 0]], 0.022), 'white', [-1.64 + (index % 2 ? 0.05 : -0.05), y, 0.06], { flat: true }),
  ),
  sheet(2.7, 2.1, 0.4, 'asphalt', [0.42, 0, 0.04]),
  sheet(2.42, 1.82, 0.28, 'green', [0.42, 0, 0.06]),
  sheet(2.5, 0.15, 0.05, 'asphalt', [0.42, 0.05, 0.08]),
  sheet(0.15, 1.9, 0.05, 'asphalt', [0.62, 0, 0.08]),
  disc(0.42, 'asphalt', -0.24, 0.05, 0.09),
  disc(0.32, 'cream', -0.24, 0.05, 0.11),
  part(star(0.32, 0.05), 'yellow', [-0.24, 0.05, 0.13], { flat: true }),
  disc(0.21, 'water', -0.42, -0.6, 0.08),
  sheet(0.62, 0.42, 0.03, 'orange', [1.24, -0.42, 0.08]),
  sheet(0.025, 0.42, 0.005, 'white', [1.24, -0.42, 0.1]),
  ...SIDES.flatMap((side) => hoop(1.24 + side * 0.24, -0.42)),
  ...[0, 1, 2].map((index) => {
    const turn = (index * Math.PI * 2) / 3 + 0.3;
    return sheet(0.08, 0.34, 0.01, 'white', [1.32 - Math.sin(turn) * 0.18, 0.52 + Math.cos(turn) * 0.18, 0.1], turn);
  }),
  disc(0.1, 'cream', 1.32, 0.52, 0.12),
  ...roof(0.25, 0.5, 'coral'),
  ...roof(0.25, -0.4, 'purple'),
  ...roof(0.95, 0.4, 'teal'),
  ...roof(-0.5, 0.68, 'pink'),
  ...roof(0.16, -0.72, 'red'),
  ...[[0.92, 0.72], [0.9, -0.75], [-0.72, -0.35], [1.66, 0.1], [-0.05, 0.72]].map(([x, y]) => disc(0.09, 'teal-dark', x, y, 0.1)),
];

const snow = (): Part[] =>
  Array.from({ length: 60 }, (_, index) =>
    sheet(0.2, 0.1, 0.02, index % 2 ? 'white' : 'ink', [-1.8 + ((index * 0.618) % 1) * 3.6, -1.18 + (index / 59) * 2.36, 0.04]),
  );

const giantTelevision = (picture: Part[]): Part[] => [
  part(box(4.2, 0.6, 1.1, 0.12), 'wood', [0, 0.3, 0]),
  part(box(5.3, 3.5, 1.1, 0.34), 'coral', [0, 2.35, 0]),
  sheet(4.36, 3.06, 0.3, 'ink', [-0.28, 2.35, 0.6]),
  sheet(4, 2.7, 0.18, 'screen', [-0.28, 2.35, 0.62]),
  ...placeParts(picture, placement([-0.28, 2.35, 0.64])),
  ...[3.35, 2.75].map((y) => part(tube(0.17, 0.17, 0.16, 14), 'yellow', [2.28, y, 0.58], TURNED_TO_FRONT)),
  ...[0, 1, 2, 3].map((index) => part(box(0.4, 0.07, 0.05, 0.02, 1), 'ink', [2.28, 2.2 - index * 0.17, 0.56], { flat: true })),
  part(ball(0.24), 'ink', [0, 4.1, 0], { flat: true }),
  ...SIDES.flatMap((side) => [
    part(tube(0.05, 0.05, 1.1, 8), 'white', [side * 0.42, 4.55, 0], { rotation: [0, 0, side * -0.85] }),
    part(blob(0.13, 1), 'yellow', [side * 0.84, 4.92, 0]),
  ]),
];

/** The giant television of the video shop: full of dots, or with the city seen from above. */
export const shopTelevision = (variant: string): Part[] => giantTelevision(variant === 'city-view' ? cityFromAbove() : snow());

const standingTape = (slot: SlotName, label: SlotName): Part[] => [
  part(box(0.34, 1.08, 0.7, 0.05, 1), slot, [0, 0.54, 0]),
  sheet(0.2, 0.62, 0.03, label, [0, 0.6, 0.37]),
];

const tapeRow = (row: number): Part[] =>
  Array.from({ length: 10 }, (_, index) => index)
    .filter((index) => row !== PIECE_GAP.row || index < PIECE_GAP.from || index > PIECE_GAP.to)
    .flatMap((index) =>
      placeParts(
        standingTape(TAPE_COLORS[(index * 3 + row * 2) % TAPE_COLORS.length], index % 3 ? 'cream' : 'butter'),
        placement([-1.76 + index * 0.39, SHELF.rows[row] + 0.07, 0.06], [0, 0, 0], [1, 0.9 + ((index * 7 + row) % 3) * 0.06, 1]),
      ),
    );

export const tapeShelf: ShapeBuilder = () => [
  part(box(SHELF.width, SHELF.height, 0.14, 0.04, 1), 'orange', [0, SHELF.height / 2, -0.38]),
  ...SIDES.map((side) => part(box(0.2, SHELF.height, SHELF.depth, 0.06, 1), 'wood', [side * (SHELF.width / 2 - 0.1), SHELF.height / 2, 0])),
  ...[...SHELF.rows, SHELF.height - 0.12].map((y) => part(box(SHELF.width - 0.1, 0.16, SHELF.depth, 0.05, 1), 'wood', [0, y, 0.02])),
  ...SHELF.rows.flatMap((_, row) => tapeRow(row)),
  part(star(0.42, 0.14), 'yellow', [0, SHELF.height + 0.3, 0.2]),
];

export const shopCounter: ShapeBuilder = () => [
  part(box(3.4, 1.35, 1.3, 0.16), 'purple', [0, 0.68, 0]),
  part(box(3.7, 0.2, 1.6, 0.08), 'butter', [0, 1.42, 0]),
  ...[-1.1, 0, 1.1].map((x, index) => part(slab(0.8, 0.62, 0.1, 0.08), (['coral', 'yellow', 'teal'] as const)[index], [x, 0.72, 0.65], { flat: true })),
  ...[-1.1, 0, 1.1].flatMap((x) => SIDES.map((side) => disc(0.12, 'white', x + side * 0.18, 0.72, 0.72))),
  part(box(1, 0.62, 0.8, 0.1), 'teal', [0.95, 1.83, 0]),
  part(box(0.86, 0.4, 0.14, 0.05, 1), 'cream', [0.95, 2.28, -0.2]),
  part(box(0.66, 0.2, 0.05, 0.02, 1), 'ink', [0.95, 2.3, -0.12], { flat: true }),
  ...[0, 1, 2].map((index) => part(blob(0.08, 1), 'yellow', [0.7 + index * 0.25, 1.98, 0.42], { flat: true })),
  part(blob(0.2, 2), 'yellow', [0, 1.58, 0.3], { scale: [1, 0.7, 1] }),
  part(blob(0.07, 1), 'ink', [0, 1.74, 0.3], { flat: true }),
  ...(['coral', 'blue', 'pink'] as const).map((slot, index) =>
    part(box(1, 0.24, 0.62, 0.05, 1), slot, [-1, 1.65 + index * 0.25, 0], { rotation: [0, index * 0.18 - 0.15, 0] }),
  ),
];

export const videoRecorder: ShapeBuilder = () => [
  part(box(2.2, 0.8, 1.2, 0.12), 'wood', [0, 0.4, 0]),
  part(box(2.1, 0.86, 1.15, 0.16), 'teal', [0, 1.24, 0]),
  part(slab(1.2, 0.34, 0.1, 0.08), 'cream', [-0.3, 1.34, 0.57], { flat: true }),
  part(slab(1.04, 0.2, 0.1, 0.05), 'ink', [-0.3, 1.34, 0.6], { flat: true }),
  part(slab(0.42, 0.26, 0.1, 0.05), 'lamp', [0.68, 1.38, 0.58], { flat: true }),
  ...(['coral', 'yellow', 'white'] as const).map((slot, index) => part(box(0.26, 0.14, 0.12, 0.03, 1), slot, [-0.66 + index * 0.36, 0.99, 0.58], { flat: true })),
  part(ring(0.13, 0.04), 'yellow', [0.68, 1.02, 0.6], { flat: true }),
];

const HEM = Array.from({ length: 8 }, (_, index) => (index - 3.5) * 0.48);
const DOTS = [
  [-1.5, 1.2],
  [-0.75, 0.75],
  [0, 1.25],
  [0.75, 0.75],
  [1.5, 1.2],
];

const armchair = (): Part[] => [
  part(box(1.2, 0.5, 1.05, 0.16), 'teal', [0, 0.35, 0]),
  part(box(1.2, 1.35, 0.4, 0.18), 'teal', [0, 0.95, -0.4]),
  part(box(0.76, 0.28, 0.8, 0.13), 'teal-light', [0, 0.7, 0.12]),
  part(box(0.76, 0.76, 0.2, 0.1), 'teal-light', [0, 1.15, -0.2], { flat: true }),
  ...SIDES.map((side) => part(box(0.26, 0.5, 0.95, 0.13), 'teal', [side * 0.5, 0.8, 0.05])),
];

const popcornBox = (): Part[] => [
  part(tube(0.3, 0.21, 0.56, 4), 'white', [0, 0.28, 0], { rotation: [0, Math.PI / 4, 0] }),
  ...[-0.1, 0.1].map((x) => part(box(0.09, 0.5, 0.02, 0.01, 1), 'red', [x, 0.29, 0.19], { rotation: [0.11, 0, x * -0.7], flat: true })),
  ...[[-0.13, 0.58, 0.08], [0.12, 0.6, 0.1], [0, 0.7, 0], [-0.1, 0.62, -0.12], [0.13, 0.62, -0.1], [0, 0.6, 0.16]].map(([x, y, z]) => part(blob(0.13, 1), 'butter', [x, y, z], { flat: true })),
];

const curtain = (side: number): Part[] =>
  [0, 1, 2].map((fold) => part(tube(0.13, 0.17, 2.75, 12), fold % 2 ? 'coral-dark' : 'coral', [side * (1.72 - fold * 0.22), 1.42, -0.62 + (fold % 2) * 0.06]));

const openCinema = (): Part[] => [
  part(mat(3.9, 1.8, 0.3), 'purple-dark', [0, 0.03, 0], { flat: true }),
  part(box(3.7, 2.7, 0.12, 0.05, 1), 'purple', [0, 1.4, -0.82]),
  ...SIDES.flatMap(curtain),
  part(box(3.9, 0.42, 0.42, 0.12), 'yellow', [0, 2.95, -0.62]),
  part(star(0.34, 0.14), 'coral', [0, 2.98, -0.36]),
  ...SIDES.flatMap((side) => placeParts(armchair(), placement([side * 0.98, 0, 0.1], [0, side * -0.12, 0]))),
  part(tube(0.3, 0.3, 0.1, 18), 'butter', [0, 0.55, 0.45]),
  part(tube(0.08, 0.14, 0.5, 10), 'wood', [0, 0.27, 0.45]),
  ...placeParts(popcornBox(), placement([0, 0.6, 0.45])),
];

/** The corner for the cinema: under a cloth with dots and a scalloped hem until it is ready, then open. */
export const cinemaCorner: ShapeBuilder = ({ variant }) => (variant === 'open' ? openCinema() : coveredCinema());

const coveredCinema = (): Part[] => [
  part(box(3.9, 1.9, 1.7, 0.45, 3), 'teal-light', [0, 1, 0]),
  part(cone(0.95, 1.5, 24), 'teal-light', [-0.95, 2.35, -0.1]),
  part(box(1.3, 0.9, 1, 0.3, 3), 'teal-light', [0.9, 2.05, -0.1]),
  part(box(3.96, 0.16, 1.76, 0.06, 1), 'yellow', [0, 0.38, 0]),
  ...HEM.map((x) => part(tube(0.24, 0.24, 0.12, 16), 'teal-light', [x, 0.26, 0.84], TURNED_TO_FRONT)),
  ...DOTS.map(([x, y]) => disc(0.15, 'white', x, y, 0.88)),
];

const FRAMES = { width: 1.72, height: 1.5, lift: 1.4, step: 1.82 };

const photos = (): Part[][] => [
  [sheet(0.1, 0.6, 0.02, 'white', [0, -0.42, 0]), part(star(0.42, 0.06), 'yellow', [0, 0.14, 0.02], { flat: true })],
  [
    sheet(1.36, 0.5, 0.03, 'orange', [0, -0.33, 0]),
    sheet(0.04, 0.5, 0.01, 'white', [0, -0.33, 0.02]),
    ...SIDES.flatMap((side) => [
      sheet(0.05, 0.75, 0.01, 'ink', [side * 0.5, 0.02, 0.04]),
      sheet(0.34, 0.26, 0.03, 'white', [side * 0.46, 0.34, 0.06]),
      part(ring(0.09, 0.025), 'red', [side * 0.4, 0.2, 0.06], { flat: true }),
    ]),
  ],
  [
    sheet(0.34, 0.78, 0.08, 'cream', [0, -0.18, 0]),
    ...[0, 1, 2].map((index) => {
      const turn = (index * Math.PI * 2) / 3;
      return sheet(0.15, 0.48, 0.02, 'coral', [-Math.sin(turn) * 0.26, 0.2 + Math.cos(turn) * 0.26, 0.05], turn);
    }),
    disc(0.08, 'yellow', 0, 0.2, 0.08),
  ],
];

const photo = (subject: Part[]): Part[] => [
  sheet(FRAMES.width - 0.2, 0.42, 0.03, 'green', [0, -0.42, 0.04]),
  ...placeParts(subject, placement([0, 0, 0.06])),
];

/** The strip of film that stands by the wall: three empty frames, or the three places of the tape. */
export const photoWall: ShapeBuilder = ({ variant }) => {
  const isFull = variant === 'with-photos';
  const subjects = isFull ? photos() : [];
  return [
    part(box(2.6, 0.24, 0.9, 0.08), 'wood', [0, 0.12, 0]),
    part(slab(2.5, 6, 0.18, 0.12), 'ink', [0, 3.2, 0]),
    ...SIDES.flatMap((side) => Array.from({ length: 11 }, (_, index) => sheet(0.17, 0.26, 0.04, 'cream', [side * 1.08, 0.6 + index * 0.52, 0.12]))),
    ...[0, 1, 2].flatMap((index) =>
      placeParts(
        [
          sheet(FRAMES.width, FRAMES.height, 0.08, isFull ? 'white' : 'purple-dark', [0, 0, 0]),
          ...(isFull ? [sheet(FRAMES.width - 0.2, FRAMES.height - 0.2, 0.05, 'teal-light', [0, 0, 0.02]), ...photo(subjects[index])] : []),
        ],
        placement([0, FRAMES.lift + (2 - index) * FRAMES.step, 0.13]),
      ),
    ),
  ];
};

const loosePiece = (): Part[] => [
  part(tube(0.56, 0.56, 0.3, 26), 'ink', [0, 0, 0], TURNED_TO_FRONT),
  ...SIDES.map((side) => part(ring(0.56, 0.07), 'yellow', [0, 0, side * 0.17], { flat: true })),
  part(tube(0.38, 0.38, 0.4, 20), 'white', [0, 0, 0], { ...TURNED_TO_FRONT, flat: true }),
  ...[0, 1, 2].map((index) => part(box(0.1, 0.62, 0.05, 0.02, 1), 'ink', [0, 0, 0.2], { rotation: [0, 0, (index * Math.PI) / 3], flat: true })),
  part(tube(0.13, 0.13, 0.5, 12), 'coral', [0, 0, 0], { ...TURNED_TO_FRONT, flat: true }),
];

const ribbon = (side: number, reach: number): Part =>
  part(
    curl(
      [
        [side * 0.3, 0.14, 0.15],
        [side * 0.62, 0.08, 0.35],
        [side * reach, 0.36, 0.25],
        [side * (reach - 0.2), 0.55, 0.2],
        [side * 0.62, 0.28, 0.32],
        [side * reach, 0.08, 0.5],
      ],
      0.07,
    ),
    'ink',
  );

export const tapePiece: ShapeBuilder = () => [...placeParts(loosePiece(), placement([0, 0.72, 0], [0, 0, 0], [1.15, 1.15, 1.15])), ribbon(-1, 1.05), ribbon(1, 0.75)];

/** The piece of tape that lies on the lowest board of the shelf, with an end that hangs down to the floor. */
export const tapePieceHanging: ShapeBuilder = () => [
  ...placeParts(loosePiece(), placement([0, 0.98, -1.3])),
  part(
    curl(
      [
        [0.1, 0.5, -1.2],
        [0.05, 0.46, -0.85],
        [0.1, 0.08, -0.6],
        [0.6, 0.07, -0.35],
        [0.3, 0.07, 0],
        [-0.4, 0.07, -0.15],
        [-0.65, 0.07, 0.2],
        [-0.1, 0.07, 0.45],
      ],
      0.09,
    ),
    'ink',
  ),
];
