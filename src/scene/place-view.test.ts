import { Box3, Group, Mesh, Scene, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { BASE_LOOK } from '../core/look';
import type { PlaceSheet } from '../core/sheets';
import { tinyCatalog } from '../test/tiny-catalog';
import { createPalette, slotCoordinate } from './palette';
import { createPlaceView } from './place-view';

const { park } = loadCatalog().places;
const lookWith = (variants: Record<string, string>) => ({ ...BASE_LOOK, variants });

function build(place: PlaceSheet = park) {
  const view = createPlaceView(place, createPalette());
  view.setLook(BASE_LOOK);
  const [hinge, inside] = view.root.children.filter((child): child is Group => child instanceof Group);
  return { view, hinge, inside };
}

function meshesOf(root: Group): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((node) => {
    if (node instanceof Mesh) meshes.push(node);
  });
  return meshes;
}

describe('createPlaceView', () => {
  it('is open from the start, with few meshes and a solid for each piece of furniture', () => {
    const { view, hinge, inside } = build();

    expect(view.isOpen).toBe(true);
    expect(hinge.rotation.x).toBeCloseTo(Math.PI / 2);
    expect(inside.visible).toBe(true);
    expect(inside.scale.y).toBeCloseTo(1);
    expect(meshesOf(view.root).length).toBeLessThanOrEqual(7);
    expect(view.bodies.map(({ id }) => id)).toEqual(park.interior!.nodes.map(({ id }) => id));
    expect(new Vector3().setFromMatrixPosition(view.exit.mesh.matrixWorld)).toMatchObject({ x: park.interior!.entry.x, z: 9.4 });
  });

  it('opens by lowering the facade first and raising the furniture after', () => {
    const { view, hinge, inside } = build();
    view.open();
    expect(hinge.rotation.x).toBe(0);
    expect(inside.visible).toBe(false);
    expect(view.isOpen).toBe(false);

    view.animate(0.4);
    expect(hinge.rotation.x).toBeGreaterThan(0.3);
    expect(inside.visible).toBe(false);

    let frames = 0;
    while (view.animate(0.02)) frames++;
    expect(frames).toBeLessThan(60);
    expect(view.isOpen).toBe(true);
    expect(inside.scale.y).toBeCloseTo(1);
    expect(view.animate(0.02)).toBe(false);
  });

  it('opens at once when asked to skip the movement', () => {
    const { view, hinge, inside } = build();
    view.open();
    view.animate(Infinity);

    expect(view.isOpen).toBe(true);
    expect(hinge.rotation.x).toBeCloseTo(Math.PI / 2);
    expect(inside.scale.y).toBeCloseTo(1);
  });

  it('draws the furniture again only when a variant of its own changes', () => {
    const { view, inside } = build();
    const [before] = inside.children;

    view.setLook(lookWith({ 'house-1': 'hidden' }));
    expect(inside.children[0]).toBe(before);
    view.setLook(lookWith({ freezer: 'hidden' }));
    expect(inside.children[0]).not.toBe(before);
    expect(view.bodies.map(({ id }) => id)).not.toContain('freezer');
  });

  it('keeps the shadows off the sky at the back of the case only', () => {
    const { view } = build();
    const shaded = meshesOf(view.root).filter(({ material }) => material === meshesOf(view.root)[0].material);
    const [sky, ...others] = shaded.filter(({ receiveShadow }) => !receiveShadow);
    const { max } = new Box3().setFromObject(sky);

    expect(others).toEqual([]);
    expect(max.z).toBeLessThan(-2);
  });

  it('dresses the plants around the park with the crown of the look', () => {
    const { view, inside } = build();
    const slotsOf = () => {
      const { geometry } = inside.children[0] as Mesh;
      const [position, uv] = ['position', 'uv'].map((name) => geometry.getAttribute(name));
      return new Set(Array.from({ length: uv.count }, (_, index) => index).flatMap((index) => (position.getZ(index) < -0.5 ? [uv.getX(index)] : [])));
    };
    const white = Math.fround(slotCoordinate('white'));
    expect(slotsOf().has(white)).toBe(false);

    view.setLook({ ...BASE_LOOK, crown: 'snow' });
    expect(slotsOf().has(white)).toBe(true);
    view.setLook({ ...BASE_LOOK, crown: 'autumn' });
    expect(slotsOf().has(Math.fround(slotCoordinate('leaves')))).toBe(false);
  });

  it('leaves the scene and frees every geometry when it closes', () => {
    const { view } = build();
    const scene = new Scene().add(view.root);
    const freed = vi.fn();
    const meshes = meshesOf(view.root);
    for (const { geometry } of meshes) geometry.addEventListener('dispose', freed);
    view.close();

    expect(scene.children).toHaveLength(0);
    expect(freed).toHaveBeenCalledTimes(meshes.length);
  });

  it('draws also a place without a style of its own', () => {
    const { view } = build(tinyCatalog().places.home);

    expect(view.bodies.map(({ id }) => id)).toEqual(['home-plant']);
  });
});
