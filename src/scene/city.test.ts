import { AdditiveBlending, Box3, Mesh, Ray, Texture, Vector3, type BufferAttribute, type Material, type Object3D } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { toWorld } from '../core/geometry';
import { BASE_LOOK } from '../core/look';
import { openPieces } from '../core/movement';
import { listVisitables } from '../core/spots';
import { newGame } from '../core/state';
import { SLOW_TEST_TIMEOUT_MS } from '../test/slow-test';
import { tinyCatalog } from '../test/tiny-catalog';
import { useStep, withSteps } from '../test/with-steps';
import { bakeParts } from './bake';
import { createCity, listHiddenPlants, listPlants, type City } from './city';
import { placement, placeParts } from './kit';
import { startingQuality } from './quality';
import { createPalette, outlineMaterial } from './palette';
import { createBody, distanceTo, type Body } from './pick';
import { shapes } from './shapes';
import { LANTERN_FLAME, PARROT_NECK } from './shapes/wood';
import { createSignTexture } from './sign-texture';

vi.mock('./sign-texture', () => ({ createSignTexture: vi.fn() }));

const catalog = loadCatalog();

async function build(source = catalog, signal = new AbortController().signal, look = BASE_LOOK, unrolled: string[] = []): Promise<City> {
  const city = createCity(source, openPieces(source, unrolled), createPalette(), look, signal);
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

const boundsOf = ({ mesh }: Body) => new Box3().setFromBufferAttribute(mesh.geometry.getAttribute('position') as BufferAttribute).applyMatrix4(mesh.matrixWorld);

const verticesDrawn = (root: Object3D) =>
  meshesOf(root).reduce((sum, { geometry }) => sum + Math.min(geometry.drawRange.count, geometry.index?.count ?? geometry.getAttribute('position').count), 0);

async function buildBeachNode(id: string) {
  const { bodies } = await build(catalog, undefined, undefined, ['beach']);
  const body = bodies.find((candidate) => candidate.id === id)!;
  const { x, z, angle = 0 } = catalog.pieces.beach.nodes.find((node) => node.id === id)!;
  const standing = placement([x, 0, z], [0, angle, 0]);
  const toScene = body.mesh.matrixWorld.clone().multiply(standing);
  return { body, standing, toScene };
}

beforeEach(() => {
  vi.mocked(createSignTexture).mockImplementation(async () => new Texture() as Awaited<ReturnType<typeof createSignTexture>>);
});

describe('listPlants', () => {
  it('lists the plants in the order of the sheets and leaves the rest out', () => {
    const { town } = tinyCatalog().pieces;
    const nodes = ['tree-2', 'bench-1', 'flower-1', 'tree-1', 'pine-house'].map((id) => ({ id, shape: 'tree' as const, x: 0, z: 0 }));

    expect(listPlants({ ...town, nodes })).toEqual(['tree-2', 'flower-1', 'tree-1']);
  });
});

describe('listHiddenPlants', () => {
  it('hides nothing at the starting quality, also in the wood, and the same share of each piece later', () => {
    const { town, wood } = catalog.pieces;

    expect(listHiddenPlants([town, wood], startingQuality(2))).toEqual([]);
    expect(listHiddenPlants([town, wood], { trees: 0 })).toEqual([...listPlants(town), ...listPlants(wood)]);
    expect(listHiddenPlants([wood], { trees: 30 })).toEqual(listPlants(wood).slice(Math.round((listPlants(wood).length * 30) / 95)));
  });
});

describe('createCity', { timeout: SLOW_TEST_TIMEOUT_MS }, () => {
  it('makes nothing before its steps run', () => {
    expect(meshesOf(createCity(catalog, openPieces(catalog, []), createPalette(), BASE_LOOK, new AbortController().signal).root)).toHaveLength(0);
  });

  it('draws the whole town with few meshes', async () => {
    const { root } = await build();
    const { min, max } = new Box3().setFromObject(root);

    expect(meshesOf(root).length).toBeLessThan(80);
    expect(max.x - min.x).toBeGreaterThan(100);
    expect(max.z - min.z).toBeGreaterThan(50);
  });

  it('has a solid to tap for every place, every house of a friend and every node of a story, and the doors near their front', async () => {
    const { bodies } = await build();
    const visitables = listVisitables(catalog, newGame()).filter(({ kind, front }) => kind !== 'resident' && kind !== 'roll' && front.area === 'town');

    const usedInTown = Object.values(catalog.stories)
      .flatMap(({ chapters }) => chapters.flatMap(({ steps }) => steps))
      .flatMap((step) => (step.kind === 'use' && catalog.pieces.town.nodes.some(({ id }) => id === step.node) ? [step.node] : []));

    expect(bodies.map(({ id }) => id).sort()).toEqual([...visitables.map(({ id }) => id), ...usedInTown].sort());
    expect(bodies.map(({ id }) => id)).toEqual(expect.arrayContaining(['school', 'house-7']));
    for (const { id, front } of visitables) {
      const door = toWorld(catalog.pieces[front.area].anchor, front);
      expect(boundsOf(bodies.find((body) => body.id === id)!).distanceToPoint(new Vector3(door.x, 0, door.z)), id).toBeLessThan(4);
    }
  });

  it('takes a tap beside the thin stick of the fishing rod, but not one outside the box around it', async () => {
    const { body, standing, toScene } = await buildBeachNode('fishing-rod');
    const drawing = bakeParts(placeParts(shapes['fishing-rod']({ crown: BASE_LOOK.crown }), standing)).fill;
    const drawn = createBody('drawing', drawing, body.mesh.matrixWorld);
    const sideways = (y: number, z: number) => new Ray(new Vector3(10, y, z), new Vector3(-1, 0, 0)).applyMatrix4(toScene);

    expect(distanceTo(sideways(1.6, 0.73), drawn.mesh)).not.toBeNull();
    expect(distanceTo(sideways(2.6, 0.5), drawn.mesh)).toBeNull();
    expect(distanceTo(sideways(2.6, 0.5), body.mesh)).not.toBeNull();
    expect(distanceTo(sideways(3.4, 0.5), body.mesh)).toBeNull();
    expect(distanceTo(sideways(2.6, -1.5), body.mesh)).toBeNull();
  });

  it('lets a tap through the gap beside the roof of the fishing shop', async () => {
    const { body, toScene } = await buildBeachNode('fishing-shop');
    const fromFront = (x: number, y: number) => new Ray(new Vector3(x, y, 10), new Vector3(0, 0, -1)).applyMatrix4(toScene);

    expect(boundsOf(body).containsPoint(new Vector3(1.9, 3.3, 0).applyMatrix4(toScene))).toBe(true);
    expect(distanceTo(fromFront(0, 1), body.mesh)).not.toBeNull();
    expect(distanceTo(fromFront(1.9, 3.3), body.mesh)).toBeNull();
  });

  it('has a solid also for a node that a story asks to use', async () => {
    const isTappable = async (source: typeof catalog) => (await build(source)).bodies.some(({ id }) => id === 'bench-1');

    expect(await isTappable(tinyCatalog())).toBe(false);
    expect(await isTappable(withSteps(tinyCatalog(), [useStep('bench-1')]).catalog)).toBe(true);
  });

  it('puts the things of a turned piece where the piece is', async () => {
    const source = tinyCatalog();
    source.pieces.town.anchor = { x: 100, z: 50, angle: 90 };
    const { bodies } = await build(source);

    const { x, z } = toWorld(source.pieces.town.anchor, source.places.home.at);
    expect(boundsOf(bodies.find(({ id }) => id === 'home')!).containsPoint(new Vector3(x, 1, z))).toBe(true);
  });

  it.each([0, 90, 180] as const)('draws a place with its front towards the viewer in a piece turned by %i degrees, also to tap it', async (angle) => {
    const source = tinyCatalog();
    source.pieces.town.anchor = { x: 100, z: 50, angle };
    const { id, at, shape, name } = source.places.home;
    const { x, z } = toWorld(source.pieces.town.anchor, at);
    const [{ mesh }] = (await build(source)).bodies.filter((body) => body.id === id);
    const drawn = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld).getAttribute('position').array;
    const straight = bakeParts(placeParts(shapes[shape]({ label: name, crown: BASE_LOOK.crown }), placement([x, 0, z]))).fill.getAttribute('position').array;

    expect(drawn).toHaveLength(straight.length);
    expect(Math.max(...Array.from(drawn, (value, index) => Math.abs(value - straight[index])))).toBeLessThan(0.001);
  });

  it('draws only the first plants, and all of them again', async () => {
    const { root, showPlants } = await build();
    showPlants({ trees: 95 });
    const all = verticesDrawn(root);

    showPlants({ trees: 30 });
    const some = verticesDrawn(root);
    showPlants({ trees: 0 });
    const none = verticesDrawn(root);
    showPlants({ trees: 95 });

    expect(none).toBeGreaterThan(0);
    expect(some).toBeGreaterThan(none);
    expect(all).toBeGreaterThan(some);
    expect(verticesDrawn(root)).toBe(all);
  });

  it('draws the wood by itself, and hides and shows it again without another drawing', async () => {
    const wood = createCity(catalog, [catalog.pieces.wood], createPalette(), BASE_LOOK, new AbortController().signal);
    for (const step of wood.groups.flat()) await step();
    const pictures = () => meshesOf(wood.root).filter(({ visible }) => visible).map(({ geometry }) => Array.from(geometry.getAttribute('position').array));
    const drawn = pictures();
    const reveal = wood.reveal(catalog.pieces.wood.show!.pop);
    expect(pictures()).not.toEqual(drawn);

    reveal.setFront(Infinity);
    reveal.setRise(1);
    expect(pictures()).toEqual(drawn);
    expect(meshesOf(wood.root).length).toBeLessThan(30);
  });

  it('lights the lamps of a piece that comes up when they stand, before the last trees', async () => {
    const night = { ...BASE_LOOK, glow: { ...BASE_LOOK.glow, lamp: 1 } };
    const wood = createCity(catalog, [catalog.pieces.wood], createPalette(), night, new AbortController().signal);
    for (const step of wood.groups.flat()) await step();
    wood.applyLook(night);
    const pools = meshesOf(wood.root).filter(({ material }) => (material as Material).blending === AdditiveBlending);
    const areLit = () => pools.every(({ visible, scale }) => visible && scale.x === 1);
    expect(pools.length).toBeGreaterThan(0);
    expect(areLit()).toBe(true);

    const reveal = wood.reveal(catalog.pieces.wood.show!.pop);
    reveal.setRise(0.2);
    expect(areLit()).toBe(false);
    reveal.setRise(0.4);
    expect(areLit()).toBe(true);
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

  describe('the lantern of the wood', () => {
    const night = { ...BASE_LOOK, glow: { ...BASE_LOOK.glow, lamp: 1 } };

    async function buildWood(variant: string, towerVariant?: string) {
      const source = loadCatalog();
      source.places.tower.variant = towerVariant;
      source.pieces.wood.nodes.find(({ id }) => id === 'wood-lantern')!.variant = variant;
      source.seasons.winter.layer.variants = { 'wood-lantern': 'lit' };
      const wood = createCity(source, [source.pieces.wood], createPalette(), BASE_LOOK, new AbortController().signal);
      for (const step of wood.groups.flat()) await step();
      wood.applyLook(BASE_LOOK);
      const lampPools = () =>
        meshesOf(wood.root)
          .filter(({ material }) => (material as Material).blending === AdditiveBlending)
          .reduce((sum, { geometry }) => sum + geometry.getAttribute('position').count / 4, 0);
      const flames = () => {
        const groups: Object3D[] = [];
        wood.root.traverse((node) => {
          if (node.position.y === LANTERN_FLAME[1]) groups.push(node);
        });
        return groups;
      };
      return { wood, lampPools, flames };
    }

    it('blinks slowly while it is broken, only at night and without ever going out', async () => {
      const { wood, flames } = await buildWood('broken');
      const [flame] = flames();
      expect(flame.visible).toBe(false);

      wood.applyLook(night);
      expect(flame.visible).toBe(true);
      const sizes = Array.from({ length: 50 }, (_, index) => {
        wood.animate(index / 10);
        return flame.scale.x;
      });
      expect(sizes[0]).toBeCloseTo(1);
      expect(Math.min(...sizes)).toBeCloseTo(0.4, 1);
      wood.applyLook(BASE_LOOK);
      expect(flame.visible).toBe(false);
    });

    it('has no outline to draw around the flame, which is only light', async () => {
      const { wood, flames } = await buildWood('broken');
      const drawings = meshesOf(wood.root).filter(({ geometry }) => !geometry.hasAttribute('position'));

      expect(drawings).toEqual([]);
      expect(meshesOf(flames()[0])).toHaveLength(1);
    });

    it('has light around it when it is repaired, and no flame that blinks', async () => {
      const { wood, lampPools, flames } = await buildWood('broken');
      const before = lampPools();
      expect(wood.applyLook({ ...night, variants: { 'wood-lantern': 'lit' } })).toBe(true);

      expect(lampPools()).toBe(before + 1);
      expect(flames()).toEqual([]);
    });

    it('is not there while it is hidden, like the path to a hidden place', async () => {
      const { wood, flames } = await buildWood('hidden', 'hidden');
      const { wood: open } = await buildWood('hidden');
      const idsOf = ({ bodies }: City) => bodies.map(({ id }) => id);

      expect(flames()).toEqual([]);
      expect(idsOf(wood)).not.toContain('wood-lantern');
      expect(idsOf(open).filter((id) => !idsOf(wood).includes(id))).toEqual(['tower']);
      expect(verticesDrawn(open.root)).toBeGreaterThan(verticesDrawn(wood.root));
    });
  });

  it('turns only the head of the parrot, and only while it is on its branch', async () => {
    const headsOf = async (variant: string) => {
      const source = loadCatalog();
      source.pieces.wood.nodes.find(({ id }) => id === 'wood-parrot')!.variant = variant;
      const { root, groups, animate } = createCity(source, [source.pieces.wood], createPalette(), BASE_LOOK, new AbortController().signal);
      for (const step of groups.flat()) await step();
      const angles = () => {
        const found: number[] = [];
        root.traverse(({ position, rotation }) => position.y === PARROT_NECK[1] && found.push(rotation.y));
        return found;
      };
      const still = angles();
      animate(1);
      return { still, turned: angles() };
    };

    const { still, turned } = await headsOf('perched');
    expect(still).toEqual([0]);
    expect(turned[0]).toBeGreaterThan(0.1);
    expect((await headsOf('hidden')).turned).toEqual([]);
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
      const city = await build(changeableCatalog());
      const { root, applyLook } = city;
      const before = meshesOf(root);
      const all = verticesDrawn(root);
      const freed = vi.fn();
      for (const { geometry } of before) geometry.addEventListener('dispose', freed);
      const hasHouse = () => city.bodies.some(({ id }) => id === 'house-1');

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
      const { root, bodies, animate, applyLook } = await build(changeableCatalog(), undefined, lookWith({ 'house-1': 'hidden', windmill: 'hidden' }));
      const turned = () => {
        let count = 0;
        root.traverse(({ rotation }) => (count += rotation.z !== 0 ? 1 : 0));
        return count;
      };
      expect(bodies.some(({ id }) => id === 'house-1')).toBe(false);
      const still = turned();
      animate(1);
      expect(turned()).toBe(still);

      applyLook(BASE_LOOK);
      animate(1);
      expect(turned()).toBe(still + 1);
    });

    it('keeps the number of plants of the quality for a plant that can change', async () => {
      const { root, showPlants, applyLook } = await build(changeableCatalog());
      showPlants({ trees: 0 });
      const none = verticesDrawn(root);

      applyLook(lookWith({ 'tree-1': 'hidden' }));
      showPlants({ trees: 0 });
      expect(verticesDrawn(root)).toBe(none);
      applyLook(BASE_LOOK);
      showPlants({ trees: 0 });
      expect(verticesDrawn(root)).toBe(none);
      showPlants({ trees: 1 });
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
