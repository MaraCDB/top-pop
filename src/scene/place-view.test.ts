import { Box3, Color, Group, Mesh, MeshBasicMaterial, Scene, Texture, Vector3 } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCatalog } from '../app/catalog';
import { BASE_LOOK, layersFor, resolveLook } from '../core/look';
import { DEFAULT_PICTURE, PICTURE_NAMES, type PictureName } from '../core/names';
import type { PlaceSheet, RoomSize } from '../core/sheets';
import { newGame } from '../core/state';
import { tinyCatalog } from '../test/tiny-catalog';
import type { LookoutPiece } from './lookout';
import { createPalette, slotCoordinate } from './palette';
import { createPlaceView } from './place-view';
import { createSignTexture } from './sign-texture';
import { BALCONY_HEIGHT } from './toy-style';

type SignTexture = Awaited<ReturnType<typeof createSignTexture>>;

vi.mock('./sign-texture', () => ({ createSignTexture: vi.fn() }));

beforeEach(() => {
  vi.mocked(createSignTexture).mockReset().mockImplementation(async () => new Texture() as SignTexture);
});

const { park, home, tower, 'video-shop': videoShop, 'flower-shop': flowerShop } = loadCatalog().places;
const night = resolveLook(layersFor({ ...newGame(), time: 'night' }, loadCatalog(), new Date(2026, 5, 1)));
const warmth = (sunColor: string) => {
  const { r, b } = new Color(sunColor);
  return r - b;
};
const lookWith = (variants: Record<string, string>) => ({ ...BASE_LOOK, variants });

function build(place: PlaceSheet = park, pieces?: LookoutPiece[], picture?: PictureName) {
  const view = createPlaceView(place, createPalette(), pieces, picture);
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
    expect(view.bodies.map(({ id }) => id)).toEqual(park.interior!.nodes.filter(({ variant }) => variant !== 'hidden').map(({ id }) => id));
    expect(new Vector3().setFromMatrixPosition(view.exit.mesh.matrixWorld)).toMatchObject({ x: park.interior!.entry.x, z: 14.4 });
  });

  it('has the case and the floor of the size of the room, with the handle on top', () => {
    const sizeOf = (place: PlaceSheet) => {
      const { view, hinge } = build(place);
      view.root.updateMatrixWorld(true);
      const [shell, floor] = [view.root.children.find((child) => child instanceof Mesh)!, hinge].map((node) => new Box3().setFromObject(node));
      return { width: floor.max.x - floor.min.x, front: floor.max.z, top: shell.max.y };
    };
    const resized = (size?: RoomSize) => ({ ...park, interior: { ...park.interior!, size } });
    const [larger, middle, smaller] = [park, resized({ width: 20, depth: 14 }), resized()].map(sizeOf);

    expect(larger.width).toBeCloseTo(23.7, 0);
    expect(larger.front).toBeCloseTo(15.9, 0);
    expect(middle.width).toBeCloseTo(19.7, 0);
    expect(middle.front).toBeCloseTo(13.9, 0);
    expect(smaller.width).toBeCloseTo(15.7, 0);
    expect(smaller.front).toBeCloseTo(10.9, 0);
    expect(larger.top - smaller.top).toBeCloseTo(5);
    expect(middle.top - smaller.top).toBeCloseTo(3);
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

  describe('the home', () => {
    const boxOf = (view: ReturnType<typeof build>['view'], id: string) => new Box3().setFromObject(view.bodies.find((body) => body.id === id)!.mesh);

    it('has a solid to tap for the things of the room and of the balcony, each on its floor', () => {
      const { view } = build(home);

      expect(view.bodies.map(({ id }) => id)).toEqual(['wardrobe', 'home-television', 'home-desk', 'home-picture', 'home-stairs', 'home-stairs-down']);
      for (const id of ['wardrobe', 'home-television', 'home-desk', 'home-stairs']) expect(boxOf(view, id).min.y, id).toBeLessThan(0.4);
      expect(boxOf(view, 'home-stairs').max.y).toBeGreaterThanOrEqual(BALCONY_HEIGHT);
      expect(boxOf(view, 'home-stairs-down').min.y).toBeGreaterThan(BALCONY_HEIGHT - 0.4);
    });

    it('has a solid for the frame', () => {
      const { view } = build(home);

      expect(view.bodies.map(({ id }) => id)).toContain('home-picture');
      expect(boxOf(view, 'home-picture').min.y).toBeGreaterThan(1.5);
    });

    it('draws the chosen picture in the frame', () => {
      const coloursOf = (picture?: PictureName) => {
        const { geometry } = build(home, undefined, picture).view.bodies.find(({ id }) => id === 'home-picture')!.mesh;
        return Array.from(geometry.getAttribute('uv').array).join();
      };

      expect(new Set(PICTURE_NAMES.map(coloursOf)).size).toBe(PICTURE_NAMES.length);
      expect(coloursOf()).toBe(coloursOf(DEFAULT_PICTURE));
    });

    it('is drawn again with the night, when its lamps light up and the light is warmer', () => {
      const { view, inside } = build(home);
      const [before] = inside.children;
      const dark = view.lightFor(night);

      expect(view.lightFor(BASE_LOOK)).toBe(BASE_LOOK.light);
      expect(warmth(dark.sunColor)).toBeGreaterThan(warmth(night.light.sunColor));
      expect(dark.hemisphere).toBeGreaterThan(night.light.hemisphere);
      expect(dark.sky).toBe(night.light.sky);
      view.setLook(BASE_LOOK);
      expect(inside.children[0]).toBe(before);
      const shining = () => view.root.children.filter((child) => !(child instanceof Group) && !(child as Mesh).castShadow && child.visible).length;
      const byDay = shining();
      view.setLook(night);
      expect(inside.children[0]).not.toBe(before);
      expect(shining()).toBe(byDay + 1);
    });

    it('keeps the shade of the case off the things of the balcony, not off those of the room', () => {
      const { inside } = build(home);
      const drawings = meshesOf(inside).filter(({ castShadow }) => castShadow);
      const lowest = (isShaded: boolean) => drawings.filter(({ receiveShadow }) => receiveShadow === isShaded).map((mesh) => new Box3().setFromObject(mesh).min.y);

      expect(lowest(true)).toEqual([expect.closeTo(0, 0)]);
      expect(lowest(false)).toHaveLength(1);
      expect(lowest(false)[0]).toBeGreaterThan(BALCONY_HEIGHT - 0.4);
    });

    it('keeps in the park the light of the city also at night', () => {
      expect(build().view.lightFor(night)).toEqual(night.light);
    });
  });

  describe('the video shop', () => {
    it('has a solid to tap for each of its things, all on the floor', () => {
      const { view } = build(videoShop);

      expect(view.bodies.map(({ id }) => id)).toEqual(videoShop.interior!.nodes.map(({ id }) => id));
      for (const { id, mesh } of view.bodies) expect(new Box3().setFromObject(mesh).min.y, id).toBeLessThan(0.4);
    });

    it('draws the furniture again when the television shows the city and when the photos are up', () => {
      const { view, inside } = build(videoShop);
      const [before] = inside.children;
      view.setLook(lookWith({ 'video-shop-television': 'city-view' }));
      const [withCity] = inside.children;
      view.setLook(lookWith({ 'video-shop-television': 'city-view', 'photo-wall': 'with-photos' }));

      expect(withCity).not.toBe(before);
      expect(inside.children[0]).not.toBe(withCity);
    });

    it('has a warmer light than the city at night, and the same one by day', () => {
      const { view } = build(videoShop);

      expect(view.lightFor(BASE_LOOK)).toBe(BASE_LOOK.light);
      expect(warmth(view.lightFor(night).sunColor)).toBeGreaterThan(warmth(night.light.sunColor));
    });
  });

  describe('the flower shop', () => {
    it('has a solid to tap for each of its things, all on the floor', () => {
      const { view } = build(flowerShop);

      expect(view.bodies.map(({ id }) => id)).toEqual(flowerShop.interior!.nodes.map(({ id }) => id));
      for (const { id, mesh } of view.bodies) expect(new Box3().setFromObject(mesh).min.y, id).toBeLessThan(0.4);
    });

    it('has a case of its own, not the one of the other houses', () => {
      const verticesOf = (place: PlaceSheet) => meshesOf(build(place).view.root).reduce((total, { geometry }) => total + geometry.getAttribute('position').count, 0);

      expect(verticesOf(flowerShop)).toBeGreaterThan(verticesOf({ ...flowerShop, variant: undefined }));
    });

    it('has at night the same warm light as the video shop, and by day the one of the city', () => {
      const { view } = build(flowerShop);

      expect(view.lightFor(BASE_LOOK)).toBe(BASE_LOOK.light);
      expect(view.lightFor(night)).toEqual(build(videoShop).view.lightFor(night));
      expect(warmth(view.lightFor(night).sunColor)).toBeGreaterThan(warmth(night.light.sunColor));
    });
  });

  describe('the tower', () => {
    it('has a solid to tap for each of its things, all on the floor, and a warmer light at night', () => {
      const { view } = build(tower);

      expect(view.bodies.map(({ id }) => id)).toEqual(tower.interior!.nodes.filter(({ variant }) => variant !== 'hidden').map(({ id }) => id));
      for (const { id, mesh } of view.bodies) expect(new Box3().setFromObject(mesh).min.y, id).toBeLessThan(0.4);
      expect(warmth(view.lightFor(night).sunColor)).toBeGreaterThan(warmth(night.light.sunColor));
    });

    it('shows in small the pieces of the city that it receives', () => {
      const pictureOf = (pieces?: LookoutPiece[]) => {
        const { geometry } = build(tower, pieces).inside.children[0] as Mesh;
        return geometry.getAttribute('position').count;
      };
      const pictures = [undefined, [{ piece: 'beach', status: 'locked' }], [{ piece: 'beach', status: 'open' }]] satisfies (LookoutPiece[] | undefined)[];

      expect(new Set(pictures.map(pictureOf)).size).toBe(3);
    });
  });

  describe('the signs on the furniture', () => {
    const signsIn = (inside: Group) => meshesOf(inside).flatMap(({ material }) => (material instanceof MeshBasicMaterial && material.map ? [material.map] : []));
    const named = lookWith({ blackboard: 'hidden', 'blackboard-sofa': 'sofa' });

    it('are drawn for the nodes in sight, and change with the look', async () => {
      const { view, inside } = build();
      expect(createSignTexture).not.toHaveBeenCalled();
      expect(signsIn(inside)).toHaveLength(0);

      view.setLook(named);
      await vi.waitFor(() => expect(signsIn(inside)).toHaveLength(1));
      expect(createSignTexture).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: 'Divano' }));
      const release = vi.spyOn(signsIn(inside)[0], 'dispose');

      view.setLook(BASE_LOOK);
      expect(signsIn(inside)).toHaveLength(0);
      expect(release).toHaveBeenCalledOnce();
    });

    it.each(['furnished again', 'closed'])('are thrown away when they arrive after the room is %s', async (event) => {
      const late = new Texture() as SignTexture;
      const release = vi.spyOn(late, 'dispose');
      let arrive: (texture: SignTexture) => void = () => {};
      vi.mocked(createSignTexture).mockImplementationOnce(() => new Promise((resolve) => (arrive = resolve)));
      const { view, inside } = build();
      view.setLook(named);

      if (event === 'closed') view.close();
      else view.setLook(BASE_LOOK);
      arrive(late);

      await vi.waitFor(() => expect(release).toHaveBeenCalledOnce());
      expect(signsIn(inside)).toHaveLength(0);
    });
  });

  it('draws also a place without a style of its own', () => {
    const plain = tinyCatalog().places.home;
    const { view } = build({ ...plain, shape: 'house' });

    expect(view.bodies.map(({ id }) => id)).toEqual(['home-plant']);
  });
});
