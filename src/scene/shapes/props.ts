import type { SlotName } from '../../core/sheets';
import { CARPET_THICKNESS } from '../ground';
import { ball, box, gable, mat, part, ring, selectGroup, SIDES, slab, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder, type Triple } from '../kit';

export const WINDMILL_HUB: Triple = [0, 9, 0.6];

export const ROLL_RADIUS = 2.6;
export const ROLL_CENTRE = ROLL_RADIUS - CARPET_THICKNESS;
const ROLL_TOP = ROLL_CENTRE + ROLL_RADIUS;
export const ROLL_LENGTH = 32;
const ROAD_WIDTH = 5.4;
const PARKING_LINES = 6;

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
