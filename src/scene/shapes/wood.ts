import type { SlotName } from '../../core/sheets';
import { ball, box, cone, part, placement, placeParts, ring, selectGroup, SIDES, slab, tube, TURNED_TO_FRONT, type Part, type ShapeBuilder, type Triple } from '../kit';

export const LANTERN_FLAME: Triple = [0, 0.78, 0];

const LAMP_COLORS: Record<string, SlotName> = { yellow: 'sign-yellow', 'light-blue': 'screen', white: 'lamp' };
const LAMP_HEIGHT = 10.25;
const LAMP_BARS = 6;

const lanternStand = (): Part[] => [
  part(tube(0.44, 0.5, 0.24, 14), 'kerb', [0, 0.12, 0]),
  part(tube(0.42, 0.38, 0.14, 14), 'coral', [0, 0.31, 0]),
  ...SIDES.flatMap((x) => SIDES.map((z) => part(tube(0.035, 0.035, 0.8, 6), 'ink', [x * 0.24, 0.76, z * 0.24]))),
];

const lanternRoof = (): Part[] => [part(cone(0.42, 0.3, 14), 'coral', [0, 0.15, 0])];

const brokenLantern = (): Part[] => [
  ...lanternStand(),
  ...placeParts(lanternRoof(), placement([0.2, 1.24, -0.2], [-0.3, 0, -0.75])),
  part(slab(0.34, 0.4, 0.05, 0.03), 'glass', [-0.06, 0.6, -0.24], { rotation: [0, 0, 0.3] }),
];

const smallFlame = (): Part[] => [
  part(ball(0.2), 'sign-yellow', LANTERN_FLAME, { scale: [1, 1.3, 1], flat: true }),
  part(cone(0.14, 0.34, 8), 'sign-yellow', [LANTERN_FLAME[0], LANTERN_FLAME[1] + 0.32, LANTERN_FLAME[2]], { flat: true }),
];

const litLantern = (): Part[] => [
  ...lanternStand(),
  ...placeParts(lanternRoof(), placement([0, 1.16, 0])),
  part(tube(0.28, 0.28, 0.76, 14), 'lamp', [0, 0.77, 0], { flat: true }),
  part(ring(0.17, 0.04, Math.PI), 'ink', [0, 1.42, 0]),
];

export const lantern: ShapeBuilder = ({ variant }) =>
  variant === 'lit' ? litLantern() : selectGroup({ 'without-flame': brokenLantern, flame: smallFlame }, variant);

export const towerLamp: ShapeBuilder = ({ variant = '' }) => [
  part(tube(0.5, 0.7, 0.24, 14), 'wood', [0, 0.12, 0]),
  part(tube(0.14, 0.14, LAMP_HEIGHT - 1, 10), 'wood', [0, (LAMP_HEIGHT - 1) / 2, 0]),
  part(tube(0.8, 0.55, 0.3, 16), 'coral', [0, LAMP_HEIGHT - 1, 0]),
  part(ball(0.9), LAMP_COLORS[variant] ?? 'kerb', [0, LAMP_HEIGHT, 0]),
  ...Array.from({ length: LAMP_BARS }, (_, index) => {
    const angle = (index * Math.PI * 2) / LAMP_BARS;
    return part(tube(0.05, 0.05, 2, 6), 'ink', [Math.sin(angle) * 0.98, LAMP_HEIGHT, Math.cos(angle) * 0.98], { flat: true });
  }),
  part(cone(1.15, 0.6, 16), 'coral', [0, LAMP_HEIGHT + 1.2, 0]),
];

export const lampSwitch: ShapeBuilder = () => [
  part(tube(0.45, 0.52, 0.18, 16), 'wood', [0, 0.09, 0]),
  part(box(0.34, 0.6, 0.3, 0.08), 'wood', [0, 0.46, 0]),
  part(slab(0.95, 0.84, 0.3, 0.16), 'teal', [0, 1.12, 0]),
  part(slab(0.22, 0.56, 0.08, 0.08), 'ink', [0, 1.12, 0.17], { flat: true }),
  part(tube(0.06, 0.06, 0.5, 8), 'white', [0, 1.02, 0.34], { rotation: [1.05, 0, 0] }),
  part(ball(0.15), 'yellow', [0, 0.9, 0.56]),
];

export const telescope: ShapeBuilder = () => [
  part(tube(0.46, 0.52, 0.16, 16), 'wood', [0, 0.08, 0]),
  part(tube(0.2, 0.36, 0.86, 14), 'wood', [0, 0.56, 0]),
  part(ball(0.24), 'ink', [0, 1, 0]),
  ...placeParts(
    [
      part(tube(0.29, 0.23, 0.8, 18), 'purple', [0, 0, -0.3], { rotation: [-Math.PI / 2, 0, 0] }),
      part(tube(0.33, 0.33, 0.14, 18), 'yellow', [0, 0, -0.7], TURNED_TO_FRONT),
      part(tube(0.17, 0.17, 0.44, 14), 'purple-dark', [0, 0, 0.28], TURNED_TO_FRONT),
      part(tube(0.22, 0.22, 0.12, 14), 'yellow', [0, 0, 0.5], TURNED_TO_FRONT),
    ],
    placement([0, 1.22, 0], [0.22, 0, 0]),
  ),
];
