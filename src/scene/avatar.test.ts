import { Box3, BufferGeometry, Color, Group, Mesh, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DAY_COLORS } from '../core/look';
import { AVATAR_OPTIONS } from '../core/names';
import type { AvatarLook } from '../core/sheets';
import { createAvatar, createFigure, DEFAULT_LOOK, ROOM_AVATAR_SCALE } from './avatar';

const AT = { x: 3, z: -4 };
const DEFAULT_LOOK_VERTICES = 54760;
const BAKER_LOOK: AvatarLook = { skin: '#c98a5e', hairStyle: 'curly', hairColor: '#3a2420', top: '#ffffff', bottom: '#2f6fd0', accessory: 'cap' };
const BAKER_VERTICES = 51625;
const INES_LOOK: AvatarLook = { skin: '#f0c19c', hairStyle: 'bob', hairColor: '#c39bff', top: '#6a48b8', bottom: '#16918d', accessory: 'glasses' };
const INES_VERTICES = 34119;

function colorsOf(root: Group): Set<string> {
  const found = new Set<string>();
  root.traverse((node) => {
    const colors = node instanceof Mesh ? (node.geometry as BufferGeometry).getAttribute('color') : undefined;
    for (let index = 0; colors && index < colors.count; index++) {
      found.add(`#${new Color(colors.getX(index), colors.getY(index), colors.getZ(index)).getHexString()}`);
    }
  });
  return found;
}

function meshesOf(root: Group): number {
  let count = 0;
  root.traverse((node) => {
    if (node instanceof Mesh) count++;
  });
  return count;
}

function verticesOfColor(root: Group, hex: string): Vector3[] {
  const found: Vector3[] = [];
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const { position, color } = (node.geometry as BufferGeometry).attributes;
    for (let index = 0; color && index < position.count; index++) {
      if (new Color(color.getX(index), color.getY(index), color.getZ(index)).getHexString() === hex.slice(1)) {
        found.push(new Vector3(position.getX(index), position.getY(index), position.getZ(index)));
      }
    }
  });
  return found;
}

const boxOf = (look: AvatarLook, riding: boolean): Box3 => {
  const avatar = createAvatar(look);
  avatar.update({ at: { x: 0, z: 0 }, heading: null, riding }, 0);
  return new Box3().setFromObject(avatar.root.children[0], true);
};

function trianglesOf(root: Group): number {
  let count = 0;
  root.traverse((node) => {
    if (node instanceof Mesh) count += (node.geometry as BufferGeometry).getAttribute('position').count;
  });
  return count;
}

describe('createAvatar', () => {
  it('uses the colours of the chosen look', () => {
    const look = { ...DEFAULT_LOOK, skin: '#6b3f2a', hairColor: '#c39bff', top: '#ef4f3c', bottom: '#ffffff', accessory: 'none' } as const;

    expect([...colorsOf(createAvatar(look).root)]).toEqual(expect.arrayContaining([look.skin, look.hairColor, look.top, look.bottom]));
  });

  it('draws a different figure for every hair style, accessory, top shape and bottom shape', () => {
    const hair = AVATAR_OPTIONS.hairStyle.map((hairStyle) => trianglesOf(createAvatar({ ...DEFAULT_LOOK, hairStyle }).root));
    const accessories = AVATAR_OPTIONS.accessory.map((accessory) => trianglesOf(createAvatar({ ...DEFAULT_LOOK, accessory }).root));
    const tops = AVATAR_OPTIONS.topShape.map((topShape) => trianglesOf(createAvatar({ ...DEFAULT_LOOK, topShape }).root));
    const bottoms = AVATAR_OPTIONS.bottomShape.map((bottomShape) => trianglesOf(createAvatar({ ...DEFAULT_LOOK, bottomShape }).root));

    expect(new Set(hair).size).toBe(AVATAR_OPTIONS.hairStyle.length);
    expect(new Set(accessories).size).toBe(AVATAR_OPTIONS.accessory.length);
    expect(new Set(tops).size).toBe(AVATAR_OPTIONS.topShape.length);
    expect(new Set(bottoms).size).toBe(AVATAR_OPTIONS.bottomShape.length);
  });

  it('draws a look without shapes as a t-shirt and trousers, exactly as before the shapes', () => {
    const plain = trianglesOf(createAvatar(DEFAULT_LOOK).root);

    expect(plain).toBe(DEFAULT_LOOK_VERTICES);
    expect(trianglesOf(createAvatar({ ...DEFAULT_LOOK, topShape: 'tshirt', bottomShape: 'trousers' }).root)).toBe(plain);
  });

  it('keeps the hair, the top and the bottom in the colours of the look for every shape', () => {
    for (const topShape of AVATAR_OPTIONS.topShape) {
      for (const bottomShape of AVATAR_OPTIONS.bottomShape) {
        const look = { ...DEFAULT_LOOK, topShape, bottomShape, hairStyle: 'long', hairColor: '#c39bff', accessory: 'none' } as const;

        expect([...colorsOf(createAvatar(look).root)]).toEqual(expect.arrayContaining([look.top, look.bottom, look.hairColor]));
      }
    }
  });

  it('shows the skin on the legs under a skirt, and not under trousers', () => {
    const look = { ...DEFAULT_LOOK, skin: '#6b3f2a', bottom: '#ffffff', accessory: 'none' } as const;
    const legsOf = (bottomShape: AvatarLook['bottomShape']) => verticesOfColor(createFigure({ ...look, bottomShape }), look.skin).filter(({ y }) => y < 0.6).length;

    expect(legsOf('skirt')).toBeGreaterThan(0);
    expect(legsOf('trousers')).toBe(0);
  });

  it('shows the skin on the forearm with a t-shirt, and not with a sweatshirt or a shirt', () => {
    const look = { ...DEFAULT_LOOK, skin: '#6b3f2a', accessory: 'none' } as const;
    const forearmOf = (topShape: AvatarLook['topShape']) =>
      verticesOfColor(createFigure({ ...look, topShape }), look.skin).filter(({ x, y }) => Math.abs(x) > 0.5 && y > 1.04 && y < 1.15).length;

    expect(forearmOf('tshirt')).toBeGreaterThan(0);
    expect(forearmOf('sweatshirt')).toBe(0);
    expect(forearmOf('shirt')).toBe(0);
  });

  it('draws the hem of the sweatshirt over the whole hips with trousers and a skirt, so no stripe of the bottom colour shows, and not under dungarees', () => {
    const look = { ...DEFAULT_LOOK, top: '#ef4f3c', bottom: '#6a48b8', topShape: 'sweatshirt', accessory: 'none' } as const;
    const hemOf = (bottomShape: AvatarLook['bottomShape']) =>
      verticesOfColor(createFigure({ ...look, bottomShape }), look.top).filter(({ x, y, z }) => Math.abs(x) < 0.4 && y > 0.9 && y < 0.95 && Math.hypot(x, z) > 0.57);

    expect(hemOf('trousers').length).toBeGreaterThan(0);
    expect(hemOf('skirt').length).toBeGreaterThan(0);
    expect(hemOf('dungarees')).toEqual([]);
  });

  it.each(['skirt', 'dungarees'] as const)('keeps %s, long hair and the accessories close to the body, riding or on foot', (bottomShape) => {
    for (const riding of [false, true]) {
      const reference = boxOf({ ...DEFAULT_LOOK, hairStyle: 'long', bottomShape, topShape: 'sweatshirt', accessory: 'none' }, riding).expandByScalar(0.5);
      for (const accessory of ['headphones', 'cap'] as const) {
        const box = boxOf({ ...DEFAULT_LOOK, hairStyle: 'long', bottomShape, topShape: 'sweatshirt', accessory }, riding);

        expect(reference.containsBox(box)).toBe(true);
      }
      expect(boxOf(DEFAULT_LOOK, riding).expandByScalar(0.5).containsBox(boxOf({ ...DEFAULT_LOOK, hairStyle: 'long', bottomShape, topShape: 'shirt', accessory: 'none' }, riding))).toBe(true);
    }
  });

  it('keeps long hair behind the torso, never through it', () => {
    const hairVertices = verticesOfColor(createFigure({ ...DEFAULT_LOOK, hairStyle: 'long', hairColor: '#c39bff', accessory: 'none' }), '#c39bff');
    const inTorso = hairVertices.filter(({ x, y, z }) => y > 0.675 && y < 1.525 && Math.hypot(x, z) < 0.4 + ((1.525 - y) / 0.85) * 0.15 - 0.01);

    expect(hairVertices.length).toBeGreaterThan(0);
    expect(inTorso).toEqual([]);
  });

  it('redraws the body with a new look and forgets the old colours', () => {
    const avatar = createAvatar(DEFAULT_LOOK);
    avatar.setLook({ ...DEFAULT_LOOK, skin: '#6b3f2a', top: '#ef4f3c', accessory: 'none', topShape: 'shirt', bottomShape: 'skirt', hairStyle: 'short' });
    const colors = colorsOf(avatar.root);

    expect(colors).toContain('#6b3f2a');
    expect(colors).toContain('#ef4f3c');
    expect(colors).not.toContain(DEFAULT_LOOK.skin);
    expect(colors).not.toContain(DEFAULT_LOOK.top);
    expect(trianglesOf(avatar.root)).toBe(
      trianglesOf(createAvatar({ ...DEFAULT_LOOK, skin: '#6b3f2a', top: '#ef4f3c', accessory: 'none', topShape: 'shirt', bottomShape: 'skirt', hairStyle: 'short' }).root),
    );
  });

  it('keeps its root, scooter and arm spread, frees the old geometries and does not grow', () => {
    const avatar = createAvatar(DEFAULT_LOOK);
    const [figure] = avatar.root.children;
    const [scooter] = figure.children;
    const meshes = meshesOf(avatar.root);
    const dispose = vi.spyOn(BufferGeometry.prototype, 'dispose');
    const bodyMeshes = meshesOf(figure.children[1] as Group);
    avatar.setLook({ ...DEFAULT_LOOK, bottomShape: 'dungarees' });
    const disposed = dispose.mock.calls.length;
    dispose.mockRestore();
    const spreads: number[] = [];
    figure.children[1].traverse((node) => {
      if (node instanceof Group && node.rotation.z !== 0) spreads.push(node.rotation.z);
    });

    expect(disposed).toBe(bodyMeshes);
    expect(meshesOf(avatar.root)).toBe(meshes);
    expect(avatar.root.children).toHaveLength(2);
    expect(avatar.root.children[0]).toBe(figure);
    expect(figure.children[0]).toBe(scooter);
    expect(figure.children).toHaveLength(2);
    expect(spreads.sort()).toEqual([-0.35, 0.35]);
  });

  it('keeps swinging and riding after the look changes', () => {
    const avatar = createAvatar(DEFAULT_LOOK);
    avatar.setLook({ ...DEFAULT_LOOK, topShape: 'sweatshirt' });
    avatar.update({ at: AT, heading: { x: 0, z: 1 }, riding: false }, 0.1);
    const swinging = new Box3().setFromObject(avatar.root.children[0], true);
    avatar.update({ at: AT, heading: null, riding: true }, 0);
    const [figure] = avatar.root.children;

    expect(figure.children[0].visible).toBe(true);
    expect(new Box3().setFromObject(figure, true).max.y).toBeGreaterThan(swinging.max.y);
  });

  it('stands still facing +z with no scooter, and goes back to its pose when it is not still any more', () => {
    const avatar = createAvatar(DEFAULT_LOOK);
    const [figure] = avatar.root.children;
    const tilt = () => {
      let most = 0;
      figure.children[1].traverse((node) => {
        if (node instanceof Group) most = Math.max(most, Math.abs(node.rotation.x));
      });
      return most;
    };
    for (let frame = 0; frame < 30; frame++) avatar.update({ at: AT, heading: { x: 1, z: 0 }, riding: false }, 1 / 30);

    avatar.setStill(true);
    expect(figure.rotation.y).toBe(0);
    expect(figure.children[0].visible).toBe(false);
    expect(figure.children[1].position.y).toBe(0);
    expect(tilt()).toBe(0);
    avatar.update({ at: AT, heading: { x: 1, z: 0 }, riding: true }, 1);
    expect([figure.rotation.y, figure.children[0].visible, figure.children[1].position.y, tilt()]).toEqual([0, false, 0, 0]);
    expect([figure.position.x, figure.position.z]).toEqual([3, -4]);

    avatar.setStill(false);
    avatar.update({ at: AT, heading: { x: 1, z: 0 }, riding: true }, 1);
    expect(figure.children[0].visible).toBe(true);
    expect(figure.rotation.y).toBeGreaterThan(1);
  });

  it('turns to the angle it is given only while it stands still, and starts again from the front each time it stands up', () => {
    const avatar = createAvatar(DEFAULT_LOOK);
    const [figure] = avatar.root.children;

    avatar.setFacing(1);
    expect(figure.rotation.y).toBe(0);

    avatar.setStill(true);
    avatar.setFacing(1.2);
    expect(figure.rotation.y).toBe(1.2);
    avatar.setStill(true);
    avatar.setLook({ ...DEFAULT_LOOK, hairStyle: 'long' });
    expect(figure.rotation.y).toBe(1.2);

    avatar.setStill(false);
    avatar.setFacing(2);
    expect(figure.rotation.y).toBe(1.2);
    avatar.setStill(true);
    expect(figure.rotation.y).toBe(0);
  });

  describe('hair with accessories', () => {
    const HEAD = new Vector3(0, 2.25, 0);
    const CAP_BLUE = '#2f6fd0';
    const verticesAroundHead = (look: AvatarLook, hex: string) => verticesOfColor(createFigure(look), hex).map((vertex) => vertex.sub(HEAD));
    const lookWith = (accessory: AvatarLook['accessory'], hairStyle: AvatarLook['hairStyle']): AvatarLook => ({ ...DEFAULT_LOOK, bottom: '#ffffff', accessory, hairStyle });

    it('puts a bigger cap over curly hair, so that no curl comes out of the dome, and leaves the cap on other hair as it was', () => {
      const curly = lookWith('cap', 'curly');
      const domeRadius = 0.98 * 1.28;
      const rim = 0.2 + domeRadius * Math.cos(Math.PI * 0.42);
      const curls = verticesAroundHead(curly, curly.hairColor).filter(({ y }) => y > rim);

      expect(curls.length).toBeGreaterThan(0);
      expect(curls.filter((vertex) => vertex.distanceTo(new Vector3(0, 0.2, 0)) > domeRadius + 0.01)).toEqual([]);
      expect(Math.max(...verticesAroundHead(curly, CAP_BLUE).map(({ y }) => y))).toBeCloseTo(0.2 + domeRadius);
      expect(Math.max(...verticesAroundHead(lookWith('cap', 'bob'), CAP_BLUE).map(({ y }) => y))).toBeCloseTo(0.2 + 0.98);
    });

    it('holds the brim of the cap in front of curly hair, further out than for other hair', () => {
      const brimFront = (hairStyle: AvatarLook['hairStyle']) => Math.max(...verticesAroundHead(lookWith('cap', hairStyle), CAP_BLUE).map(({ z }) => z));

      expect(brimFront('curly')).toBeGreaterThan(brimFront('bob') + 0.2);
    });

    it('puts the headphones around curly hair, band above it and cups beside it', () => {
      const curly = lookWith('headphones', 'curly');
      const hair = verticesAroundHead(curly, curly.hairColor);
      const coral = verticesAroundHead(curly, DAY_COLORS.coral);
      const bandInside = Math.min(...coral.filter(({ y }) => y > 0.45).map((vertex) => vertex.length()));
      const cupInside = Math.min(...coral.filter(({ x, y }) => Math.abs(x) > 0.9 && Math.abs(y) < 0.35).map(({ x }) => Math.abs(x)));

      expect(bandInside).toBeGreaterThanOrEqual(Math.max(...hair.filter(({ y }) => y > 0.45).map((vertex) => vertex.length())));
      expect(cupInside).toBeGreaterThanOrEqual(Math.max(...hair.map(({ x }) => Math.abs(x))));
      expect(Math.max(...verticesAroundHead(lookWith('headphones', 'bob'), DAY_COLORS.coral).map(({ x }) => Math.abs(x)))).toBeLessThan(1.2);
    });

    it('shows a tuft over the forehead with short hair, and no lock hanging beside the face with long hair', () => {
      const hairOf = (hairStyle: AvatarLook['hairStyle']) => {
        const look: AvatarLook = { ...lookWith('none', hairStyle), hairColor: '#c39bff' };
        return verticesAroundHead(look, look.hairColor);
      };
      const bobFront = Math.max(...hairOf('bob').map(({ z }) => z));
      const beside = ({ x, y, z }: Vector3) => Math.abs(x) > 0.75 && y < -0.8 && z > -0.3;

      expect(Math.max(...hairOf('short').map(({ z }) => z))).toBeGreaterThan(bobFront + 0.1);
      expect(hairOf('long').filter(beside)).toEqual([]);
      expect(hairOf('short').filter(beside)).toEqual([]);
    });
  });

  it('stands on the ground at its place, 0.72 of its full size, and taller on the scooter', () => {
    const { root, update } = createAvatar(DEFAULT_LOOK);
    const [figure, shadow] = root.children;
    update({ at: AT, heading: null, riding: false }, 0);
    const walking = new Box3().setFromObject(figure, true);
    update({ at: AT, heading: null, riding: true }, 0);
    const riding = new Box3().setFromObject(figure, true);

    expect([figure.position.x, figure.position.z]).toEqual([3, -4]);
    expect(Math.hypot(shadow.position.x - 3, shadow.position.z + 4)).toBeLessThan(1);
    expect(figure.scale.x).toBe(0.72);
    expect(walking.min.y).toBeGreaterThanOrEqual(0);
    expect(walking.min.y).toBeLessThan(0.2);
    expect(riding.max.y - walking.max.y).toBeCloseTo(0.36 * 0.72);
  });

  it('turns the short way towards where it goes', () => {
    const { root, update } = createAvatar(DEFAULT_LOOK);
    const [figure] = root.children;
    const turnTo = (x: number, z: number) => {
      for (let frame = 0; frame < 60; frame++) update({ at: AT, heading: { x, z }, riding: true }, 1 / 60);
    };

    turnTo(-0.1, -1);
    expect(figure.rotation.y).toBeCloseTo(-Math.PI + 0.0997, 2);
    turnTo(0.1, -1);
    expect(figure.rotation.y).toBeCloseTo(-Math.PI - 0.0997, 2);
  });

  it('swings the legs only while it walks', () => {
    const { root, update } = createAvatar(DEFAULT_LOOK);
    const tilts = () => {
      const found: number[] = [];
      root.traverse((node) => {
        if (node instanceof Group) found.push(Math.abs(node.rotation.x));
      });
      return Math.max(...found);
    };

    update({ at: AT, heading: { x: 0, z: 1 }, riding: false }, 0.1);
    expect(tilts()).toBeGreaterThan(0.5);
    update({ at: AT, heading: null, riding: false }, 0.05);
    expect(tilts()).toBe(0);
  });
});

describe('createFigure', () => {
  it('is a person standing still, in the colours of the look and in two meshes', () => {
    const figure = createFigure({ ...DEFAULT_LOOK, top: '#ef4f3c' });
    const { min, max } = new Box3().setFromObject(figure);

    expect(figure.children).toHaveLength(2);
    expect(colorsOf(figure)).toContain('#ef4f3c');
    expect(min.y).toBeGreaterThan(-0.2);
    expect(max.y).toBeGreaterThan(2);
  });

  it('draws the residents with the same number of vertices as before the shapes', () => {
    expect(trianglesOf(createFigure(BAKER_LOOK))).toBe(BAKER_VERTICES);
    expect(trianglesOf(createFigure(INES_LOOK))).toBe(INES_VERTICES);
  });

  it('draws the shapes of the player on a figure too', () => {
    const plain = trianglesOf(createFigure(DEFAULT_LOOK));
    const shaped = AVATAR_OPTIONS.bottomShape.map((bottomShape) => trianglesOf(createFigure({ ...DEFAULT_LOOK, topShape: 'shirt', bottomShape })));

    expect(new Set(shaped).size).toBe(3);
    expect(shaped).not.toContain(plain);
  });
});

describe('the costume pieces on the player', () => {
  const CAT_ORANGE = '#f28c28';
  const HAIR_PURPLE = '#c39bff';
  const WHOLE_CAT = { ...DEFAULT_LOOK, headPiece: 'cat', bodyPiece: 'cat', backPiece: 'cat' } as const;
  const countOf = (look: Partial<AvatarLook>) => trianglesOf(createFigure({ ...DEFAULT_LOOK, ...look }));

  it('draws different figures with a head, a body and a back piece', () => {
    const plain = trianglesOf(createAvatar(DEFAULT_LOOK).root);
    const dressed = (['headPiece', 'bodyPiece', 'backPiece'] as const).map((place) => trianglesOf(createAvatar({ ...DEFAULT_LOOK, [place]: 'cat' }).root));

    expect(new Set([plain, ...dressed]).size).toBe(4);
  });

  it('hides the cap and the headphones under a head piece but keeps the glasses', () => {
    const bare = countOf({ headPiece: 'cat', accessory: 'none' });

    expect(countOf({ headPiece: 'cat', accessory: 'headphones' })).toBe(bare);
    expect(countOf({ headPiece: 'cat', accessory: 'cap' })).toBe(bare);
    expect(countOf({ headPiece: 'cat', accessory: 'glasses' }) - bare).toBe(countOf({ accessory: 'glasses' }) - countOf({ accessory: 'none' }));
    expect(countOf({ headPiece: 'cat', accessory: 'glasses' })).toBeGreaterThan(bare);
  });

  it('paints the suit over top and bottom', () => {
    const look = { ...DEFAULT_LOOK, top: '#6a48b8', bottom: '#16918d', accessory: 'none', bodyPiece: 'cat' } as const;

    for (const topShape of AVATAR_OPTIONS.topShape) {
      for (const bottomShape of AVATAR_OPTIONS.bottomShape) {
        const colors = colorsOf(createFigure({ ...look, topShape, bottomShape }));

        expect(colors).toContain(CAT_ORANGE);
        expect(colors).not.toContain(look.top);
        expect(colors).not.toContain(look.bottom);
      }
    }
  });

  it('draws the same suit for every top and bottom shape', () => {
    const counts = AVATAR_OPTIONS.topShape.flatMap((topShape) => AVATAR_OPTIONS.bottomShape.map((bottomShape) => countOf({ topShape, bottomShape, bodyPiece: 'cat' })));

    expect(new Set(counts).size).toBe(1);
  });

  it.each(AVATAR_OPTIONS.hairStyle)('keeps the %s hair under ears that stick out of it', (hairStyle) => {
    const look = { ...DEFAULT_LOOK, hairStyle, hairColor: HAIR_PURPLE, accessory: 'none' } as const;
    const withEars = createFigure({ ...look, headPiece: 'cat' });
    const hair = verticesOfColor(withEars, HAIR_PURPLE);

    expect(hair.length).toBeGreaterThanOrEqual(verticesOfColor(createFigure(look), HAIR_PURPLE).length);
    expect(Math.max(...verticesOfColor(withEars, CAT_ORANGE).map(({ y }) => y))).toBeGreaterThan(Math.max(...hair.map(({ y }) => y)));
  });

  it('follows the scooter with the back piece', () => {
    const look = { ...DEFAULT_LOOK, accessory: 'none' } as const;
    const bodyBox = (bodyLook: AvatarLook, riding: boolean) => {
      const avatar = createAvatar(bodyLook);
      avatar.update({ at: { x: 0, z: 0 }, heading: null, riding }, 0);
      return new Box3().setFromObject(avatar.root.children[0].children[1], true);
    };
    const walking = bodyBox({ ...look, backPiece: 'cat' }, false);
    const riding = bodyBox({ ...look, backPiece: 'cat' }, true);

    expect(walking.min.z).toBeLessThan(bodyBox(look, false).min.z);
    expect(riding.min.y - walking.min.y).toBeCloseTo(0.36);
    expect(riding.min.z).toBeCloseTo(walking.min.z);
  });

  it('rebuilds with setLook and frees the old geometry', () => {
    const avatar = createAvatar(WHOLE_CAT);
    const bodyMeshes = meshesOf(avatar.root.children[0].children[1] as Group);
    const dispose = vi.spyOn(BufferGeometry.prototype, 'dispose');
    avatar.setLook(DEFAULT_LOOK);
    const disposed = dispose.mock.calls.length;
    dispose.mockRestore();

    expect(disposed).toBe(bodyMeshes);
    expect(trianglesOf(avatar.root)).toBe(DEFAULT_LOOK_VERTICES);
    expect(colorsOf(avatar.root)).not.toContain(CAT_ORANGE);
    avatar.setLook(WHOLE_CAT);
    expect(trianglesOf(avatar.root)).toBe(trianglesOf(createAvatar(WHOLE_CAT).root));
  });

  it('draws the pieces in the same place every time', () => {
    const first = new Box3().setFromObject(createFigure(WHOLE_CAT), true);

    expect(new Box3().setFromObject(createFigure(WHOLE_CAT), true)).toEqual(first);
  });
});

describe('the size of the avatar', () => {
  it('is bigger in a room', () => {
    const avatar = createAvatar(DEFAULT_LOOK);
    const heightOf = () => new Box3().setFromObject(avatar.root).getSize(new Vector3()).y;
    const inCity = heightOf();
    avatar.setScale(ROOM_AVATAR_SCALE);

    expect(heightOf()).toBeGreaterThan(inCity * 1.2);
  });
});
