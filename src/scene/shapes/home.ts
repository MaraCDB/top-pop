import { CircleGeometry, PlaneGeometry, Shape, ShapeGeometry, Vector2, type BufferGeometry } from 'three';
import type { PictureName } from '../../core/names';
import { repairPicture } from '../../core/pictures';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, extrude, frame, mat, part, placement, placeParts, SIDES, slab, star, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder } from '../kit';
import { cityFromAbove, shopTelevision } from './video-shop';

const STEPS = 10;
const STAIRS = { width: 1.7, height: 5, front: 1.9, back: -2.5 };
const RAIL = { x: -0.92, height: 1.15, postEvery: 3 };
const CLOTHES: SlotName[] = ['coral', 'yellow', 'teal-light', 'pink'];

const arrowDown = (size: number, depth: number): BufferGeometry =>
  extrude(
    new Shape(
      [
        [-0.18, 0.5],
        [0.18, 0.5],
        [0.18, 0],
        [0.45, 0],
        [0, -0.5],
        [-0.45, 0],
        [-0.18, 0],
      ].map(([x, y]) => new Vector2(x * size, y * size)),
    ),
    depth,
  );

const knob = (radius: number): BufferGeometry => blob(radius, 1);

const wardrobeDoor = (): Part[] => [
  part(slab(1.36, 2.6, 0.14, 0.12), 'butter', [0.68, 0, 0]),
  part(box(0.92, 1.05, 0.08, 0.04, 1), 'orange', [0.68, 0.6, 0.07], { flat: true }),
  part(box(0.92, 1.05, 0.08, 0.04, 1), 'orange', [0.68, -0.6, 0.07], { flat: true }),
  part(knob(0.1), 'ink', [1.2, 0, 0.12], { flat: true }),
];

const hangingShirt = (slot: SlotName): Part[] => [
  part(box(0.24, 1, 0.24, 0.08, 1), slot, [0, -0.62, 0]),
  part(box(0.16, 0.5, 0.42, 0.07, 1), slot, [0, -0.36, 0], { flat: true }),
  part(tube(0.025, 0.025, 0.16, 6), 'white', [0, -0.05, 0], { flat: true }),
];

export const wardrobe: ShapeBuilder = () => [
  ...SIDES.map((side) => part(knob(0.2), 'ink', [side * 1.25, 0.15, 0.4], { flat: true })),
  part(box(3, 3.55, 1.2, 0.12), 'wood', [0, 2.02, 0]),
  part(box(3.36, 0.3, 1.45, 0.1), 'orange', [0, 3.9, 0]),
  part(star(0.3, 0.12), 'yellow', [0, 3.9, 0.76]),
  part(box(2.76, 0.52, 0.16, 0.08), 'butter', [0, 0.62, 0.62]),
  ...SIDES.map((side) => part(knob(0.1), 'ink', [side * 0.7, 0.62, 0.74], { flat: true })),
  part(box(1.36, 2.6, 0.06, 0.02, 1), 'ink', [-0.7, 2.32, 0.61], { flat: true }),
  part(tube(0.04, 0.04, 1.3, 8), 'sand', [-0.7, 3.36, 0.72], { rotation: [0, 0, Math.PI / 2], flat: true }),
  ...CLOTHES.flatMap((slot, index) => placeParts(hangingShirt(slot), placement([-1.16 + index * 0.31, 3.32, 0.74]))),
  ...placeParts([part(blob(0.2, 2), 'red', [0, 0, 0]), part(blob(0.2, 2), 'red', [0.36, 0, 0.04])], placement([-0.9, 1.2, 0.74], [0, 0, 0], [1, 0.7, 1])),
  ...placeParts(wardrobeDoor(), placement([1.4, 2.32, 0.68], [0, 0, 0], [-1, 1, 1])),
  ...placeParts(wardrobeDoor(), placement([-1.42, 2.32, 0.66], [0, -1.9, 0])),
];

const SCREEN_DOTS = 14;
const CITY_ON_SCREEN = placement([-0.24, 2.05, 0.61], [0, 0, 0], [0.32, 0.32, 0.6]);

const dots = (): Part[] =>
  Array.from({ length: SCREEN_DOTS }, (_, index) =>
    part(tube(0.05, 0.05, 0.03, 6), index % 2 ? 'white' : 'ink', [-0.72 + ((index * 0.37) % 0.98), 1.68 + ((index * 0.23) % 0.76), 0.62], {
      ...TURNED_TO_FRONT,
      flat: true,
    }),
  );

const thinPanel: typeof slab = (width, height, depth, radius) => mat(width, height, radius).rotateX(Math.PI / 2).translate(0, 0, depth / 2);

const homeTelevision = (picture: Part[], panel = slab): Part[] => [
  ...SIDES.map((side) => part(tube(0.09, 0.06, 0.36, 8), 'ink', [side * 1.05, 0.18, 0.25], { flat: true })),
  part(box(2.7, 0.85, 1.15, 0.12), 'wood', [0, 0.76, 0]),
  ...SIDES.flatMap((side) => [
    part(panel(1.18, 0.55, 0.1, 0.08), 'orange', [side * 0.63, 0.76, 0.58], { flat: true }),
    part(knob(0.08), 'ink', [side * 0.63, 0.76, 0.66], { flat: true }),
  ]),
  part(box(2.3, 1.7, 1, 0.24), 'coral', [0, 2.05, 0]),
  part(panel(1.6, 1.32, 0.12, 0.26), 'ink', [-0.24, 2.05, 0.5], { flat: true }),
  part(panel(1.36, 1.08, 0.12, 0.24), 'screen', [-0.24, 2.05, 0.55], { flat: true }),
  ...picture,
  ...[2.45, 2.05].map((y) => part(tube(0.13, 0.13, 0.14, 14), 'yellow', [0.84, y, 0.54], TURNED_TO_FRONT)),
  ...[0, 1, 2].map((index) => part(box(0.3, 0.05, 0.05, 0.02, 1), 'ink', [0.84, 1.72 - index * 0.13, 0.52], { flat: true })),
  part(ball(0.2), 'ink', [0, 2.95, 0], { flat: true }),
  ...SIDES.flatMap((side) => [
    part(tube(0.035, 0.035, 1.05, 8), 'white', [side * 0.36, 3.37, 0], { rotation: [0, 0, side * -0.75] }),
    part(knob(0.09), 'coral', [side * 0.72, 3.76, 0]),
  ]),
];

export const tvSet: ShapeBuilder = ({ variant }) => {
  if (variant === 'home-city-view') return homeTelevision(placeParts(cityFromAbove(), CITY_ON_SCREEN), thinPanel);
  return variant ? shopTelevision(variant) : homeTelevision(dots());
};

export const houseDoor: ShapeBuilder = () =>
  placeParts(
    [
      part(slab(2.3, 3.7, 0.22, 0.2), 'white', [0, 1.85, 0]),
      part(slab(1.84, 3.42, 0.2, 0.14), 'teal', [0, 1.75, 0.08]),
      part(slab(1.2, 1.1, 0.08, 0.5), 'white', [0, 2.55, 0.18], { flat: true }),
      part(slab(0.98, 0.88, 0.08, 0.42), 'window', [0, 2.55, 0.21], { flat: true }),
      part(box(0.08, 0.9, 0.06, 0.02, 1), 'white', [0, 2.55, 0.26], { flat: true }),
      part(slab(1.2, 0.9, 0.08, 0.12), 'teal-light', [0, 0.95, 0.18], { flat: true }),
      part(ball(0.13), 'yellow', [0.66, 1.65, 0.26]),
      part(box(1.9, 0.06, 0.8, 0.02, 1), 'coral', [0, 0.05, 0.75], { flat: true }),
      part(box(1.5, 0.06, 0.45, 0.02, 1), 'yellow', [0, 0.07, 0.75], { flat: true }),
    ],
    placement([0, 0, -0.6]),
  );

const laptopLid = (): Part[] => [
  part(slab(1.2, 0.8, 0.07, 0.08), 'white', [0, 0.4, 0]),
  part(box(1.04, 0.64, 0.03, 0.01, 1), 'screen', [0, 0.4, 0.045], { flat: true }),
];

export const desk: ShapeBuilder = () =>
  placeParts(
    [
      ...SIDES.flatMap((side) => [0.04, 0.68].map((z) => part(tube(0.08, 0.06, 1.05, 8), 'wood', [side * 0.98, 0.525, z]))),
      part(box(2.3, 0.16, 0.9, 0.06), 'orange', [0, 1.11, 0.36]),
      part(box(0.7, 0.44, 0.72, 0.06), 'butter', [0.6, 0.81, 0.36]),
      part(knob(0.08), 'ink', [0.6, 0.81, 0.76], { flat: true }),
      part(box(1.2, 0.07, 0.6, 0.03, 1), 'white', [-0.25, 1.22, 0.46]),
      part(box(0.96, 0.02, 0.3, 0.01, 1), 'ink', [-0.25, 1.26, 0.44], { flat: true }),
      ...placeParts(laptopLid(), placement([-0.25, 1.24, 0.19], [-0.22, 0, 0])),
    ],
    placement([0, 0, -0.6]),
  );

const PICTURE_LAYER = 0.01;
const PICTURE_SCALE = 2.1;
const STREET = -0.35;
const PINES = [
  { x: -0.27, height: 0.34 },
  { x: -0.06, height: 0.42 },
  { x: 0.17, height: 0.3 },
];
const BUILDINGS: { x: number; width: number; height: number; wall: SlotName; roof: SlotName }[] = [
  { x: -0.29, width: 0.22, height: 0.34, wall: 'teal', roof: 'red' },
  { x: -0.03, width: 0.24, height: 0.46, wall: 'coral', roof: 'purple-dark' },
  { x: 0.27, width: 0.28, height: 0.28, wall: 'purple', roof: 'orange' },
];

const painted = (geometry: BufferGeometry, slot: SlotName, x: number, y: number, layer: number): Part =>
  part(geometry, slot, [x, y, layer * PICTURE_LAYER], { flat: true });

const rectangle = (width: number, height: number, slot: SlotName, x: number, y: number, layer: number): Part =>
  painted(new PlaneGeometry(width, height), slot, x, y, layer);

const disc = (radius: number, slot: SlotName, x: number, y: number, layer: number, arc = Math.PI * 2): Part =>
  painted(new CircleGeometry(radius, 16, 0, arc), slot, x, y, layer);

const triangle = (width: number, height: number, slot: SlotName, x: number, base: number, layer: number): Part =>
  painted(new ShapeGeometry(new Shape([new Vector2(-width / 2, 0), new Vector2(width / 2, 0), new Vector2(0, height)])), slot, x, base, layer);

const canvasOf = (slot: SlotName): Part => rectangle(0.94, 0.74, slot, 0, 0, 0);

const PICTURES: Record<PictureName, () => Part[]> = {
  wood: () => [
    canvasOf('glass'),
    disc(0.08, 'yellow', 0.31, 0.21, 1),
    rectangle(0.94, 0.22, 'green', 0, -0.26, 2),
    ...PINES.flatMap(({ x, height }) => [
      rectangle(0.05, 0.12, 'wood', x, -0.18, 3),
      triangle(height * 0.6, height * 0.7, 'teal-dark', x, -0.14, 4),
      triangle(height * 0.46, height * 0.65, 'teal', x, -0.14 + height * 0.35, 5),
    ]),
  ],
  beach: () => [
    canvasOf('glass'),
    disc(0.08, 'yellow', -0.27, 0.21, 1),
    rectangle(0.94, 0.24, 'blue', 0, -0.06, 1),
    rectangle(0.14, 0.02, 'white', -0.2, -0.03, 2),
    rectangle(0.14, 0.02, 'white', -0.02, -0.11, 2),
    rectangle(0.94, 0.2, 'sand', 0, -0.27, 3),
    rectangle(0.025, 0.32, 'wood', 0.18, -0.12, 4),
    disc(0.2, 'coral', 0.18, 0.02, 5, Math.PI),
    triangle(0.12, 0.2, 'white', 0.18, 0.02, 6),
  ],
  city: () => [
    canvasOf('butter'),
    disc(0.07, 'orange', 0.26, 0.2, 1),
    ...BUILDINGS.flatMap(({ x, width, height, wall, roof }) => [
      rectangle(width, height, wall, x, STREET + height / 2, 2),
      triangle(width + 0.04, 0.12, roof, x, STREET + height, 3),
      ...SIDES.flatMap((side) => [0.09, 0.2].map((rise) => rectangle(0.05, 0.06, 'white', x + side * width * 0.22, STREET + rise, 3))),
    ]),
  ],
};

export const pictureFrame: ShapeBuilder = ({ variant }) =>
  placeParts(
    [
      part(frame({ width: 1.08, height: 0.88, radius: 0.1 }, { width: 0.9, height: 0.7, radius: 0.04 }, 0.12), 'wood'),
      ...PICTURES[repairPicture(variant)](),
    ],
    placement([0, 7, -2.3],[0, 0, 0], [PICTURE_SCALE, PICTURE_SCALE, PICTURE_SCALE]),
  );

export const staircase: ShapeBuilder = () => {
  const depth = (STAIRS.front - STAIRS.back) / STEPS;
  const rise = STAIRS.height / STEPS;
  const slope = Math.atan2(STAIRS.front - STAIRS.back, STAIRS.height);
  const middle = (STAIRS.front + STAIRS.back) / 2;
  const heightAt = (z: number) => ((STAIRS.front - z) / (STAIRS.front - STAIRS.back)) * STAIRS.height;
  const posts = Array.from({ length: Math.ceil(STEPS / RAIL.postEvery) }, (_, index) => STAIRS.front - depth * (index * RAIL.postEvery + 0.5));
  return [
    ...Array.from({ length: STEPS }, (_, index) => {
      const top = rise * (index + 1);
      const z = STAIRS.front - depth * (index + 0.5);
      return [
        part(box(STAIRS.width, top - 0.1, depth, 0.03, 1), index % 2 ? 'cream' : 'butter', [0, (top - 0.1) / 2, z], { flat: true }),
        part(box(STAIRS.width + 0.1, 0.14, depth + 0.08, 0.05, 1), 'coral', [0, top - 0.07, z + 0.03]),
      ];
    }).flat(),
    part(box(STAIRS.width + 0.04, STAIRS.height - 0.3, 0.12, 0.03, 1), 'butter', [0, STAIRS.height / 2 - 0.1, STAIRS.back + 0.06]),
    ...posts.map((z) => part(tube(0.07, 0.07, RAIL.height, 8), 'white', [RAIL.x, heightAt(z) + RAIL.height / 2, z])),
    part(tube(0.11, 0.11, Math.hypot(STAIRS.height, STAIRS.front - STAIRS.back) - 0.3, 10), 'teal', [RAIL.x, STAIRS.height / 2 + RAIL.height + 0.1, middle], {
      rotation: [-slope, 0, 0],
    }),
  ];
};

export const stairsDown: ShapeBuilder = () => [
  part(mat(1.5, 1.5, 0.25), 'coral', [0, 0.03, 1.55], { flat: true }),
  part(arrowDown(1.05, 0.04).rotateX(-Math.PI / 2), 'yellow', [0, 0.05, 1.55], { flat: true }),
  ...SIDES.map((side) => part(tube(0.06, 0.06, 1, 8), 'wood', [side * 0.45, 0.5, -0.5])),
  part(slab(1.5, 1.4, 0.16, 0.3), 'white', [0, 1.6, -0.45]),
  part(arrowDown(1.05, 0.1), 'coral', [0, 1.6, -0.35], { flat: true }),
];
