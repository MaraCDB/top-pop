import { BufferAttribute, CapsuleGeometry, Color, ConeGeometry, Group, Mesh, MeshToonMaterial, SphereGeometry, type BufferGeometry } from 'three';
import { DAY_COLORS } from '../core/look';
import type { AvatarLook, Point } from '../core/sheets';
import { bakeParts } from './bake';
import { ball, box, part, placement, placeParts, ring, SIDES, tube, type Part, type Triple } from './kit';
import { createPersonShadow } from './lights';
import { outlineMaterial, toonGradient } from './palette';

export interface AvatarPose {
  at: Point;
  heading: Point | null;
  riding: boolean;
}

export interface Avatar {
  root: Group;
  setScale(scale: number): void;
  update(pose: AvatarPose, seconds: number): void;
}

type ColoredPart = Part & { color: string };
type Limb = (color: string, geometry: BufferGeometry, position?: Triple, options?: Parameters<typeof part>[3]) => ColoredPart;

export const CITY_AVATAR_SCALE = 0.72;
export const ROOM_AVATAR_SCALE = 1;

export const DEFAULT_LOOK: AvatarLook = {
  skin: '#c98a5e',
  hairStyle: 'curly',
  hairColor: '#3a2420',
  top: '#ffc629',
  bottom: '#2f6fd0',
  accessory: 'headphones',
};

export const GROUND_HEIGHT = 0.1;
const SCOOTER_HEIGHT = 0.36;
const ARM_SPREAD = 0.35;
const RIDING_ARMS = -1.1;
const STRIDE = { angle: 0.75, perSecond: 11 };
const TURN_PER_SECOND = 12;
const HEAD_HEIGHT = 2.25;
const LEG = { x: 0.24, y: 0.75 };
const ARM = { x: 0.47, y: 1.38 };
const { ink: INK, white: WHITE, coral: CORAL, teal: TEAL } = DAY_COLORS;
const CHEEKS = '#ef7a6b';
const CAP = '#2f6fd0';
const ACROSS: Triple = [0, 0, Math.PI / 2];

const paint: Limb = (color, geometry, position, options) => ({ ...part(geometry, 'white', position, options), color });

const leg = ({ bottom }: AvatarLook): ColoredPart[] => [
  paint(bottom, box(0.36, 0.7, 0.4, 0.14), [0, -0.3, 0]),
  paint(WHITE, box(0.4, 0.24, 0.6, 0.11), [0, -0.63, 0.08]),
];

const arm = ({ top, skin }: AvatarLook): ColoredPart[] => [
  paint(top, new CapsuleGeometry(0.14, 0.42, 6, 12), [0, -0.24, 0]),
  paint(skin, ball(0.16), [0, -0.58, 0]),
];

const torso = ({ top, bottom }: AvatarLook): ColoredPart[] => [
  paint(top, tube(0.4, 0.55, 0.85), [0, 1.1, 0]),
  paint(bottom, tube(0.555, 0.57, 0.28), [0, 0.79, 0]),
];

const hairCap = (color: string) =>
  paint(color, new SphereGeometry(0.9, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0.08, -0.1], { rotation: [-0.32, 0, 0], scale: [1.04, 1, 1] });

const bobHair = (color: string): ColoredPart[] => [
  hairCap(color),
  ...SIDES.map((side) => paint(color, box(0.34, 1.05, 1.1, 0.17), [side * 0.83, -0.12, -0.18])),
  paint(color, box(1.6, 1.1, 0.4, 0.2), [0, -0.12, -0.68]),
];

const HAIR: Record<AvatarLook['hairStyle'], (color: string, tie: string) => ColoredPart[]> = {
  curly: (color) =>
    Array.from({ length: 26 }, (_, index) => {
      const angle = index * 2.4;
      const y = 1 - (index / 26) * 1.25;
      const reach = Math.sqrt(Math.max(0, 1 - y * y));
      return { x: Math.cos(angle) * reach, y, z: Math.sin(angle) * reach };
    })
      .filter(({ y, z }) => z < 0.45 || y > 0.62)
      .map(({ x, y, z }) => paint(color, ball(0.33), [x * 0.8, y * 0.78 + 0.1, z * 0.76 - 0.08])),
  bob: bobHair,
  short: bobHair,
  long: bobHair,
  ponytail: (color, tie) => [
    hairCap(color),
    paint(tie, ball(0.2), [0, 0.55, -0.88]),
    paint(color, new CapsuleGeometry(0.26, 0.7, 6, 14), [0, 0.12, -1.2], { rotation: [0.45, 0, 0] }),
  ],
  spiky: (color) => [
    hairCap(color),
    ...[-2, -1, 0, 1, 2].map((step) =>
      paint(color, new ConeGeometry(0.25, 0.6, 12), [step * 0.3, 0.98 - Math.abs(step) * 0.12, 0.1], { rotation: [0.25, 0, -step * 0.25] }),
    ),
  ],
};

const ACCESSORIES: Record<AvatarLook['accessory'], () => ColoredPart[]> = {
  headphones: () => [
    paint(CORAL, ring(1.02, 0.08, Math.PI)),
    ...SIDES.map((side) => paint(CORAL, tube(0.3, 0.3, 0.24), [side, 0, 0], { rotation: ACROSS })),
  ],
  glasses: () => [
    ...SIDES.map((side) => paint(TEAL, ring(0.24, 0.045), [side * 0.3, -0.02, 0.84])),
    paint(TEAL, box(0.16, 0.06, 0.06, 0.02), [0, 0, 0.86]),
  ],
  cap: () => [
    paint(CAP, new SphereGeometry(0.98, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), [0, 0.2, 0]),
    paint(CAP, tube(0.6, 0.6, 0.1), [0, 0.47, 0.8], { scale: [1, 1, 0.8] }),
  ],
  none: () => [],
};

const head = ({ skin, hairStyle, hairColor, top, accessory }: AvatarLook): ColoredPart[] => [
  paint(skin, new SphereGeometry(0.82, 24, 18), [0, 0, 0], { scale: [1.06, 0.96, 0.98] }),
  ...SIDES.flatMap((side) => [
    paint(INK, ball(0.11), [side * 0.3, -0.03, 0.75], { scale: [1, 1.35, 0.5], flat: true }),
    paint(WHITE, ball(0.035), [side * 0.3 + 0.035, 0.05, 0.81], { flat: true }),
    paint(CHEEKS, ball(0.12), [side * 0.5, -0.27, 0.63], { scale: [1.1, 0.7, 0.35], flat: true }),
    paint(skin, ball(0.15), [side * 0.86, -0.05, 0]),
  ]),
  paint(INK, ring(0.15, 0.028, Math.PI), [0, -0.24, 0.765], { rotation: [0.25, 0, Math.PI], flat: true }),
  ...HAIR[hairStyle](hairColor, top),
  ...ACCESSORIES[accessory](),
];

const scooterParts = (): ColoredPart[] => [
  paint(TEAL, box(0.7, 0.14, 1.9, 0.07), [0, 0.3, 0.1]),
  paint(WHITE, tube(0.06, 0.06, 1.5), [0, 1, 0.98], { rotation: [-0.12, 0, 0] }),
  paint(CORAL, box(1, 0.13, 0.13, 0.06), [0, 1.72, 0.9]),
  ...[-0.75, 1.05].map((z) => paint(INK, tube(0.22, 0.22, 0.16), [0, 0.22, z], { rotation: ACROSS })),
];

function placeLimb(parts: ColoredPart[], position: Triple, rotation?: Triple): ColoredPart[] {
  placeParts(parts, placement(position, rotation));
  return parts;
}

function bakeColors(parts: ColoredPart[]): { fill: BufferGeometry; outline: BufferGeometry } {
  const { fill, outline } = bakeParts(parts);
  const colors = new Float32Array(fill.getAttribute('position').count * 3);
  let start = 0;
  for (const { geometry, color } of parts) {
    const end = start + (geometry.index?.count ?? geometry.getAttribute('position').count) * 3;
    const { r, g, b } = new Color(color);
    for (let index = start; index < end; index += 3) colors.set([r, g, b], index);
    start = end;
  }
  fill.deleteAttribute('uv').setAttribute('color', new BufferAttribute(colors, 3));
  return { fill, outline };
}

/**
 * Builds a person who stands still, all in one mesh with its outline, facing +z with the feet on y = 0.
 */
export function createFigure(look: AvatarLook): Group {
  const { fill, outline } = bakeColors([
    ...SIDES.flatMap((side) => [
      ...placeLimb(leg(look), [side * LEG.x, LEG.y, 0]),
      ...placeLimb(arm(look), [side * ARM.x, ARM.y, 0], [0, 0, side * ARM_SPREAD]),
    ]),
    ...torso(look),
    ...placeLimb(head(look), [0, HEAD_HEIGHT, 0]),
  ]);
  const mesh = new Mesh(fill, new MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient }));
  mesh.castShadow = true;
  return new Group().add(mesh, new Mesh(outline, outlineMaterial));
}

/**
 * Builds the player on foot and on the scooter, with a drawn shadow, at the scale of the city; `update` places it for one frame.
 */
export function createAvatar(look: AvatarLook): Avatar {
  const material = new MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient });
  const root = new Group();
  const figure = new Group();
  const body = new Group();
  const shadow = createPersonShadow();
  let stride = 0;

  function addPart(parent: Group, parts: ColoredPart[], position: Triple = [0, 0, 0]): Group {
    const { fill, outline } = bakeColors(parts);
    const node = new Group().add(new Mesh(fill, material), new Mesh(outline, outlineMaterial));
    node.position.set(...position);
    parent.add(node);
    return node;
  }

  const scooter = addPart(figure, scooterParts());
  const limbs = SIDES.map((side) => ({
    side,
    leg: addPart(body, leg(look), [side * LEG.x, LEG.y, 0]),
    arm: addPart(body, arm(look), [side * ARM.x, ARM.y, 0]),
  }));
  addPart(body, torso(look));
  addPart(body, head(look), [0, HEAD_HEIGHT, 0]);
  figure.add(body);
  figure.scale.setScalar(CITY_AVATAR_SCALE);
  figure.position.y = GROUND_HEIGHT;
  root.add(figure, shadow.mesh);
  for (const { side, arm: node } of limbs) node.rotation.z = side * ARM_SPREAD;

  return {
    root,
    setScale(scale) {
      figure.scale.setScalar(scale);
      shadow.mesh.scale.setScalar(scale / CITY_AVATAR_SCALE);
    },
    update({ at, heading, riding }, seconds) {
      figure.position.x = at.x;
      figure.position.z = at.z;
      shadow.moveTo(at.x, at.z);
      scooter.visible = riding;
      body.position.y = riding ? SCOOTER_HEIGHT : 0;
      if (heading) {
        const angle = Math.atan2(heading.x, heading.z) - figure.rotation.y;
        figure.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, seconds * TURN_PER_SECOND);
      }
      stride += seconds;
      const swing = heading && !riding ? Math.sin(stride * STRIDE.perSecond) * STRIDE.angle : 0;
      for (const { side, leg: legNode, arm: armNode } of limbs) {
        legNode.rotation.x = side * swing;
        armNode.rotation.x = riding ? RIDING_ARMS : -side * swing;
      }
    },
  };
}
