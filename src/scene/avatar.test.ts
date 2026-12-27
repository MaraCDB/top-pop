import { Box3, Color, Group, Mesh, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { AVATAR_OPTIONS } from '../core/names';
import { createAvatar, createFigure, DEFAULT_LOOK, ROOM_AVATAR_SCALE } from './avatar';

const AT = { x: 3, z: -4 };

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

  it('draws a different figure for every hair style and every accessory', () => {
    const hair = AVATAR_OPTIONS.hairStyle.map((hairStyle) => trianglesOf(createAvatar({ ...DEFAULT_LOOK, hairStyle }).root));
    const accessories = AVATAR_OPTIONS.accessory.map((accessory) => trianglesOf(createAvatar({ ...DEFAULT_LOOK, accessory }).root));

    expect(new Set(hair).size).toBe(AVATAR_OPTIONS.hairStyle.length);
    expect(new Set(accessories).size).toBe(AVATAR_OPTIONS.accessory.length);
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
