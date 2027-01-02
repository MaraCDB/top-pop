import { BufferGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { listZones, roomSize, USUAL_ROOM } from '../core/areas';
import { DEFAULT_PICTURE, type PictureName } from '../core/names';
import type { Crown, LightLook, Look, PlaceSheet, Point, RoomSize, SceneNode, ShapeName } from '../core/sheets';
import { DOORMAT, exitOf } from '../core/spots';
import { bakeParts } from './bake';
import { overshoot } from './easing';
import { flowerShopStyle } from './flower-shop-case';
import { homeStyle } from './home-case';
import { ball, box, frame, part, placement, placeParts, ring, SIDES, slab, type Part } from './kit';
import { createLampHalos } from './lights';
import type { LookoutPiece } from './lookout';
import { outlineMaterial, type Palette } from './palette';
import { createBody, type Body } from './pick';
import { shapes } from './shapes';
import { createSignTexture } from './sign-texture';
import { disposeMaterial } from './stage';
import { BALCONY_HEIGHT, type ToyStyle } from './toy-style';
import { towerStyle } from './tower-case';
import { videoShopStyle } from './video-shop-case';

export interface PlaceView {
  root: Group;
  readonly bodies: Body[];
  readonly exit: Body;
  readonly isOpen: boolean;
  open(): void;
  close(): void;
  setLook(look: Look): void;
  lightFor(look: Look): LightLook;
  animate(seconds: number): boolean;
}

type Baked = ReturnType<typeof bakeParts>;
type BakedNode = Baked & { signs: Part[] };

export const ROOM_GROUND_HEIGHT = 0.1;

const DEPTH = 4;
const FLOOR = 0.9;
const FLOOR_SURFACE = 0.06;
const WALL = 0.8;
const OPENINGS_PER_SECOND = 0.9;
const FALL_END = 0.65;
const RISE_START = 0.6;
const FREE_TO_MOVE = 0.9;
const LOWEST_SCALE = 0.001;
const DAISY_PETALS = 9;
const IN_ROOM = placement([0, ROOM_GROUND_HEIGHT, 0]);

const lunchBasketFacade = (): Part[] => [
  part(slab(11.4, 7.4, 0.3, 1), 'yellow', [0, -0.4, 0.05]),
  part(ball(2), 'white', [0, -0.4, 0.2], { scale: [1, 1, 0.25] }),
  part(ball(1.1), 'orange', [0, -0.4, 0.5], { scale: [1, 1, 0.4] }),
  ...Array.from({ length: DAISY_PETALS }, (_, index) => {
    const angle = (index / DAISY_PETALS) * Math.PI * 2;
    return part(box(0.5, 1.2, 0.3, 0.14, 1), 'orange', [Math.sin(angle) * 2.75, Math.cos(angle) * 2.75 - 0.4, 0.25], { rotation: [0, 0, -angle] });
  }),
  ...SIDES.map((side) => part(box(1.2, 1.5, 0.5, 0.14), 'white', [side * 4.6, 4.7, 0.2])),
];

const parkClouds = (): Part[] =>
  [-7.6, -1.4, 5.2, 8.8].flatMap((x, index) =>
    [-0.9, 0, 0.9].map((shift) => part(ball(shift === 0 ? 0.75 : 0.5), 'white', [x + shift, 7.6 + (index % 2) * 1.6, -3], { scale: [1, 1, 0.4], flat: true })),
  );

const parkScenery = (crown: Crown): Part[] => [
  part(slab(3, 13.4, 0.05, 0.9).rotateX(-Math.PI / 2), 'sand', [-2.2, 0.03, 8.1], { flat: true }),
  ...[-10, -6.9, -3.6, 0.2, 3.4, 6.8, 9.9].flatMap((x, index) => {
    const size = 1.5 + (index % 2) * 0.4;
    return placeParts(shapes.bush({ color: index % 2 ? 'leaves' : 'leaves-light', crown }), placement([x, 0, -2.6], [0, 0, 0], [size, size, size]));
  }),
  ...[-8.6, 8.4].flatMap((x) => placeParts(shapes.tree({ crown }), placement([x, 0, -1.6], [0, 0, 0], [1.3, 1.3, 1.3]))),
];

const PLAIN_STYLE: ToyStyle = {
  shell: 'purple-dark',
  front: 'purple',
  floor: 'cream',
  backdrop: 'butter',
  radius: 1.2,
  facade: () => [],
  handle: () => [],
  backstage: () => [],
  scenery: () => [],
  lamps: [],
  nightLight: {},
};

const VARIANT_STYLES: Record<string, ToyStyle> = { 'flower-shop': flowerShopStyle };

const SHAPE_STYLES: Partial<Record<ShapeName, ToyStyle>> = {
  'lunch-basket': {
    shell: 'coral-dark',
    front: 'coral',
    floor: 'grass',
    backdrop: 'glass',
    radius: 1.2,
    facade: lunchBasketFacade,
    handle: () => [part(ring(2.4, 0.34, Math.PI), 'ink', [0, -0.1, 0], { scale: [1.2, 0.9, 1] })],
    backstage: parkClouds,
    scenery: parkScenery,
    lamps: [],
    nightLight: {},
  },
  television: homeStyle,
  videotape: videoShopStyle,
  tower: towerStyle,
};

const isDark = ({ glow }: Look) => glow.lamp > 0;

function shellParts({ shell, radius, handle }: ToyStyle, { width, depth }: RoomSize): Part[] {
  const top = depth + FLOOR;
  const outer = { width, height: top, radius };
  const hole = { width: width - WALL * 2, height: top - WALL * 2 - 0.3, radius: Math.max(0.4, radius - WALL) };
  return [
    part(frame(outer, hole, DEPTH), shell, [0, top / 2, 0]),
    part(box(width - WALL * 2 + 0.1, 0.14, DEPTH - 0.4, 0.04, 1), shell, [0, FLOOR - 0.05, 0], { flat: true }),
    ...placeParts(handle(), placement([0, top, 0])),
  ];
}

function backParts({ backdrop, radius, backstage }: ToyStyle, { width, depth }: RoomSize): Part[] {
  return [
    part(slab(width - 0.6, depth + 0.3, 0.5, radius), backdrop, [0, (depth + FLOOR) / 2, -DEPTH / 2 + 0.3], { flat: true }),
    ...placeParts(backstage(), placement([0, FLOOR, DEPTH / 2])),
  ];
}

function frontParts({ front, floor, radius, facade }: ToyStyle, { width, depth }: RoomSize, { x, z }: Point): Part[] {
  return [
    part(slab(width - 0.3, depth - 0.2, 0.8, radius), front, [0, depth / 2, 0.42]),
    part(slab(width - 1.2, depth - 1, 0.1, 0.8), floor, [0, depth / 2, 0.01], { flat: true }),
    part(slab(DOORMAT.width, DOORMAT.depth, 0.08, 0.25), 'coral', [x, z, -0.05]),
    part(slab(1.5, 0.5, 0.08, 0.2), 'yellow', [x, z, -0.08], { flat: true }),
    ...placeParts(facade(), placement([0, depth / 2, 0.85], [0, 0, 0], [width / USUAL_ROOM.width, depth / USUAL_ROOM.depth, 1])),
  ];
}

/**
 * Prepares the inside of a place, the room and its balcony, as a toy case of the size of the room that opens: `open` closes it and lets `animate` lower the facade, which becomes the floor, and then raise the furniture; `close` takes it off the scene and throws it away.
 * The root stands so that the coordinates of the room are the ones of the scene. `animate` tells whether the picture has changed; the player can move when `isOpen` is true. `lightFor` gives the light of a look as it is inside, where the lamps of the place can make the night warmer. `pieces` tells how the pieces of the city are, for a place from which they can be seen. `picture` is the one shown by a picture frame.
 */
export function createPlaceView(place: PlaceSheet, palette: Palette, pieces: LookoutPiece[] = [], picture: PictureName = DEFAULT_PICTURE): PlaceView {
  const style = VARIANT_STYLES[place.variant ?? ''] ?? SHAPE_STYLES[place.shape] ?? PLAIN_STYLE;
  const nodes = listZones(place).flatMap((zone) => zone.nodes.map((node) => ({ node, isBalcony: zone.isBalcony })));
  const size = roomSize(place);
  const door = exitOf(place);
  const root = new Group();
  root.position.set(0, ROOM_GROUND_HEIGHT - FLOOR - FLOOR_SURFACE, -DEPTH / 2);
  const hinge = new Group();
  hinge.position.set(0, FLOOR, DEPTH / 2);
  const inside = new Group();
  inside.position.copy(hinge.position);
  root.add(hinge, inside);
  root.updateMatrixWorld(true);

  const halos = style.lamps.length > 0 ? createLampHalos(style.lamps) : null;
  if (halos) {
    halos.position.set(0, -root.position.y, -root.position.z);
    root.add(halos);
  }
  let variants: Look['variants'] | null = null;
  let crown: Look['crown'] = 'green';
  let isNight = false;
  let bodies: Body[] = [];
  let opening = 1;
  let furnishing = 0;

  function add(parent: Group, { fill, outline }: Baked, receiveShadow = true): void {
    parent.add(Object.assign(new Mesh(fill, palette.material), { castShadow: true, receiveShadow }));
    if (outline.hasAttribute('position')) parent.add(new Mesh(outline, outlineMaterial));
  }

  function empty(parent: Group): void {
    for (const child of [...parent.children]) {
      if (child instanceof Mesh) {
        child.geometry.dispose();
        if (child.material !== palette.material && child.material !== outlineMaterial) disposeMaterial(child.material);
      }
      child.removeFromParent();
    }
  }

  function bakeNode({ id, shape, x, z, angle = 0, scale = 1, color, label, variant }: SceneNode, height: number): BakedNode | null {
    const parts = shapes[shape]({ color, label, variant: shape === 'picture-frame' ? picture : variants?.[id] ?? variant, crown });
    if (parts.length === 0) return null;
    placeParts(parts, placement([x, FLOOR_SURFACE / 2 + height, z], [0, angle, 0], [scale, scale, scale]));
    return { ...bakeParts(parts), signs: parts.filter(({ sign }) => sign) };
  }

  async function addSign({ geometry, sign }: Part): Promise<void> {
    const round = furnishing;
    const map = await createSignTexture(sign!);
    if (round === furnishing) inside.add(new Mesh(geometry, new MeshBasicMaterial({ map, transparent: true })));
    else map.dispose();
  }

  function addMerged(drawings: Baked[], receiveShadow: boolean): void {
    const visible = drawings.filter(({ fill }) => fill.hasAttribute('position'));
    if (visible.length === 0) return;
    const outlines = visible.map(({ outline }) => outline).filter((outline) => outline.hasAttribute('position'));
    add(
      inside,
      {
        fill: mergeGeometries(visible.map(({ fill }) => fill)),
        outline: outlines.length > 0 ? mergeGeometries(outlines) : new BufferGeometry(),
      },
      receiveShadow,
    );
  }

  function furnish(): void {
    furnishing++;
    empty(inside);
    const furniture = nodes.flatMap(({ node, isBalcony }) => {
      const baked = bakeNode(node, isBalcony ? BALCONY_HEIGHT : 0);
      return baked ? [{ id: node.id, isBalcony, baked }] : [];
    });
    bodies = furniture.map(({ id, baked }) => createBody(id, baked.fill, IN_ROOM));
    const drawingsOf = (onBalcony: boolean) => furniture.filter(({ isBalcony }) => isBalcony === onBalcony).map(({ baked }) => baked);
    addMerged([bakeParts(style.scenery(crown, isNight, pieces)), ...drawingsOf(false)], true);
    addMerged(drawingsOf(true), false);
    for (const { baked } of furniture) for (const sign of baked.signs) void addSign(sign);
  }

  function pose(): void {
    const fall = MathUtils.smoothstep(Math.min(1, opening / FALL_END), 0, 1);
    const rise = Math.max(0, (opening - RISE_START) / (1 - RISE_START));
    hinge.rotation.x = (fall * Math.PI) / 2;
    inside.visible = rise > 0;
    inside.scale.y = Math.max(LOWEST_SCALE, overshoot(rise));
    if (halos) halos.visible = isNight && opening > FREE_TO_MOVE;
  }

  add(root, bakeParts(shellParts(style, size)));
  add(root, bakeParts(backParts(style, size)), false);
  add(hinge, bakeParts(frontParts(style, size, door)));
  pose();

  return {
    root,
    get bodies() {
      return bodies;
    },
    exit: createBody(place.id, box(2.4, 0.5, 1.4), placement([door.x, ROOM_GROUND_HEIGHT, door.z])),
    get isOpen() {
      return opening > FREE_TO_MOVE;
    },
    open() {
      opening = 0;
      pose();
    },
    close() {
      furnishing++;
      root.removeFromParent();
      if (halos) disposeMaterial(halos.material as Material);
      [root, hinge, inside].forEach(empty);
    },
    setLook(look) {
      const isNightNow = isDark(look);
      const hasSameNodes = nodes.every(({ node: { id } }) => variants?.[id] === look.variants[id]);
      if (variants !== null && look.crown === crown && isNight === isNightNow && hasSameNodes) return;
      isNight = isNightNow;
      variants = look.variants;
      crown = look.crown;
      furnish();
      pose();
    },
    lightFor(next) {
      return isDark(next) ? { ...next.light, ...style.nightLight } : next.light;
    },
    animate(seconds) {
      if (opening === 1) return false;
      opening = Math.min(1, opening + seconds * OPENINGS_PER_SECOND);
      pose();
      return true;
    },
  };
}
