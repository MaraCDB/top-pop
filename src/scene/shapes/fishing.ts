import { Shape } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, extrude, gable, part, placement, placeParts, ring, SIDES, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder, type Triple } from '../kit';

type Point = [y: number, z: number];

const ROD = { foot: [0.35, -0.5], tip: [2.85, 1.95] } satisfies Record<string, Point>;
const WATER_HEIGHT = 0.1;
const HUT = { width: 3.7, height: 2.1, depth: 2.7, back: -1.75, deck: 0.2 };
const ROOF = { width: 4.3, height: 1.2, depth: 3.3, thickness: 0.2 };
const HUT_TOP = HUT.deck + HUT.height;
const HUT_FRONT = HUT.back + HUT.depth;
const HUT_MIDDLE = HUT.back + HUT.depth / 2;
const FRONT_BOARDS = 5;

function stick([startY, startZ]: Point, [endY, endZ]: Point, thickness: number, slot: SlotName, flat = false): Part {
  const [rise, run] = [endY - startY, endZ - startZ];
  return part(tube(thickness * 0.6, thickness, Math.hypot(rise, run), 8), slot, [0, startY + rise / 2, startZ + run / 2], {
    rotation: [Math.atan2(run, rise), 0, 0],
    flat,
  });
}

const alongRod = (share: number): Point => [ROD.foot[0] + (ROD.tip[0] - ROD.foot[0]) * share, ROD.foot[1] + (ROD.tip[1] - ROD.foot[1]) * share];

export const fishingRod: ShapeBuilder = ({ color = 'coral' }) => {
  const [reelY, reelZ] = alongRod(0.26);
  return [
    ...SIDES.map((side) => part(tube(0.06, 0.06, 1.1, 8), 'wood', [side * 0.12, 0.5, 0.05], { rotation: [0, 0, side * 0.3] })),
    stick(alongRod(0), alongRod(0.2), 0.12, 'ink'),
    stick(alongRod(0.18), ROD.tip, 0.09, color),
    part(tube(0.17, 0.17, 0.16, 14), 'yellow', [0.14, reelY - 0.1, reelZ + 0.1], { rotation: [0, 0, Math.PI / 2] }),
    part(blob(0.08, 1), 'yellow', [0, ...ROD.tip]),
    stick(ROD.tip, [WATER_HEIGHT + 0.2, ROD.tip[1] + 0.25], 0.025, 'white', true),
    part(blob(0.2, 2), 'white', [0, WATER_HEIGHT, ROD.tip[1] + 0.25]),
    part(blob(0.17, 2), 'red', [0, WATER_HEIGHT + 0.12, ROD.tip[1] + 0.25]),
    part(tube(0.3, 0.24, 0.55, 16), 'blue', [-0.55, 0.32, -0.35]),
    part(tube(0.25, 0.25, 0.04, 16), 'water', [-0.55, 0.6, -0.35], { flat: true }),
    part(box(0.5, 0.38, 0.7, 0.08, 1), 'teal', [0.55, 0.26, -0.3]),
    part(box(0.54, 0.12, 0.74, 0.05, 1), 'yellow', [0.55, 0.47, -0.3]),
  ];
};

function fishTail(): Shape {
  return new Shape().moveTo(0, 0).lineTo(0.55, 0.5).quadraticCurveTo(0.35, 0, 0.55, -0.5).lineTo(0, 0);
}

function flatFish(size: number, slot: SlotName, position: Triple, angle = 0): Part[] {
  return placeParts(
    [
      part(tube(0.5, 0.5, 0.12, 16), slot, [0, 0, 0], { ...TURNED_TO_FRONT, scale: [1, 1, 0.62], flat: true }),
      part(extrude(fishTail(), 0.1, 0), slot, [0.4, 0, 0], { scale: [0.8, 0.7, 1], flat: true }),
    ],
    placement(position, [0, 0, angle], [size, size, size]),
  );
}

const roofFish = (crown: string): Part[] =>
  placeParts(
    [
      part(tube(0.09, 0.09, 0.8, 10), 'wood', [0, -0.7, 0]),
      part(ball(1), 'orange', [0, 0, 0], { scale: [1.05, 0.62, 0.42] }),
      part(blob(1, 2), 'white', [0.12, 0, 0], { scale: [0.2, 0.61, 0.45], flat: true }),
      part(extrude(fishTail(), 0.26, 0.06), 'orange', [0.85, 0, 0], { scale: [1.15, 1.15, 1] }),
      part(box(0.7, 0.4, 0.16, 0.08, 1), 'yellow', [0.05, 0.62, 0], { rotation: [0, 0, -0.15] }),
      part(blob(0.17, 2), 'white', [-0.58, 0.16, 0.3], { flat: true }),
      part(blob(0.09, 1), 'ink', [-0.62, 0.16, 0.44], { flat: true }),
      ...(crown === 'snow' ? [part(blob(0.5, 2), 'white', [0.05, 0.78, 0], { scale: [1, 0.4, 0.6] })] : []),
    ],
    placement([-0.15, HUT_TOP + ROOF.height + 0.85, HUT_FRONT - 0.6]),
  );

function roofSide(side: number, { length, depth, thickness, lift, slot }: { length: number; depth: number; thickness: number; lift: number; slot: SlotName }): Part {
  const angle = Math.atan2(ROOF.height, ROOF.width / 2);
  return part(
    box(length, thickness, depth, 0.08, 1),
    slot,
    [side * (ROOF.width / 4 + Math.sin(angle) * lift), HUT_TOP + ROOF.height / 2 + Math.cos(angle) * lift, HUT_MIDDLE + 0.1],
    { rotation: [0, 0, -side * angle] },
  );
}

function roof(color: SlotName, crown: string): Part[] {
  const length = Math.hypot(ROOF.width / 2, ROOF.height);
  return [
    part(gable(HUT.width, HUT.depth, (ROOF.height * HUT.width) / ROOF.width), 'cream', [0, HUT_TOP - 0.05, HUT_MIDDLE]),
    ...SIDES.map((side) => roofSide(side, { length: length + 0.15, depth: ROOF.depth, thickness: ROOF.thickness, lift: 0.08, slot: color })),
    ...(crown === 'snow'
      ? SIDES.map((side) => roofSide(side, { length: length - 0.1, depth: ROOF.depth - 0.25, thickness: 0.24, lift: 0.24, slot: 'white' }))
      : []),
  ];
}

const catchesBoard = (): Part[] =>
  placeParts(
    [
      part(box(2.1, 1.5, 0.16, 0.06, 1), 'wood'),
      part(box(1.86, 1.26, 0.1, 0.03, 1), 'sand', [0, 0, 0.07], { flat: true }),
      ...(
        [
          [-0.6, 0.28, 'teal', 0.12],
          [0.05, 0.3, 'coral', -0.08],
          [0.64, 0.26, 'purple', 0.1],
          [-0.55, -0.3, 'yellow', -0.1],
          [0.1, -0.29, 'blue', 0.07],
        ] as const
      ).flatMap(([x, y, slot, angle]) => [
        part(box(0.54, 0.46, 0.05, 0.02, 1), 'white', [x, y, 0.13], { rotation: [0, 0, angle], flat: true }),
        ...flatFish(0.32, slot, [x - 0.05, y - 0.02, 0.17], angle),
        part(blob(0.05, 0), 'red', [x, y + 0.19, 0.18], { flat: true }),
      ]),
    ],
    placement([0.8, HUT.deck + 0.88, HUT_FRONT + 0.62], [-0.38, 0, 0]),
  );

const door = (): Part[] => [
  part(box(0.95, 1.65, 0.16, 0.08, 1), 'coral', [-1.15, HUT.deck + 0.82, HUT_FRONT + 0.04]),
  part(tube(0.24, 0.24, 0.1, 18), 'white', [-1.15, HUT.deck + 1.2, HUT_FRONT + 0.12], TURNED_TO_FRONT),
  part(tube(0.17, 0.17, 0.1, 18), 'window', [-1.15, HUT.deck + 1.2, HUT_FRONT + 0.15], { ...TURNED_TO_FRONT, flat: true }),
  part(blob(0.07, 1), 'yellow', [-0.82, HUT.deck + 0.72, HUT_FRONT + 0.17]),
];

function lifeRing([x, y, z]: Triple): Part[] {
  return [
    part(ring(0.3, 0.1), 'white', [x, y, z]),
    ...Array.from({ length: 4 }, (_, index) => {
      const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
      return part(tube(0.125, 0.125, 0.18, 8), 'red', [x + Math.cos(angle) * 0.3, y + Math.sin(angle) * 0.3, z], { rotation: [0, 0, angle], flat: true });
    }),
  ];
}

function floatsUnderRoof(): Part[] {
  const slope = ROOF.height / (ROOF.width / 2);
  return SIDES.flatMap((side) =>
    [0.7, 1.55].map((x, index) =>
      part(blob(0.18, 2), (['yellow', 'red'] as const)[index], [side * x, HUT_TOP + ROOF.height - x * slope - 0.18, HUT_FRONT + 0.42]),
    ),
  );
}

const tackle = (): Part[] => [
  part(tube(0.3, 0.26, 0.62, 16), 'blue', [-1.8, HUT.deck + 0.31, HUT_FRONT + 0.6]),
  ...([-0.1, 0.12] as const).map((lean, index) =>
    part(tube(0.03, 0.05, 1.5, 8), index ? 'coral' : 'butter', [-1.8 + lean, HUT.deck + 1, HUT_FRONT + 0.55], { rotation: [0.1, 0, -lean * 1.6] }),
  ),
];

/**
 * The small shop for who fishes: a wooden hut with a fish on the roof, floats along the edge of the roof and the board of the catches in front.
 */
export const fishingShop: ShapeBuilder = ({ color = 'teal', crown }) => {
  const boardWidth = HUT.width / FRONT_BOARDS;
  return [
    part(box(4.3, HUT.deck, 4, 0.06, 1), 'wood', [0, HUT.deck / 2, 0]),
    part(box(HUT.width, HUT.height, HUT.depth, 0.1, 1), 'butter', [0, HUT.deck + HUT.height / 2, HUT_MIDDLE]),
    ...Array.from({ length: FRONT_BOARDS }, (_, index) =>
      part(box(boardWidth - 0.05, HUT.height - 0.1, 0.1, 0.04, 1), index % 2 ? 'cream' : 'butter', [(index + 0.5) * boardWidth - HUT.width / 2, HUT.deck + HUT.height / 2, HUT_FRONT], { flat: true }),
    ),
    ...roof(color, crown),
    ...roofFish(crown),
    ...door(),
    ...catchesBoard(),
    ...lifeRing([0, HUT_TOP + 0.42, HUT_FRONT + 0.1]),
    ...floatsUnderRoof(),
    ...tackle(),
  ];
};
