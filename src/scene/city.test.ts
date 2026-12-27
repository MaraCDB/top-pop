import { AdditiveBlending, Box3, Mesh, Texture, Vector3, type Object3D } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { toWorld } from '../core/geometry';
import { BASE_LOOK } from '../core/look';
import { openPieces } from '../core/movement';
import { listVisitables } from '../core/spots';
import { tinyCatalog } from '../test/tiny-catalog';
import { createCity, listPlants, type City } from './city';
import { createPalette, outlineMaterial } from './palette';
import { createSignTexture } from './sign-texture';

vi.mock('./sign-texture', () => ({ createSignTexture: vi.fn() }));

const catalog = loadCatalog();

async function build(source = catalog, signal = new AbortController().signal, look = BASE_LOOK): Promise<City> {
  const city = createCity(source, [], createPalette(), look, signal);
  for (const step of city.groups.flat()) await step();
  return city;
}

function meshesOf(root: Object3D): Mesh[] {
  const meshes: Mesh[] = [];
  root.traverse((node) => {
    if (node instanceof Mesh) meshes.push(node);
  });
  return meshes;
}

const verticesDrawn = (root: Object3D) =>
  meshesOf(root).reduce((sum, { geometry }) => sum + Math.min(geometry.drawRange.count, geometry.index?.count ?? geometry.getAttribute('position').count), 0);

beforeEach(() => {
  vi.mocked(createSignTexture).mockImplementation(async () => new Texture() as Awaited<ReturnType<typeof createSignTexture>>);
});

describe('listPlants', () => {
  it('lists the plants in the order of the sheets and leaves the rest out', () => {
    const { town } = tinyCatalog().pieces;
    const nodes = ['tree-2', 'bench-1', 'flower-1', 'tree-1', 'pine-house'].map((id) => ({ id, shape: 'tree' as const, x: 0, z: 0 }));

    expect(listPlants([{ ...town, nodes }])).toEqual(['tree-2', 'flower-1', 'tree-1']);
  });
});

describe('createCity', () => {
  it('makes nothing before its steps run', () => {
    expect(meshesOf(createCity(catalog, [], createPalette(), BASE_LOOK, new AbortController().signal).root)).toHaveLength(0);
  });

  it('draws the whole town with few meshes', async () => {
    const { root } = await build();
    const { min, max } = new Box3().setFromObject(root);

    expect(meshesOf(root).length).toBeLessThan(80);
    expect(max.x - min.x).toBeGreaterThan(100);
    expect(max.z - min.z).toBeGreaterThan(50);
  });

  it('offers for a tap every place, every house of a friend and every roll, each with its front', async () => {
    const { targets } = await build();
    const ids = targets.map(({ target }) => target.id);
    const sortedKeys = (things: { kind: string; id: string }[]) => things.map(({ kind, id }) => `${kind} ${id}`).sort();
    expect(sortedKeys(targets.map(({ target }) => target))).toEqual(sortedKeys(listVisitables(catalog, [])));
    expect(ids).toEqual(expect.arrayContaining(['school', 'house-7', 'roll-east', 'roll-west']));
    expect(new Set(ids).size).toBe(ids.length);
    for (const { target, bounds, front } of targets) {
      const door = toWorld(catalog.pieces[front.area].anchor, front);
      expect(bounds.distanceToPoint(new Vector3(door.x, 0, door.z)), target.id).toBeLessThan(4);
    }
    const { at, door } = catalog.places.school;
    const school = targets.find(({ target }) => target.id === 'school')!;
    expect(school.target.kind).toBe('place');
    expect(school.front).toEqual({ area: 'town', ...door });
    expect(school.bounds.containsPoint(new Vector3(at.x, 1, at.z))).toBe(true);
  });

  it('puts the things of a turned piece where the piece is', async () => {
    const source = tinyCatalog();
    source.pieces.town.anchor = { x: 100, z: 50, angle: 90 };
    const { targets } = await build(source);

    const { x, z } = toWorld(source.pieces.town.anchor, source.places.home.at);
    expect(targets[0].bounds.containsPoint(new Vector3(x, 1, z))).toBe(true);
  });

  it('draws only the first plants, and all of them again', async () => {
    const { root, showPlants } = await build();
    const plants = listPlants(openPieces(catalog, []));
    showPlants(plants.length);
    const all = verticesDrawn(root);

    showPlants(30);
    const some = verticesDrawn(root);
    showPlants(0);
    const none = verticesDrawn(root);
    showPlants(plants.length);

    expect(none).toBeGreaterThan(0);
    expect(some).toBeGreaterThan(none);
    expect(all).toBeGreaterThan(some);
    expect(verticesDrawn(root)).toBe(all);
  });

  it('keeps every outline, only the near ones or none', async () => {
    const { root, showOutlines } = await build();
    const outlines = meshesOf(root).filter(({ material }) => material === outlineMaterial);
    const count = () => outlines.filter(({ visible }) => visible).length;

    showOutlines('near', { x: -22, z: 0.6 });
    const near = count();
    showOutlines('all', { x: -22, z: 0.6 });

    expect(count()).toBe(outlines.length);
    expect(near).toBeLessThan(outlines.length);
    showOutlines('none', { x: -22, z: 0.6 });
    expect(outlineMaterial.visible).toBe(false);
    showOutlines('all', { x: -22, z: 0.6 });
    expect(outlineMaterial.visible).toBe(true);
  });

  it('turns the blades and the star as time passes', async () => {
    const { root, animate } = await build();
    const turned = () => {
      let count = 0;
      root.traverse(({ rotation }) => (count += rotation.z !== 0 || rotation.y !== 0 ? 1 : 0));
      return count;
    };
    const still = turned();

    animate(1);

    expect(turned() - still).toBe(2);
  });

  it('shows the light under the lamps only while the lamps are lit, with one mesh for the whole town', async () => {
    const { root, applyLook } = await build();
    const halos = meshesOf(root).filter(({ visible }) => !visible);
    expect(halos).toHaveLength(1);

    applyLook({ ...BASE_LOOK, glow: { ...BASE_LOOK.glow, lamp: 1 } });
    expect(halos[0].visible).toBe(true);
    applyLook(BASE_LOOK);
    expect(halos[0].visible).toBe(false);
  });

  it('takes away the light under a lamp that a look hides, and brings it back', async () => {
    const source = loadCatalog();
    const lamp = source.pieces.town.nodes.find(({ shape }) => shape === 'street-lamp')!;
    source.seasons.winter.layer.variants = { [lamp.id]: 'hidden' };
    const { root, applyLook } = await build(source);
    const lit = { ...BASE_LOOK, glow: { ...BASE_LOOK.glow, lamp: 1 } };
    const [halo] = meshesOf(root).filter(({ visible }) => !visible);
    const freed = vi.fn();
    halo.geometry.addEventListener('dispose', freed);
    const litLamps = () =>
      meshesOf(root)
        .filter(({ visible, material }) => visible && 'blending' in material && material.blending === AdditiveBlending)
        .map(({ geometry }) => geometry.getAttribute('position').count / 4);

    applyLook(lit);
    expect(litLamps()).toEqual([24]);
    applyLook({ ...lit, variants: { [lamp.id]: 'hidden' } });
    expect(litLamps()).toEqual([23]);
    expect(freed).toHaveBeenCalledOnce();
    applyLook(lit);
    expect(litLamps()).toEqual([24]);
  });

  it('dresses the plants with the crown of the look it is built with', async () => {
    const green = await build();
    const snowy = await build(catalog, undefined, { ...BASE_LOOK, crown: 'snow' });

    expect(verticesDrawn(snowy.root)).not.toBe(verticesDrawn(green.root));
  });

  describe('with nodes that a look can change', () => {
    const CHANGEABLE = ['house-1', 'windmill', 'tree-1'];
    const lookWith = (variants: Record<string, string>) => ({ ...BASE_LOOK, variants });

    function changeableCatalog() {
      const source = loadCatalog();
      source.seasons.winter.layer.variants = Object.fromEntries(CHANGEABLE.map((id) => [id, 'hidden']));
      return source;
    }

    it('draws again only the nodes whose variant is new, and frees the old drawing', async () => {
      const { root, targets, applyLook } = await build(changeableCatalog());
      const before = meshesOf(root);
      const all = verticesDrawn(root);
      const freed = vi.fn();
      for (const { geometry } of before) geometry.addEventListener('dispose', freed);
      const hasHouse = () => targets.some(({ target }) => target.id === 'house-1');

      expect(applyLook(BASE_LOOK)).toBe(false);
      expect(applyLook(lookWith({ 'house-1': 'hidden' }))).toBe(true);
      const after = meshesOf(root);
      const removed = before.filter((mesh) => !after.includes(mesh));
      expect(removed.length).toBeGreaterThan(0);
      expect(removed.length).toBeLessThanOrEqual(3);
      expect(after.every((mesh) => before.includes(mesh))).toBe(true);
      expect(freed).toHaveBeenCalledTimes(removed.length);
      expect(hasHouse()).toBe(false);

      expect(applyLook(lookWith({ 'house-1': 'hidden' }))).toBe(false);
      expect(applyLook(BASE_LOOK)).toBe(true);
      expect(hasHouse()).toBe(true);
      expect(verticesDrawn(root)).toBe(all);
    });

    it('starts with the variants of its look and stops turning what is hidden', async () => {
      const { root, targets, animate, applyLook } = await build(changeableCatalog(), undefined, lookWith({ 'house-1': 'hidden', windmill: 'hidden' }));
      const turned = () => {
        let count = 0;
        root.traverse(({ rotation }) => (count += rotation.z !== 0 ? 1 : 0));
        return count;
      };
      expect(targets.some(({ target }) => target.id === 'house-1')).toBe(false);
      const still = turned();
      animate(1);
      expect(turned()).toBe(still);

      applyLook(BASE_LOOK);
      animate(1);
      expect(turned()).toBe(still + 1);
    });

    it('keeps the number of plants of the quality for a plant that can change', async () => {
      const { root, showPlants, applyLook } = await build(changeableCatalog());
      showPlants(0);
      const none = verticesDrawn(root);

      applyLook(lookWith({ 'tree-1': 'hidden' }));
      showPlants(0);
      expect(verticesDrawn(root)).toBe(none);
      applyLook(BASE_LOOK);
      showPlants(0);
      expect(verticesDrawn(root)).toBe(none);
      showPlants(1);
      expect(verticesDrawn(root)).toBeGreaterThan(none);
    });
  });

  it('throws away the sign that arrives after the work was stopped', async () => {
    const work = new AbortController();
    const texture = new Texture();
    const dispose = vi.spyOn(texture, 'dispose');
    vi.mocked(createSignTexture).mockImplementation(async () => {
      work.abort();
      return texture as Awaited<ReturnType<typeof createSignTexture>>;
    });

    await build(catalog, work.signal);

    expect(dispose).toHaveBeenCalled();
  });
});
