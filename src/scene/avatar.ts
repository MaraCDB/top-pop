import { BufferAttribute, CapsuleGeometry, Color, ConeGeometry, Group, Mesh, MeshToonMaterial, SphereGeometry, type BufferGeometry } from 'three';
import { DAY_COLORS } from '../core/look';
import { DEFAULT_BOTTOM_SHAPE, DEFAULT_PIECE, DEFAULT_TOP_SHAPE } from '../core/names';
import type { AvatarLook, Point } from '../core/sheets';
import { bakeParts } from './bake';
import { backPieceParts, COVERS_HAIR, headPieceParts, SUIT_COLORS } from './costumes';
import { ball, box, paint, placement, placeParts, ring, SIDES, tube, type ColoredPart, type Triple } from './kit';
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
  setLook(look: AvatarLook): void;
  setStill(isStill: boolean): void;
  setFacing(angle: number): void;
  update(pose: AvatarPose, seconds: number): void;
}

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

type Outfit = Omit<AvatarLook, 'top' | 'bottom'> & { top: string; bottom: string };

const SLEEVE_CUFF_Y = -0.46;
const NECK_Y = 1.52;
const TORSO_SLOPE = 0.175;

const leg = ({ bottom }: Outfit): ColoredPart[] => [
  paint(bottom, box(0.36, 0.7, 0.4, 0.14), [0, -0.3, 0]),
  paint(WHITE, box(0.4, 0.24, 0.6, 0.11), [0, -0.63, 0.08]),
];

const bareLeg = ({ skin }: Outfit): ColoredPart[] => [
  paint(skin, box(0.36, 0.7, 0.4, 0.14), [0, -0.3, 0]),
  paint(WHITE, box(0.4, 0.24, 0.6, 0.11), [0, -0.63, 0.08]),
];

const arm = ({ top, skin }: Outfit): ColoredPart[] => [
  paint(top, new CapsuleGeometry(0.14, 0.42, 6, 12), [0, -0.24, 0]),
  paint(skin, ball(0.16), [0, -0.58, 0]),
];

const shortSleeveArm = ({ top, skin }: Outfit): ColoredPart[] => [
  paint(top, new CapsuleGeometry(0.15, 0.04, 6, 12), [0, -0.045, 0]),
  paint(skin, new CapsuleGeometry(0.115, 0.19, 6, 12), [0, -0.37, 0]),
  paint(skin, ball(0.16), [0, -0.58, 0]),
];

const plainTorso =({ top }: Outfit): ColoredPart[] => [paint(top, tube(0.4, 0.55, 0.85), [0, 1.1, 0])];

const plainHips = ({ bottom }: Outfit): ColoredPart[] => [paint(bottom, tube(0.555, 0.57, 0.28), [0, 0.79, 0])];

const torsoRadiusAt = (height: number): number => 0.55 - (height - 0.675) * TORSO_SLOPE;

interface TopShape {
  torso: (look: Outfit) => ColoredPart[];
  arm: (look: Outfit) => ColoredPart[];
}

interface BottomShape {
  hips: (look: Outfit) => ColoredPart[];
  leg: (look: Outfit) => ColoredPart[];
}

const TOPS: Record<NonNullable<AvatarLook['topShape']>, TopShape> = {
  tshirt: { torso: plainTorso, arm: shortSleeveArm },
  sweatshirt: {
    torso: (look) => [
      ...plainTorso(look),
      paint(look.top, ring(0.42, 0.14, Math.PI), [0, NECK_Y, 0], { rotation: [-Math.PI / 2, 0, 0] }),
      ...(look.bottomShape === 'dungarees' ? [] : [paint(look.top, tube(0.585, 0.585, 0.3), [0, 0.79, 0])]),
    ],
    arm: (look) => [...arm(look), paint(look.top, tube(0.165, 0.165, 0.1), [0, SLEEVE_CUFF_Y, 0])],
  },
  shirt: {
    torso: (look) => [
      ...plainTorso(look),
      paint(WHITE, ring(0.4, 0.05), [0, NECK_Y, 0], { rotation: [Math.PI / 2, 0, 0] }),
      ...SIDES.map((side) => paint(WHITE, box(0.24, 0.14, 0.06, 0.03), [side * 0.13, 1.47, torsoRadiusAt(1.47) + 0.02], { rotation: [-TORSO_SLOPE, 0, side * 0.5] })),
      ...[1.35, 1.17, 0.99].map((height) => paint(CORAL, ball(0.05), [0, height, torsoRadiusAt(height)], { scale: [1, 1, 0.5], flat: true })),
    ],
    arm,
  },
};

const BOTTOMS: Record<NonNullable<AvatarLook['bottomShape']>, BottomShape> = {
  trousers: { hips: plainHips, leg },
  skirt: {
    hips: (look) => [...plainHips(look), paint(look.bottom, tube(0.57, 0.82, 0.42), [0, 0.6, 0])],
    leg: bareLeg,
  },
  dungarees: {
    hips: (look) => [
      ...plainHips(look),
      paint(look.bottom, box(0.56, 0.45, 0.1, 0.05), [0, 1.12, torsoRadiusAt(1.12) + 0.01], { rotation: [-TORSO_SLOPE, 0, 0] }),
      ...SIDES.flatMap((side) => [
        paint(look.bottom, box(0.1, 0.4, 0.08, 0.04), [side * 0.2, 1.38, torsoRadiusAt(1.38) + 0.02], { rotation: [-TORSO_SLOPE, 0, 0] }),
        paint(look.bottom, box(0.1, 0.07, 0.78, 0.03), [side * 0.2, NECK_Y + 0.01, 0]),
        paint(look.bottom, box(0.1, 0.5, 0.08, 0.04), [side * 0.2, 1.28, -torsoRadiusAt(1.28) - 0.02], { rotation: [TORSO_SLOPE, 0, 0] }),
      ]),
    ],
    leg,
  },
};

function clothesOf(look: AvatarLook) {
  const { topShape = DEFAULT_TOP_SHAPE, bottomShape = DEFAULT_BOTTOM_SHAPE, bodyPiece = DEFAULT_PIECE } = look;
  if (bodyPiece === DEFAULT_PIECE) return { top: TOPS[topShape], bottom: BOTTOMS[bottomShape], torsoLook: look, armLook: look, legLook: look };
  const colors = SUIT_COLORS[bodyPiece];
  const suit: Outfit = { ...look, bottomShape: 'trousers', bottom: colors.legs };
  return { top: TOPS.sweatshirt, bottom: BOTTOMS.trousers, torsoLook: { ...suit, top: colors.torso }, armLook: { ...suit, top: colors.arms }, legLook: suit };
}

const copyOf = (parts: ColoredPart[]): ColoredPart[] => parts.map((piece) => ({ ...piece, geometry: piece.geometry.clone() }));

const torso = (look: AvatarLook): ColoredPart[] => {
  const { top, bottom, torsoLook, legLook } = clothesOf(look);
  const { backPiece = DEFAULT_PIECE } = look;
  return [...top.torso(torsoLook), ...bottom.hips(legLook), ...(backPiece === DEFAULT_PIECE ? [] : copyOf(backPieceParts[backPiece]))];
};

const armOf = (look: AvatarLook): ColoredPart[] => {
  const { top, armLook } = clothesOf(look);
  return top.arm(armLook);
};

const legOf = (look: AvatarLook): ColoredPart[] => {
  const { bottom, legLook } = clothesOf(look);
  return bottom.leg(legLook);
};

const HAIR_TILT = -0.32;
const SHORT_HAIR_TILT = -0.55;

const hairCap = (color: string, tilt = HAIR_TILT) =>
  paint(color, new SphereGeometry(0.9, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), [0, 0.08, -0.1], { rotation: [tilt, 0, 0], scale: [1.04, 1, 1] });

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
  short: (color) => [
    hairCap(color, SHORT_HAIR_TILT),
    paint(color, new CapsuleGeometry(0.17, 0.5, 6, 12), [0.12, 0.46, 0.72], { rotation: [0.2, 0, 1.25] }),
    ...SIDES.map((side) => paint(color, ball(0.14), [side * 0.78, 0.18, 0.05], { scale: [0.8, 1.3, 1] })),
  ],
  long: (color) => [
    hairCap(color),
    paint(color, new CapsuleGeometry(0.4, 0.4, 6, 14), [0, -0.3, -0.68], { scale: [2.05, 1.25, 0.6] }),
  ],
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

const CURLY_HEADPHONES_FIT = 1.35;
const CAPS = {
  snug: { size: 1, brimRadius: 0.6, brimY: 0.47, brimZ: 0.8 },
  curly: { size: 1.28, brimRadius: 0.7, brimY: 0.52, brimZ: 1.1 },
};

const ACCESSORIES: Record<AvatarLook['accessory'], (hairStyle: AvatarLook['hairStyle']) => ColoredPart[]> = {
  headphones: (hairStyle) => {
    const fit = hairStyle === 'curly' ? CURLY_HEADPHONES_FIT : 1;
    return [
      paint(CORAL, ring(1.02 * fit, 0.08 * fit, Math.PI)),
      ...SIDES.map((side) => paint(CORAL, tube(0.3 * fit, 0.3 * fit, 0.24 * fit), [side * fit, 0, 0], { rotation: ACROSS })),
    ];
  },
  glasses: () => [
    ...SIDES.map((side) => paint(TEAL, ring(0.24, 0.045), [side * 0.3, -0.02, 0.84])),
    paint(TEAL, box(0.16, 0.06, 0.06, 0.02), [0, 0, 0.86]),
  ],
  cap: (hairStyle) => {
    const { size, brimRadius, brimY, brimZ } = hairStyle === 'curly' ? CAPS.curly : CAPS.snug;
    return [
      paint(CAP, new SphereGeometry(0.98 * size, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), [0, 0.2, 0]),
      paint(CAP, tube(brimRadius, brimRadius, 0.1), [0, brimY, brimZ], { scale: [1, 1, 0.8] }),
    ];
  },
  none: () => [],
};

function headwearOf({ hairStyle, hairColor, top, accessory, headPiece = DEFAULT_PIECE }: AvatarLook): ColoredPart[] {
  const hair = () => HAIR[hairStyle](hairColor, top);
  const worn = () => ACCESSORIES[accessory](hairStyle);
  if (headPiece === DEFAULT_PIECE) return [...hair(), ...worn()];
  return [...(COVERS_HAIR[headPiece] ? [] : hair()), ...(accessory === 'glasses' ? worn() : []), ...copyOf(headPieceParts[headPiece])];
}

const head = (look: AvatarLook): ColoredPart[] => [
  paint(look.skin, new SphereGeometry(0.82, 24, 18), [0, 0, 0], { scale: [1.06, 0.96, 0.98] }),
  ...SIDES.flatMap((side) => [
    paint(INK, ball(0.11), [side * 0.3, -0.03, 0.75], { scale: [1, 1.35, 0.5], flat: true }),
    paint(WHITE, ball(0.035), [side * 0.3 + 0.035, 0.05, 0.81], { flat: true }),
    paint(CHEEKS, ball(0.12), [side * 0.5, -0.27, 0.63], { scale: [1.1, 0.7, 0.35], flat: true }),
    paint(look.skin, ball(0.15), [side * 0.86, -0.05, 0]),
  ]),
  paint(INK, ring(0.15, 0.028, Math.PI), [0, -0.24, 0.765], { rotation: [0.25, 0, Math.PI], flat: true }),
  ...headwearOf(look),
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
      ...placeLimb(legOf(look), [side * LEG.x, LEG.y, 0]),
      ...placeLimb(armOf(look), [side * ARM.x, ARM.y, 0], [0, 0, side * ARM_SPREAD]),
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
 * `setLook` redraws the body in place and `setStill` stands the player up, facing +z, for the character screen. While the player stands still, `setFacing` turns the figure to an angle (radians around the vertical axis, 0 = facing +z); otherwise it does nothing.
 */
export function createAvatar(look: AvatarLook): Avatar {
  const material = new MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient });
  const root = new Group();
  const figure = new Group();
  const body = new Group();
  const shadow = createPersonShadow();
  let stride = 0;
  let isStill = false;

  function addPart(parent: Group, parts: ColoredPart[], position: Triple = [0, 0, 0]): Group {
    const { fill, outline } = bakeColors(parts);
    const node = new Group().add(new Mesh(fill, material), new Mesh(outline, outlineMaterial));
    node.position.set(...position);
    parent.add(node);
    return node;
  }

  function buildBody(bodyLook: AvatarLook) {
    const built = SIDES.map((side) => ({
      side,
      leg: addPart(body, legOf(bodyLook), [side * LEG.x, LEG.y, 0]),
      arm: addPart(body, armOf(bodyLook), [side * ARM.x, ARM.y, 0]),
    }));
    addPart(body, torso(bodyLook));
    addPart(body, head(bodyLook), [0, HEAD_HEIGHT, 0]);
    for (const { side, arm: node } of built) node.rotation.z = side * ARM_SPREAD;
    return built;
  }

  const scooter = addPart(figure, scooterParts());
  let limbs = buildBody(look);
  figure.add(body);
  figure.scale.setScalar(CITY_AVATAR_SCALE);
  figure.position.y = GROUND_HEIGHT;
  root.add(figure, shadow.mesh);

  return {
    root,
    setScale(scale) {
      figure.scale.setScalar(scale);
      shadow.mesh.scale.setScalar(scale / CITY_AVATAR_SCALE);
    },
    setLook(newLook) {
      for (const node of [...body.children]) {
        node.traverse((child) => {
          if (child instanceof Mesh) (child.geometry as BufferGeometry).dispose();
        });
        body.remove(node);
      }
      limbs = buildBody(newLook);
    },
    setFacing(angle) {
      if (isStill) figure.rotation.y = angle;
    },
    setStill(still) {
      const wasStill = isStill;
      isStill = still;
      if (!still) return;
      if (!wasStill) figure.rotation.y = 0;
      scooter.visible = false;
      body.position.y = 0;
      for (const { leg: legNode, arm: armNode } of limbs) {
        legNode.rotation.x = 0;
        armNode.rotation.x = 0;
      }
    },
    update({ at, heading, riding }, seconds) {
      const isRiding = riding && !isStill;
      figure.position.x = at.x;
      figure.position.z = at.z;
      shadow.moveTo(at.x, at.z);
      scooter.visible = isRiding;
      body.position.y = isRiding ? SCOOTER_HEIGHT : 0;
      if (heading && !isStill) {
        const angle = Math.atan2(heading.x, heading.z) - figure.rotation.y;
        figure.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, seconds * TURN_PER_SECOND);
      }
      stride += seconds;
      const swing = heading && !isRiding && !isStill ? Math.sin(stride * STRIDE.perSecond) * STRIDE.angle : 0;
      for (const { side, leg: legNode, arm: armNode } of limbs) {
        legNode.rotation.x = side * swing;
        armNode.rotation.x = isRiding ? RIDING_ARMS : -side * swing;
      }
    },
  };
}
