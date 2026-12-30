import { Mesh, Ray, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import type { Actor } from '../core/spots';
import { createCast } from './cast';
import { createPalette } from './palette';
import { distanceTo } from './pick';

const catalog = loadCatalog();
const nilo: Actor & { point: { x: number; z: number } } = { kind: 'resident', id: 'nilo', at: { area: 'park', x: 1, z: 4 }, point: { x: 1, z: 4 } };
const flower: typeof nilo = { kind: 'object', id: 'lost-flower', shape: 'flower', at: { area: 'park', x: -3, z: 8 }, point: { x: -3, z: 8 } };

const createTestCast = () => createCast(catalog, createPalette(), 'green');
const towards = (x: number) => new Ray(new Vector3(x, 1, 30), new Vector3(0, 0, -1));

describe('createCast', () => {
  it('draws who and what is there with two meshes each, and gives each a solid to tap', () => {
    const cast = createTestCast();
    expect(cast.show([], 1)).toBe(false);
    expect(cast.bodies).toEqual([]);
    expect(cast.show([nilo, flower], 1)).toBe(true);
    expect(cast.root.children.map(({ position: { x, z }, children }) => [x, z, children.length])).toEqual([
      [1, 4, 2],
      [-3, 8, 2],
    ]);
    expect(cast.bodies.map(({ id }) => id)).toEqual(['nilo', 'lost-flower']);
    expect(distanceTo(towards(1), cast.bodies[0].mesh)).toBeCloseTo(25.25);
    expect(distanceTo(towards(3), cast.bodies[0].mesh)).toBeNull();
  });

  it('keeps who has not moved, and frees who has gone', () => {
    const cast = createTestCast();
    cast.show([nilo, flower], 1);
    const [figure, object] = cast.root.children;
    const freed = vi.fn();
    for (const child of object.children) if (child instanceof Mesh) child.geometry.addEventListener('dispose', freed);

    expect(cast.show([{ ...nilo }, { ...flower }], 1)).toBe(false);
    expect(cast.show([nilo], 1)).toBe(true);
    expect(cast.root.children).toEqual([figure]);
    expect(freed).toHaveBeenCalledTimes(2);
  });

  it('puts who is on a balcony at its height, with the solid to tap, and draws again who changes floor', () => {
    const cast = createTestCast();
    cast.show([nilo], 1);
    const [{ position }] = cast.root.children;
    const ground = position.y;

    expect(cast.show([{ ...nilo, height: 5 }], 1)).toBe(true);
    expect(cast.root.children.map((child) => child.position.y)).toEqual([ground + 5]);
    expect(distanceTo(towards(1), cast.bodies[0].mesh)).toBeNull();
    expect(cast.show([{ ...nilo, height: 5 }], 1)).toBe(false);
  });

  it('draws again who has moved or changed size', () => {
    const cast = createTestCast();
    cast.show([nilo], 1);

    expect(cast.show([{ ...nilo, point: { x: 2, z: 4 } }], 1)).toBe(true);
    expect(cast.root.children.map(({ position }) => position.x)).toEqual([2]);
    expect(cast.show([{ ...nilo, point: { x: 2, z: 4 } }], 0.72)).toBe(true);
    expect(cast.root.children.map(({ scale }) => scale.x)).toEqual([0.72]);
  });

  it('turns the back of who is turned, in the same place and with the same solid to tap, and draws again who only turns', () => {
    const cast = createTestCast();
    cast.show([nilo], 1);
    const [figure] = cast.root.children;
    const solid = distanceTo(towards(1), cast.bodies[0].mesh);
    expect(figure.rotation.y).toBe(0);

    expect(cast.show([{ ...nilo, isTurned: true }], 1)).toBe(true);
    expect(cast.root.children).toHaveLength(1);
    expect(cast.root.children[0].rotation.y).toBeCloseTo(Math.PI);
    expect(cast.root.children[0].position).toEqual(figure.position);
    expect(distanceTo(towards(1), cast.bodies[0].mesh)).toBe(solid);
    expect(cast.show([{ ...nilo, isTurned: true }], 1)).toBe(false);
    expect(cast.show([nilo], 1)).toBe(true);
    expect(cast.root.children[0].rotation.y).toBe(0);
  });
});
