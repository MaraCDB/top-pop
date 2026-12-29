import { ConeGeometry, Path, Shape, type BufferGeometry } from 'three';
import type { SlotName } from '../../core/sheets';
import { ball, blob, box, cone, extrude, mat, part, placement, placeParts, ring, SIDES, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder } from '../kit';

const PIER = { length: 12, width: 4, planks: 12, top: 0.1, thickness: 0.2 };
const HULL = { halfLength: 2.7, halfWidth: 1.25, bottom: 0.45, height: 1, rim: 0.3 };
const HULL_FOOT = { length: 0.8, width: 0.7 };
const HULL_LEAN = { lift: 0.18, angle: -0.42 };
const BOW_RISE = 0.45;
const CANOPY = { radius: 1.7, height: 0.8, middle: 2.75, sides: 16 };
const CANOPY_TILT = 0.13;
const SNOW_LIFT = 0.012;

export const pier: ShapeBuilder = ({ color = 'wood' }) => {
  const step = PIER.length / PIER.planks;
  const middles = Array.from({ length: PIER.planks }, (_, index) => (index + 0.5) * step - PIER.length / 2);
  const height = PIER.top - PIER.thickness / 2;
  return [
    ...middles.map((x, index) => part(box(step - 0.08, PIER.thickness, PIER.width - 0.3, 0.05, 1), index % 3 === 1 ? 'sand' : 'butter', [x, height, 0])),
    ...SIDES.map((side) => part(box(PIER.length, 0.3, 0.22, 0.06, 1), color, [0, 0.1, side * (PIER.width / 2 - 0.08)])),
    ...[-5.7, -1.9, 1.9, 5.7].flatMap((x) =>
      SIDES.flatMap((side) => [
        part(tube(0.2, 0.2, 1, 10), color, [x, 0.3, side * PIER.width * 0.52]),
        part(tube(0.24, 0.24, 0.14, 10), 'white', [x, 0.85, side * PIER.width * 0.52]),
      ]),
    ),
  ];
};

function deckLine(scale: number): Shape {
  const [length, width] = [HULL.halfLength * scale, HULL.halfWidth * scale];
  return new Shape()
    .moveTo(length, 0)
    .quadraticCurveTo(length * 0.55, width, 0, width)
    .lineTo(-length * 0.85, width * 0.8)
    .quadraticCurveTo(-length, width * 0.75, -length, width * 0.5)
    .lineTo(-length, -width * 0.5)
    .quadraticCurveTo(-length, -width * 0.75, -length * 0.85, -width * 0.8)
    .lineTo(0, -width)
    .quadraticCurveTo(length * 0.55, -width, length, 0);
}

function shapeHull(geometry: BufferGeometry, bottom: number): BufferGeometry {
  const lying = geometry.rotateX(-Math.PI / 2);
  const positions = lying.getAttribute('position');
  for (let index = 0; index < positions.count; index += 1) {
    const [x, z] = [positions.getX(index), positions.getZ(index)];
    const height = positions.getY(index) + bottom;
    const share = Math.min(1, height / HULL.height);
    const bow = Math.max(0, x / HULL.halfLength) ** 2 * BOW_RISE * share;
    positions.setXYZ(
      index,
      x * (HULL_FOOT.length + (1 - HULL_FOOT.length) * share),
      HULL.bottom + height + bow,
      z * (HULL_FOOT.width + (1 - HULL_FOOT.width) * share),
    );
  }
  lying.computeVertexNormals();
  return lying;
}

function trestle(x: number): Part[] {
  return [
    part(box(0.24, 0.24, 2.5, 0.05, 1), 'wood', [x, 0.52, 0], { rotation: [HULL_LEAN.angle, 0, 0] }),
    ...SIDES.flatMap((side) => [
      part(box(0.2, 0.6 + side * 0.4, 0.2, 0.05, 1), 'wood', [x, 0.32 + side * 0.18, side * 1.08]),
      part(box(0.24, 0.16, 0.5, 0.05, 1), 'wood', [x, 0.08, side * 1.08]),
    ]),
  ];
}

export const boat: ShapeBuilder = ({ color = 'coral' }) => {
  const rim = deckLine(1.04);
  rim.holes.push(new Path(deckLine(0.84).getPoints(6)));
  const side = HULL.halfWidth * 0.9;
  const patch = placeParts(
    [
      part(tube(0.42, 0.42, 0.08, 14), 'ink', [0, 0, 0], TURNED_TO_FRONT),
      part(box(1.3, 0.24, 0.1, 0.04, 1), 'butter', [0.05, 0.22, 0.06], { rotation: [0, 0, 0.12] }),
      part(box(1.15, 0.24, 0.1, 0.04, 1), 'wood', [-0.1, -0.24, 0.06], { rotation: [0, 0, -0.16] }),
    ],
    placement([-0.35, HULL.bottom + 0.55, side], [0.36, 0, 0]),
  );
  return [
    ...placeParts(
      [
        part(shapeHull(extrude(deckLine(1), HULL.height, 0.08), HULL.height / 2), color),
        part(shapeHull(extrude(rim, HULL.rim, 0.06), HULL.height + HULL.rim / 2 - 0.05), 'white'),
        ...[-1.3, 0.2].map((x) => part(box(0.5, 0.12, HULL.halfWidth * 1.75, 0.04, 1), 'butter', [x, HULL.bottom + HULL.height + 0.16, 0])),
        ...patch,
      ],
      placement([0, HULL_LEAN.lift, 0], [HULL_LEAN.angle, 0, 0]),
    ),
    ...[-1.45, 1.25].flatMap(trestle),
    part(tube(0.3, 0.3, 0.46, 14), 'white', [0.95, 0.23, 1.55]),
    part(tube(0.25, 0.25, 0.06, 14), color, [0.95, 0.46, 1.55]),
    part(ring(0.3, 0.03, Math.PI), 'ink', [0.95, 0.46, 1.55]),
    part(box(0.09, 0.8, 0.09, 0.03, 1), 'butter', [1.12, 0.72, 1.55], { rotation: [0, 0, -0.35] }),
    part(box(0.7, 0.08, 0.1, 0.03, 1), 'butter', [-0.85, 0.06, 1.6], { rotation: [0, 0.4, 0] }),
    part(box(0.18, 0.16, 0.42, 0.04, 1), 'ink', [-1.15, 0.09, 1.72], { rotation: [0, 0.4, 0] }),
  ];
};

const whiteWedge = (index: number, radius: number, height: number) =>
  new ConeGeometry(radius, height, 2, 1, true, (index * Math.PI) / 2, Math.PI / 4);

function openCanopy(color: SlotName): Part[] {
  const { radius, height, middle, sides } = CANOPY;
  return [
    part(cone(radius, height, sides), color, [0, middle, 0]),
    ...Array.from({ length: 4 }, (_, index) => part(whiteWedge(index, radius, height), 'white', [0, middle + SNOW_LIFT, 0], { flat: true })),
    part(ball(0.12), color, [0, middle + height / 2 + 0.05, 0]),
  ];
}

function closedCanopy(color: SlotName): Part[] {
  return [
    part(cone(0.38, 1.7, 10), color, [0, 2.1, 0]),
    part(tube(0.3, 0.3, 0.12, 10), 'white', [0, 1.62, 0]),
    part(cone(0.27, 0.8, 10), 'white', [0, 2.66, 0]),
    part(blob(0.5, 2), 'white', [0, 0.05, 0], { scale: [1.2, 0.35, 1] }),
  ];
}

export const beachUmbrella: ShapeBuilder = ({ color = 'coral', crown }) => [
  part(tube(0.07, 0.07, 2.9, 8), 'white', [0, 1.45, 0]),
  ...(crown === 'snow' ? closedCanopy(color) : placeParts(openCanopy(color), placement([0, 0, 0], [CANOPY_TILT, 0, 0]))),
];

export const beachTowel: ShapeBuilder = ({ color = 'blue', crown }) => {
  if (crown === 'snow') return [part(tube(0.22, 0.22, 1, 12), color, [0, 0.2, 0], { rotation: [0, 0, Math.PI / 2] })];
  return [
    part(box(1.2, 0.08, 2.2, 0.04, 1), color, [0, 0.04, 0]),
    ...[-0.75, 0.75].map((z) => part(mat(1.1, 0.22, 0.05), 'white', [0, 0.1, z], { flat: true })),
  ];
};

export const deckChair: ShapeBuilder = ({ color = 'teal', crown }) => [
  ...SIDES.flatMap((side) => [
    part(box(0.12, 0.12, 1.7, 0.04, 1), 'wood', [side * 0.52, 0.3, 0.05]),
    part(box(0.12, 1.2, 0.12, 0.04, 1), 'wood', [side * 0.52, 0.72, -0.62], { rotation: [-0.55, 0, 0] }),
    ...[-0.5, 0.75].map((z) => part(box(0.12, 0.32, 0.12, 0.04, 1), 'wood', [side * 0.52, 0.15, z])),
  ]),
  part(box(0.94, 0.08, 1.25, 0.03, 1), color, [0, 0.36, 0.2]),
  part(box(0.94, 1.1, 0.08, 0.03, 1), color, [0, 0.8, -0.62], { rotation: [-0.55, 0, 0] }),
  ...(crown === 'snow' ? [part(box(0.86, 0.18, 1.1, 0.08, 2), 'white', [0, 0.46, 0.24])] : []),
];

export const sandCastle: ShapeBuilder = ({ color = 'butter' }) => [
  part(tube(0.62, 0.85, 0.5, 14), color, [0, 0.25, 0]),
  part(tube(0.34, 0.42, 0.6, 12), color, [0, 0.75, 0]),
  part(cone(0.4, 0.4, 12), color, [0, 1.22, 0]),
  ...SIDES.flatMap((side) => [
    part(tube(0.2, 0.25, 0.5, 10), color, [side * 0.55, 0.45, 0.35]),
    part(cone(0.24, 0.26, 10), color, [side * 0.55, 0.82, 0.35]),
  ]),
  part(box(0.24, 0.32, 0.1, 0.05, 1), 'wood', [0, 0.2, 0.76], { rotation: [-0.42, 0, 0] }),
  part(tube(0.02, 0.02, 0.5, 6), 'ink', [0, 1.62, 0]),
  part(box(0.34, 0.2, 0.04, 0.02, 1), 'red', [0.18, 1.76, 0]),
];

export const beachBall: ShapeBuilder = ({ color = 'red' }) => [
  part(ball(0.45), 'white', [0, 0.45, 0]),
  ...[0, 1, 2].map((turn) => part(ring(0.44, 0.06), turn === 1 ? 'blue' : color, [0, 0.45, 0], { rotation: [0.3, (turn * Math.PI) / 3, 0], flat: true })),
];

export const shell: ShapeBuilder = ({ color = 'pink' }) =>
  [-2, -1, 0, 1, 2].map((rib) =>
    part(blob(0.22, 1), color, [Math.sin(rib * 0.42) * 0.3, 0.1, -Math.cos(rib * 0.42) * 0.3], { rotation: [0, -rib * 0.42, 0], scale: [0.5, 0.5, 1.5] }),
  );
