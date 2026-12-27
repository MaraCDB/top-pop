import type { SlotName } from '../../core/sheets';
import { ball, box, cone, gable, lettering, part, placement, placeParts, SIDES, signBoard, tube, type Part, type ShapeBuilder } from '../kit';
import { LIGHT_SLOTS } from '../../core/look';
import type { HOUSE_VARIANTS } from '../../core/names';

interface HouseStyle {
  width: number;
  wall: SlotName;
  roof: SlotName;
  awning?: boolean;
}

interface HouseBody {
  width: number;
  depth: number;
  height: number;
  doorWidth: number;
  wall: SlotName;
  roof: SlotName;
}

type HouseVariant = (typeof HOUSE_VARIANTS)[number];

export const HOUSE_STYLES: Record<HouseVariant, HouseStyle> = {
  plain: { width: 5.4, wall: 'white', roof: 'red' },
  school: { width: 7, wall: 'butter', roof: 'red' },
  pizzeria: { width: 5.4, wall: 'cream', roof: 'red', awning: true },
  newsstand: { width: 5.4, wall: 'butter', roof: 'blue', awning: true },
  bakery: { width: 5.4, wall: 'cream', roof: 'red' },
  'flower-shop': { width: 4.8, wall: 'white', roof: 'green' },
};

const FRIEND_WALLS: Partial<Record<SlotName, SlotName>> = { red: 'butter', blue: 'cream' };
const FRIEND_HOUSE = { width: 4.4, depth: 3.4, height: 2.5, doorWidth: 1.1 };
const WINDOW_OFFSET = 1.4;
const AWNING_STRIPES = 6;

function houseBody({ width, depth, height, doorWidth, wall, roof }: HouseBody): Part[] {
  const front = depth / 2;
  return [
    part(box(width, height, depth, 0.2), wall, [0, height / 2, 0]),
    part(gable(width + 1.2, depth + 1, width * 0.42), roof, [0, height - 0.1, 0]),
    part(box(0.8, 1.7, 0.8, 0.1), 'white', [width * 0.27, height + width * 0.3, -0.6]),
    part(box(doorWidth, 1.7, 0.25, 0.1), roof, [0, 0.85, front]),
    part(ball(0.1), 'yellow', [0.38, 0.85, front + 0.16]),
  ];
}

function awning(width: number, front: number, roof: SlotName): Part[] {
  const stripe = width / AWNING_STRIPES;
  return Array.from({ length: AWNING_STRIPES }, (_, index) =>
    part(box(stripe, 0.16, 1.1, 0.06, 1), index % 2 ? 'white' : roof, [(index + 0.5) * stripe - width / 2, 1.95, front + 0.5], {
      rotation: [0.35, 0, 0],
    }),
  );
}

export const house: ShapeBuilder = ({ color, label, variant = 'plain' }) => {
  const style = HOUSE_STYLES[variant as HouseVariant] ?? HOUSE_STYLES.plain;
  const { width, wall } = style;
  const roof = color ?? style.roof;
  const depth = 4;
  const height = 3;
  const front = depth / 2;
  return [
    ...houseBody({ width, depth, height, doorWidth: 1.2, wall, roof }),
    ...SIDES.flatMap((side) => [
      part(box(1.25, 1.1, 0.2, 0.1), 'white', [side * width * 0.31, 1.15, front]),
      part(box(0.95, 0.8, 0.2, 0.08), 'window', [side * width * 0.31, 1.15, front + 0.06]),
    ]),
    ...(style.awning ? awning(width, front, roof) : []),
    ...signBoard(label, { width: width * 0.94, height: 1.15, position: [0, height - 0.25, front + 0.95], tilt: 0.35, slot: 'sign' }),
  ];
};

function mailbox(label: string | undefined): Part[] {
  const name = label ? [lettering({ text: label, width: 1.05, height: 0.42 }, 1.05, 0.42, 0.22)] : [];
  return [
    part(tube(0.07, 0.07, 0.5, 10), 'wood', [1.75, 0.25, 1.8]),
    ...placeParts(
      [
        part(box(1.2, 0.55, 0.3, 0.12), 'yellow'),
        part(box(1.08, 0.43, 0.08, 0.03, 1), 'white', [0, 0, 0.16]),
        part(box(0.08, 0.4, 0.12, 0.03, 1), 'coral', [0.63, 0.2, 0]),
        ...name,
      ],
      placement([1.75, 0.62, 1.8], [-0.35, 0, 0]),
    ),
  ];
}

export const friendHouse: ShapeBuilder = ({ color, label, variant }) => {
  const roof = color && !LIGHT_SLOTS.includes(color) ? color : 'red';
  const isLivedIn = variant === 'lived-in';
  const front = FRIEND_HOUSE.depth / 2;
  const shutterOffset = isLivedIn ? 0.565 : 0.15;
  const shutterFront = front + (isLivedIn ? 0.06 : 0.12);
  return [
    ...houseBody({ ...FRIEND_HOUSE, wall: FRIEND_WALLS[roof] ?? 'white', roof }),
    ...SIDES.flatMap((side) => [
      part(box(0.85, 1.1, 0.2, 0.1), 'white', [side * WINDOW_OFFSET, 1.15, front]),
      ...(isLivedIn ? [part(box(0.6, 0.8, 0.2, 0.08), 'window', [side * WINDOW_OFFSET, 1.15, front + 0.06])] : []),
      ...SIDES.map((leaf) => part(box(0.28, 0.9, 0.12, 0.04, 1), roof, [side * WINDOW_OFFSET + leaf * shutterOffset, 1.15, shutterFront])),
    ]),
    ...mailbox(isLivedIn ? label : undefined),
  ];
};

export const tower: ShapeBuilder = ({ color: roof = 'green', label }) => {
  const legs = SIDES.flatMap((x) => SIDES.map((z) => part(tube(0.15, 0.2, 7.4, 10), 'wood', [x * 1.35, 3.7, z * 1.35])));
  const braces = SIDES.flatMap((side) => [
    part(box(0.16, 3.6, 0.12, 0.05, 1), 'wood', [0, 2.6, -1.35], { rotation: [0, 0, side * 0.8] }),
    part(box(0.12, 3.6, 0.16, 0.05, 1), 'wood', [side * 1.35, 2.6, 0], { rotation: [0.8, 0, 0] }),
    part(box(0.12, 3.6, 0.16, 0.05, 1), 'wood', [side * 1.35, 2.6, 0], { rotation: [-0.8, 0, 0] }),
  ]);
  const rails = [5.55, 6].flatMap((y) =>
    SIDES.flatMap((side) => [
      part(box(3, 0.14, 0.12, 0.05, 1), 'butter', [0, y, side * 1.5]),
      part(box(0.12, 0.14, 3, 0.05, 1), 'butter', [side * 1.5, y, 0]),
    ]),
  );
  const rungs = Array.from({ length: 8 }, (_, index) => part(box(0.8, 0.12, 0.12, 0.05, 1), 'butter', [0, 0.5 + index * 0.55, 1.72]));
  return [
    ...legs,
    ...braces,
    part(box(3.5, 0.3, 3.5, 0.12), 'wood', [0, 5, 0]),
    ...rails,
    ...SIDES.map((side) => part(box(0.12, 4.9, 0.12, 0.05, 1), 'wood', [side * 0.42, 2.45, 1.72])),
    ...rungs,
    part(cone(2.5, 1.7, 20), roof, [0, 8.15, 0]),
    part(ball(0.2), 'yellow', [0, 9.05, 0]),
    ...signBoard(label, { width: 3.4, height: 1, position: [0, 4.7, 1.95], tilt: 0.35, slot: 'sign-yellow' }),
  ];
};
