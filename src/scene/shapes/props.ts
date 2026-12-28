import { Shape } from 'three';
import type { SlotName } from '../../core/sheets';
import { CARPET_THICKNESS } from '../ground';
import {
  ball,
  box,
  extrude,
  gable,
  mat,
  part,
  placement,
  placeParts,
  ring,
  selectGroup,
  SIDES,
  slab,
  star,
  tube,
  TURNED_TO_FRONT,
  type Part,
  type ShapeBuilder,
  type Triple,
} from '../kit';

export const WINDMILL_HUB: Triple = [0, 9, 0.6];

export const ROLL_RADIUS = 2.6;
export const ROLL_CENTRE = ROLL_RADIUS - CARPET_THICKNESS;
const ROLL_TOP = ROLL_CENTRE + ROLL_RADIUS;
export const ROLL_LENGTH = 32;
const ROAD_WIDTH = 5.4;
const PARKING_LINES = 6;
const FLAG_SLOTS: SlotName[] = ['coral', 'yellow', 'teal', 'purple', 'white'];
const SPOON_TILT = 0.22;

export const windmill: ShapeBuilder = ({ color = 'white', variant }) => {
  const [hubX, hubY, hubZ] = WINDMILL_HUB;
  return selectGroup(
    {
      mast: () => [part(tube(0.25, 0.5, 9, 16), 'white', [0, 4.5, 0])],
      blades: () => [
        part(ball(0.45), 'white', WINDMILL_HUB),
        ...[0, 1, 2].map((index) => {
          const angle = (index * Math.PI * 2) / 3;
          return part(box(0.5, 4, 0.16, 0.08), color, [hubX + Math.sin(angle) * 2.1, hubY + Math.cos(angle) * 2.1, hubZ], {
            rotation: [0, 0, -angle],
          });
        }),
      ],
    },
    variant,
  );
};

export const basketballCourt: ShapeBuilder = ({ color = 'orange' }) => {
  const layers: [number, number, number, SlotName, number][] = [
    [9, 6, 0.4, color, 0.04],
    [8.2, 5.2, 0.3, 'white', 0.07],
    [7.9, 4.9, 0.2, color, 0.1],
    [0.15, 4.9, 0.01, 'white', 0.13],
  ];
  return [
    ...layers.map(([width, depth, radius, slot, y]) => part(mat(width, depth, radius), slot, [0, y, 0], { flat: true })),
    ...SIDES.flatMap((side) => [
      part(tube(0.1, 0.12, 2.6, 10), 'ink', [side * 4.2, 1.3, 0]),
      part(box(0.2, 1.1, 1.6, 0.08), 'white', [side * 4, 2.7, 0]),
      part(ring(0.35, 0.06), 'red', [side * 3.6, 2.3, 0], TURNED_TO_FRONT),
    ]),
  ];
};

export const square: ShapeBuilder = ({ color = 'sand' }) => [
  part(mat(6, 4, 0.6), 'kerb', [0, 0.04, 0], { flat: true }),
  part(mat(5.4, 3.4, 0.4), color, [0, 0.08, 0], { flat: true }),
];

export const footpath: ShapeBuilder = ({ color = 'sand' }) => [part(mat(2.2, 4.4, 0.6), color, [0, 0.02, 0], { flat: true })];

export const carPark: ShapeBuilder = ({ color = 'asphalt' }) => [
  part(mat(13, 5.2, 0.8), color, [0, 0.04, 0], { flat: true }),
  ...Array.from({ length: PARKING_LINES }, (_, index) =>
    part(mat(0.16, 4, 0.05), 'white', [(index - (PARKING_LINES - 1) / 2) * 2.2, 0.08, 0.2], { flat: true }),
  ),
];

export const noticeBoard: ShapeBuilder = ({ color = 'red' }) => {
  const notes: [SlotName, number, number, number][] = [
    ['white', -0.62, 1.62, 0.08],
    ['yellow', -0.1, 1.48, -0.1],
    ['coral', 0.4, 1.66, 0.12],
    ['teal-light', 0.68, 1.28, -0.06],
    ['white', -0.5, 1.16, -0.05],
  ];
  return [
    ...SIDES.map((side) => part(tube(0.09, 0.11, 2.2, 10), 'wood', [side * 1, 1.1, -0.05])),
    part(slab(2.2, 1.3, 0.2, 0.12), 'wood', [0, 1.42, 0.05]),
    part(slab(1.94, 1.04, 0.1, 0.06), 'cream', [0, 1.42, 0.13]),
    ...notes.map(([slot, x, y, turn]) => part(box(0.36, 0.4, 0.05, 0.02, 1), slot, [x, y, 0.2], { rotation: [0, 0, turn], flat: true })),
    part(gable(2.4, 0.78, 0.5), color, [0, 2.12, 0]),
  ];
};

function rolledCarpet(): Part[] {
  const rollTube = (radius: number, length: number, slot: SlotName, flat: boolean) =>
    part(tube(radius, radius, length, 36), slot, [0, ROLL_CENTRE, 0], { ...TURNED_TO_FRONT, flat });
  return [
    rollTube(ROLL_RADIUS, ROLL_LENGTH, 'grass', false),
    rollTube(ROLL_RADIUS + 0.04, ROAD_WIDTH + 0.9, 'kerb', true),
    rollTube(ROLL_RADIUS + 0.08, ROAD_WIDTH, 'asphalt', true),
    ...SIDES.flatMap((side) =>
      [2, 1.35, 0.7].map((radius) => part(ring(radius, 0.12), 'grass-dark', [0, ROLL_CENTRE, (side * ROLL_LENGTH) / 2])),
    ),
  ];
}

function ribbon(slot: SlotName): Part[] {
  const knotHeight = ROLL_TOP + 0.3;
  return [
    ...[-10, 0, 10].map((z) => part(tube(ROLL_RADIUS + 0.15, ROLL_RADIUS + 0.15, 1, 36), slot, [0, ROLL_CENTRE, z], TURNED_TO_FRONT)),
    part(ball(0.4), slot, [0, knotHeight, 0]),
    ...SIDES.map((side) =>
      part(ring(0.6, 0.2), slot, [0, knotHeight + 0.3, side * 0.85], { rotation: [side * -0.35, Math.PI / 2, 0], scale: [1.3, 0.8, 1] }),
    ),
  ];
}

function padlock(): Part[] {
  const [centre, front] = [ROLL_TOP + 1.2, 2.5];
  return [
    part(ring(0.75, 0.2, Math.PI), 'white', [0, centre + 0.6, front]),
    part(box(2.2, 1.8, 0.8, 0.25), 'yellow', [0, centre - 0.2, front]),
    part(tube(0.25, 0.25, 0.3), 'ink', [0, centre - 0.15, front + 0.36], TURNED_TO_FRONT),
  ];
}

export const roll: ShapeBuilder = ({ color = 'red', variant }) =>
  selectGroup({ carpet: rolledCarpet, ribbon: () => ribbon(color), lock: padlock }, variant);

function flag(slot: SlotName, position: Triple, turn = 0): Part {
  const cloth = new Shape().moveTo(-0.2, 0.04).lineTo(0.2, 0.04).lineTo(0, -0.42);
  return part(extrude(cloth, 0.06), slot, position, { rotation: [0, 0, turn] });
}

/**
 * Hangs a string of coloured flags between two points at the same depth; `sag` is how much its middle hangs below the straight line.
 */
export function bunting([startX, startY]: [number, number], [endX, endY]: [number, number], depth: number, count: number, sag: number): Part[] {
  return Array.from({ length: count }, (_, index) => {
    const share = (index + 0.5) / count;
    const slope = Math.atan2(endY - startY, endX - startX) - ((1 - share * 2) * sag * 4) / Math.hypot(endX - startX, endY - startY);
    const height = startY + (endY - startY) * share - sag * 4 * share * (1 - share);
    return flag(FLAG_SLOTS[index % FLAG_SLOTS.length], [startX + (endX - startX) * share, height, depth], slope);
  });
}

export const purpleJar: ShapeBuilder = () => [
  part(tube(0.5, 0.46, 0.86, 24), 'purple', [0, 0.43, 0]),
  part(tube(0.36, 0.5, 0.16, 24), 'purple-dark', [0, 0.92, 0]),
  part(tube(0.44, 0.44, 0.26, 24), 'yellow', [0, 1.1, 0]),
  part(slab(0.62, 0.5, 0.1, 0.12), 'cream', [0, 0.45, 0.47]),
  part(star(0.2, 0.06), 'coral', [0, 0.44, 0.55], { flat: true }),
];

export const purpleSpoon: ShapeBuilder = () => [
  ...placeParts(
    [
      part(tube(0.13, 0.17, 1.7, 12), 'purple', [0, 0.85, 0]),
      part(ball(0.6), 'purple', [0, 2.2, 0], { scale: [0.9, 1.2, 0.35] }),
      part(ball(0.42), 'pink', [0, 2.22, 0.15], { scale: [0.9, 1.2, 0.3], flat: true }),
    ],
    placement([0, 0, 0], [0, 0, -SPOON_TILT]),
  ),
  ...(
    [
      [0, 0.1, 0.34],
      [-0.75, 0.35, 0.2],
      [-1.2, -0.05, 0.14],
    ] as const
  ).map(([x, z, radius]) => part(tube(radius, radius, 0.05, 18), 'purple', [x, 0.12, z], { flat: true })),
];

export const buntingBox: ShapeBuilder = () => [
  part(box(1.7, 0.95, 1.1, 0.1), 'orange', [0, 0.475, 0]),
  part(box(1.45, 0.08, 0.85, 0.03, 1), 'ink', [0, 0.95, 0], { flat: true }),
  part(box(1.7, 0.9, 0.1, 0.04), 'orange', [0, 1.3, -0.62], { rotation: [-0.35, 0, 0] }),
  ...([-0.45, 0, 0.45] as const).map((x, index) => part(ball(0.3), FLAG_SLOTS[index + 1], [x, 1, 0.05])),
  ...bunting([-1, 1.05], [1, 1.05], 0.62, 5, 0.22),
];
