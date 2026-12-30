import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, box, cone, mat, part, placement, placeParts, ring, SIDES, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder, type Triple } from '../kit';
import { cityFromAbove } from './video-shop';

const CLOTH = { width: 6.6, height: 4.2, middle: 3.15 };
const POLE = { x: 3.55, height: 5.6 };
const FILM = { width: 6.3, height: 3.9, scale: 1.34 };
const CRATE_TOP = 1;
const CARPET = { width: 5.9, depth: 2.18 };
const CHAIR_ROWS = [
  { z: -0.56, size: 0.8, count: 6, step: 0.96, slot: 'yellow' },
  { z: 0.5, size: 1, count: 5, step: 1.16, slot: 'coral' },
] as const;

const lead = (points: Triple[], radius: number): Part =>
  part(new TubeGeometry(new CatmullRomCurve3(points.map((point) => new Vector3(...point))), points.length * 5, radius, 6), 'orange');

const poles = (): Part[] =>
  SIDES.flatMap((side) => [
    part(tube(0.28, 0.34, 0.24, 14), 'coral', [side * POLE.x, 0.12, 0]),
    part(tube(0.1, 0.1, POLE.height, 10), 'wood', [side * POLE.x, POLE.height / 2, 0]),
    part(ball(0.2), 'yellow', [side * POLE.x, POLE.height + 0.08, 0]),
  ]);

const foldedCloth = (): Part[] => [
  ...[0, 1, 2].map((fold) => part(box(4.6 - fold * 0.3, 0.2, 0.62 - fold * 0.08, 0.09), fold === 1 ? 'cream' : 'white', [0, 0.12 + fold * 0.19, 0])),
  ...SIDES.map((side) => part(box(0.14, 0.64, 0.68, 0.05, 1), 'coral', [side * 1.2, 0.32, 0])),
];

const hungCloth = (): Part[] => [
  part(box(CLOTH.width, CLOTH.height, 0.12, 0.05, 1), 'white', [0, CLOTH.middle, 0]),
  ...SIDES.flatMap((side) => [-1, 0, 1].map((row) => part(box(0.3, 0.16, 0.22, 0.04, 1), 'coral', [side * (CLOTH.width / 2 + 0.12), CLOTH.middle + row * 1.8, 0]))),
];

const film = (): Part[] =>
  placeParts(
    [
      part(mat(FILM.width, FILM.height, 0.12).rotateX(Math.PI / 2), 'screen', [0, 0, 0], { flat: true }),
      ...placeParts(cityFromAbove(), placement([0, 0, 0.01], [0, 0, 0], [FILM.scale, FILM.scale, 1])),
    ],
    placement([0, CLOTH.middle, 0.08]),
  );

/** The screen of the cinema on the beach: the cloth folded between its poles, `hung`, or `lit` with the city seen from above. */
export const screen: ShapeBuilder = ({ variant }) => {
  const isLit = variant === 'lit';
  return [...poles(), ...(isLit || variant === 'hung' ? hungCloth() : foldedCloth()), ...(isLit ? film() : [])];
};

const reel = (x: number): Part[] => [
  part(tube(0.36, 0.36, 0.14, 20), 'ink', [x, CRATE_TOP + 1.02, 0.05], TURNED_TO_FRONT),
  part(ring(0.34, 0.05), 'yellow', [x, CRATE_TOP + 1.02, 0.13], { flat: true }),
  part(tube(0.1, 0.1, 0.2, 10), 'white', [x, CRATE_TOP + 1.02, 0.07], { ...TURNED_TO_FRONT, flat: true }),
];

/** The film projector on its crate, with the lens towards the screen behind it: alone, `plugged` to its lead, or `on`. */
export const projector: ShapeBuilder = ({ variant }) => {
  const isOn = variant === 'on';
  return [
    part(box(1.2, 0.1, 0.86, 0.05, 1), 'butter', [0, CRATE_TOP - 0.05, 0]),
    part(box(1.06, CRATE_TOP - 0.08, 0.72, 0.04, 1), 'wood', [0, CRATE_TOP / 2 - 0.04, 0]),
    ...[0.3, 0.66].map((height) => part(box(1.1, 0.07, 0.76, 0.02, 1), 'cream', [0, height, 0])),
    part(box(0.86, 0.6, 0.5, 0.12), 'teal', [0, CRATE_TOP + 0.34, 0]),
    part(tube(0.12, 0.16, 0.26, 14), 'ink', [0, CRATE_TOP + 0.4, -0.34], TURNED_TO_FRONT),
    part(box(0.34, 0.16, 0.05, 0.03, 1), isOn ? 'lamp' : 'cream', [-0.16, CRATE_TOP + 0.38, 0.26], { flat: true }),
    part(tube(0.07, 0.07, 0.06, 10), isOn ? 'sign-yellow' : 'ink', [0.22, CRATE_TOP + 0.38, 0.27], { ...TURNED_TO_FRONT, flat: true }),
    ...[-0.38, 0.38].flatMap(reel),
    ...(isOn ? [part(cone(0.3, 0.5, 14), 'lamp', [0, CRATE_TOP + 0.42, -0.54], { rotation: [Math.PI / 2, 0, 0], flat: true })] : []),
    ...(isOn || variant === 'plugged'
      ? [lead([[0.38, CRATE_TOP + 0.2, 0.24], [0.52, CRATE_TOP + 0.02, 0.44], [0.42, 0.4, 0.52], [0.1, 0.07, 0.6], [-0.4, 0.07, 0.5]], 0.06)]
      : []),
  ];
};

const openChair = (slot: SlotName): Part[] => [
  part(box(0.74, 0.08, 0.62, 0.03, 1), slot, [0, 0.56, 0]),
  part(box(0.74, 0.44, 0.08, 0.03, 1), slot, [0, 1.04, 0.36]),
  ...SIDES.map((side) => part(box(0.07, 1.32, 0.08, 0.03, 1), 'wood', [side * 0.38, 0.62, 0.12], { rotation: [0.42, 0, 0] })),
];

const rowsOfChairs = (): Part[] =>
  CHAIR_ROWS.flatMap(({ z, size, count, step, slot }) =>
    Array.from({ length: count }, (_, index) => index).flatMap((index) =>
      placeParts(openChair(slot), placement([(index - (count - 1) / 2) * step, 0.03, z], [0, 0, 0], [size, size, size])),
    ),
  );

const stackOfChairs = (slot: SlotName): Part[] =>
  [0, 1, 2].flatMap((layer) => [
    part(box(0.8, 0.09, 1.2, 0.03, 1), slot, [0, 0.12 + layer * 0.22, 0], { rotation: [0, (layer - 1) * 0.08, 0] }),
    ...SIDES.map((side) => part(box(0.08, 0.1, 1.44, 0.03, 1), 'wood', [side * 0.36, 0.2 + layer * 0.22, 0], { rotation: [0, (layer - 1) * 0.08, 0] })),
  ]);

/** The chairs of the cinema on their carpet: folded in stacks, or open in `rows` towards the screen behind them, the small ones in front. */
export const cinemaChairs: ShapeBuilder = ({ variant }) => [
  part(box(CARPET.width, 0.05, CARPET.depth, 0.02, 1), 'purple', [0, 0.025, 0]),
  ...(variant === 'rows' ? rowsOfChairs() : [-2.1, -0.7, 0.7, 2.1].flatMap((x, index) => placeParts(stackOfChairs(index % 2 ? 'coral' : 'yellow'), placement([x, 0.03, 0])))),
];

/** A coloured lead wound on its reel, with the plug on the ground. */
export const extensionLead: ShapeBuilder = () => [
  ...SIDES.map((side) => part(tube(0.56, 0.56, 0.1, 22), 'yellow', [0, 0.6, side * 0.26], TURNED_TO_FRONT)),
  part(tube(0.2, 0.2, 0.62, 12), 'ink', [0, 0.6, 0], TURNED_TO_FRONT),
  ...[-0.14, 0, 0.14].map((z) => part(ring(0.38, 0.09), 'orange', [0, 0.6, z])),
  ...SIDES.map((side) => part(box(0.1, 0.16, 0.74, 0.04, 1), 'ink', [side * 0.42, 0.08, 0])),
  part(ring(0.24, 0.05, Math.PI), 'ink', [0, 1.12, 0]),
  lead([[0.36, 0.5, 0.36], [0.6, 0.1, 0.44], [0.5, 0.07, 0.72], [0, 0.07, 0.7], [-0.36, 0.07, 0.62]], 0.07),
  part(box(0.26, 0.16, 0.18, 0.04, 1), 'coral', [-0.5, 0.09, 0.6]),
];
